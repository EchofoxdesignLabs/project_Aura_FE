import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { useGameStore } from '@core/store/game.store';
import { useMediaStore } from '@core/store/media.store';
import { socketService } from '@core/services/socket.service';
import { sfuManager } from '@core/services/sfu/sfu.manager';
import type { OfficeStatePayload } from '@core/types';
import { OfficeScene } from '../scenes/OfficeScene';
import { HUD } from './HUD';
import { ProximityIndicator } from './ProximityIndicator';
import { MeetingOverlay } from './MeetingOverlay';
import { proximitySystem } from '../systems/ProximitySystem';
import { meetingSystem } from '../systems/MeetingSystem';
import { BuilderToolbar } from '../../builder/ui/BuilderToolbar';
import { CatalogPanel } from '../../builder/ui/CatalogPanel';
import { useBuilderStore } from '../../builder/state/builder.store';

export function GameContainer() {
  const gameContainerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  
  const currentOfficeId = useGameStore((state) => state.currentOfficeId);
  const setConnectionStatus = useGameStore((state) => state.setConnectionStatus);
  const initMedia = useMediaStore((state) => state.initMedia);
  const stopMedia = useMediaStore((state) => state.stopMedia);
  
  const [isEngineReady, setIsEngineReady] = useState(false);

  useEffect(() => {
    if (!gameContainerRef.current || !currentOfficeId) {
      return;
    }
    let isMounted = true;
    let clearPendingOfficeStateListener: (() => void) | null = null;

    const clearPendingOfficeState = () => {
      if (!clearPendingOfficeStateListener) {
        return;
      }

      clearPendingOfficeStateListener();
      clearPendingOfficeStateListener = null;
    };

    const resyncOfficeState = () => {
      const officeId = useGameStore.getState().currentOfficeId;
      if (!officeId || !socketService.isConnected()) {
        return;
      }

      clearPendingOfficeState();
      useGameStore.getState().setConnectionStatus('reconnecting');

      const timeout = window.setTimeout(() => {
        socketService.off('office:state', handleOfficeState);
        clearPendingOfficeStateListener = null;
      }, 10000);

      const handleOfficeState = (state: OfficeStatePayload) => {
        window.clearTimeout(timeout);
        socketService.off('office:state', handleOfficeState);
        clearPendingOfficeStateListener = null;

        console.log('[GameContainer] Received office:state payload:', state);

        const gameStore = useGameStore.getState();
        const me = gameStore.players[gameStore.localPlayerId ?? ''];
        gameStore.setOffice(state.office, state.zones);
        // The server puts us back at the spawn point until NetworkManager resends where we really are.
        gameStore.setAllPlayers(
          state.players.map((player) =>
            player.userId === me?.userId ? { ...player, x: me.x, y: me.y, seatId: me.seatId } : player,
          ),
        );
        gameStore.setConnectionStatus('connected');

        // Load furniture placements into the builder store
        const builderStore = useBuilderStore.getState();
        console.log('[GameContainer] Loading furniture placements into builder store:', state.furniture);
        builderStore.loadLayout(
          state.furniture ?? [],
          state.office.gridWidth,
          state.office.gridHeight,
        );

        // This socket is a new session for the server: it dropped the old SFU
        // peer (or replaced it on this join), so the transports we still hold
        // lead nowhere. Rebuild them now that the join has completed.
        sfuManager.restart().catch((error) => {
          console.warn('[GameContainer] SFU rebuild after reconnect failed:', error);
        });
      };

      clearPendingOfficeStateListener = () => {
        window.clearTimeout(timeout);
        try {
          socketService.off('office:state', handleOfficeState);
        } catch {
          // Socket may already be fully torn down during app logout.
        }
      };

      socketService.on('office:state', handleOfficeState);
      socketService.emit('office:join', { officeId });
    };

    const heartbeatId = window.setInterval(() => {
      if (!socketService.isConnected()) {
        return;
      }

      try {
        socketService.emit('presence:heartbeat');
      } catch (error) {
        console.warn('[GameContainer] Presence heartbeat failed:', error);
      }
    }, 15000);

    setConnectionStatus(socketService.isConnected() ? 'connected' : 'reconnecting');

    const stopConnectListener = socketService.onConnect(() => {
      if (!isMounted) {
        return;
      }

      resyncOfficeState();
    });

    const stopDisconnectListener = socketService.onDisconnect((reason) => {
      if (!isMounted) {
        return;
      }

      useGameStore
        .getState()
        .setConnectionStatus(reason === 'io client disconnect' ? 'disconnected' : 'reconnecting');
    });

    const stopErrorListener = socketService.onError(() => {
      if (!isMounted) {
        return;
      }

      useGameStore.getState().setConnectionStatus('reconnecting');
    });

    // Initialize media hardware and SFU in parallel.
    // Media MUST initialize even if SFU fails — so users can at least toggle their camera/mic.
    // SFU producers are started only after BOTH succeed.
    const mediaReady = initMedia().catch((err) => {
      console.warn('[GameContainer] Media access denied. Camera/mic won\'t be available:', err);
    });

    const sfuReady = sfuManager.initialize().catch((err) => {
      console.warn('[GameContainer] SFU setup failed. Voice/video won\'t relay to others:', err);
    });

    Promise.all([mediaReady, sfuReady])
      .then(async () => {
        if (!isMounted) return;
        const stream = useMediaStore.getState().localStream;
        const sfuOk = sfuManager['device']?.loaded;
        if (!sfuOk || !stream) return;

        // Start mic producer if audio track available
        const audioTrack = stream.getAudioTracks()[0];
        if (audioTrack && audioTrack.readyState !== 'ended') {
          await sfuManager.startMicProducer(audioTrack);
        }

        // Start camera producer if video track available
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && videoTrack.readyState !== 'ended') {
          await sfuManager.startCameraProducer(videoTrack);
        }
      })
      .catch((error) => {
        if (!isMounted) return;
        console.warn('[GameContainer] Producer setup failed:', error);
      })
      .finally(() => {
        if (!isMounted) return;
        meetingSystem.init();
        proximitySystem.start();
      });

    // Boot the spatial engine
    if (!gameRef.current) {
      console.log('[GameContainer] Booting spatial engine...');
      const config: Phaser.Types.Core.GameConfig = {
        type: Phaser.AUTO,
        parent: gameContainerRef.current,
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: '#2b2f3a', // the office map overrides this with its own background colour
        scene: [OfficeScene],
        // Pixel art drawn at 1×, shown only at whole zoom steps (Asset Rulebook R-07, R-08):
        // nearest-neighbour filtering and whole-pixel positions keep edges sharp.
        pixelArt: true,
        roundPixels: true,
        scale: {
          mode: Phaser.Scale.RESIZE,
          autoCenter: Phaser.Scale.CENTER_BOTH,
        },
      };
      
      gameRef.current = new Phaser.Game(config);
      queueMicrotask(() => setIsEngineReady(true));
    }

    const handleResize = () => {
      if (gameRef.current) {
        gameRef.current.scale.resize(window.innerWidth, window.innerHeight);
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      console.log('[GameContainer] Destroying Phaser instance...');
      isMounted = false;
      window.clearInterval(heartbeatId);
      clearPendingOfficeState();
      stopConnectListener();
      stopDisconnectListener();
      stopErrorListener();
      window.removeEventListener('resize', handleResize);
      
      // Cleanup: Disconnect all peers and stop hardware tracks
      meetingSystem.destroy();
      proximitySystem.stop();
      sfuManager.destroy();
      stopMedia();
      
      // Leave edit mode but keep the layout: it belongs to the office, not to this mount
      // (StrictMode remounts in dev, and only a join or reconnect delivers office:state).
      useBuilderStore.getState().exitEditMode();
      
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, [currentOfficeId, initMedia, setConnectionStatus, stopMedia]);

  // NOTE: Phaser keyboard input is NEVER disabled.
  // Users must be able to walk freely inside meeting zones (like Gather).
  // They leave the meeting by walking out of the zone.

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950">
      {/* z-0: Phaser World Layer */}
      <div ref={gameContainerRef} className="absolute inset-0 z-0" />

      {/* z-10: HUD Overlay Layer (always visible) */}
      {isEngineReady && <HUD />}

      {/* z-15: Builder components */}
      {isEngineReady && <BuilderToolbar />}
      {isEngineReady && <CatalogPanel />}

      {/* z-20: Proximity video bubbles (shown when NOT in meeting) */}
      {isEngineReady && <ProximityIndicator />}

      {/* z-20: Meeting video strip (shown when IN meeting) */}
      {isEngineReady && <MeetingOverlay />}
      
      {/* z-40: Boot Sequence Layer */}
      {!isEngineReady && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/80 text-white backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4 text-slate-400">
            <span className="inline-flex h-3 w-3 animate-pulse rounded-full bg-cyan-400" />
            <p>Booting spatial environment...</p>
          </div>
        </div>
      )}
    </div>
  );
}
