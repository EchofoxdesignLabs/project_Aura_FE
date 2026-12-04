export interface AvatarConfig {
  version: 1;
  presetId: string;
  paletteId: string;
}

export interface RegisterCompanyRequest {
  companyName: string;
  companyDomain: string;
  adminEmail: string;
  adminPassword: string;
  adminName: string;
  avatarConfig?: AvatarConfig;
}

export interface RegisterCompanyResponse {
  message: string;
  companyId: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  name: string;
  role: string;
  company: string;
  avatarConfig: AvatarConfig;
}

export interface CompanyUser {
  id: string;
  email: string;
  name: string;
  role: string;
  companyId: string;
  company: string;
  avatarConfig: AvatarConfig;
  lastOfficeId?: string | null;
}

export type UpdateAvatarRequest = AvatarConfig;

export interface LoginResponse {
  access_token: string;
  user: AuthUser;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  companyId: string;
}

// ─── Invites ───
export interface CreateInviteRequest {
  email: string;
  roleName: 'EMPLOYEE' | 'ORG_ADMIN'; // from backend payload field
}

export interface CreateInviteResponse {
  inviteToken: string;
  inviteUrl: string;
  expiresAt: string;
}

export interface InviteDetails {
  companyName: string;
  role: 'EMPLOYEE' | 'ORG_ADMIN';
  email: string;
  inviterName: string;
}

export interface AcceptInviteRequest {
  name: string;
  password: string;
  avatarConfig?: AvatarConfig;
}

export interface OfficeLayoutMetadata {
  layoutMode: string;
  gridWidth: number;
  gridHeight: number;
  /** Stored by the backend; the engine always renders the art's 64 × 32 tiles (see isometric.ts). */
  tileWidth: number;
  tileHeight: number;
  /**
   * Tiled map drawn for this office (floors, walls, wall collision): public/assets/maps/<mapKey>.tmj.
   * null only for offices created before the asset pipeline; the backend moves those onto the default map
   * when the office list is loaded. A null map draws a plain floor.
   */
  mapKey?: string | null;
}

export interface Office extends OfficeLayoutMetadata {
  id: string;
  name: string;
  width: number;
  height: number;
}

export enum ZoneType {
  MEETING = 'MEETING',
  FOCUS = 'FOCUS',
  LOBBY = 'LOBBY',
  PRIVATE_DESK = 'PRIVATE_DESK',
}

export interface ZoneSnapshot {
  id: string;
  name: string;
  type: ZoneType;
  x: number;
  y: number;
  width: number;
  height: number;
  anchorX: number | null;
  anchorY: number | null;
  assignedUserId: string | null;
  assignedUserName: string | null;
}

export interface OfficeWithZones extends Office {
  zones: ZoneSnapshot[];
}

export interface PlayerState {
  socketId: string;
  userId: string;
  name: string;
  avatarConfig: AvatarConfig;
  x: number;
  y: number;
  currentZoneId: string | null;
  currentZoneType: string | null;
  /** The chair (furniture instanceId) the player sits on; null or absent when standing. */
  seatId?: string | null;
  isScreenSharing?: boolean;
}

export interface OfficeJoinPayload {
  officeId: string;
}

export interface PlayerMovePayload {
  x: number;
  y: number;
  /** The chair the player sits on, null when standing. */
  seatId: string | null;
}

/** The office's zone list after desk zones followed a desk being placed, moved or removed. */
export interface ZonesUpdatedPayload {
  zones: ZoneSnapshot[];
}

export type OfficeStateOffice = Office;

export interface PlacedFurnitureItem {
  instanceId: string;
  catalogId: string;
  gridX: number;
  gridY: number;
  rotation: number;
}

export interface OfficeStatePayload {
  players: PlayerState[];
  zones: ZoneSnapshot[];
  office: OfficeStateOffice;
  furniture: PlacedFurnitureItem[];
}

export interface PlayerLeftPayload {
  userId: string;
}

export interface PlayerMovedPayload {
  userId: string;
  x: number;
  y: number;
  seatId?: string | null;
}

export interface ZoneEnteredPayload {
  zoneId: string;
  zoneName: string;
  zoneType: ZoneType;
}

export interface ZoneLeftPayload {
  zoneId: string;
}

export interface ZonePlayerPayload {
  userId: string;
  zoneId: string;
}

export interface MeetingJoinPayload {
  zoneId: string;
  participants: string[];
}

export interface MeetingPeerPayload {
  userId: string;
}

export interface ScreenSharePayload {
  userId: string;
}

export interface MediaStatePayload {
  userId: string;
  state: {
    isMicOn?: boolean;
    isCameraOn?: boolean;
  };
}

export interface DeskAssignPayload {
  zoneId: string;
  userId?: string;
}

export interface DeskUnassignPayload {
  zoneId: string;
}

export interface DeskGoToMineResponse {
  zone: ZoneSnapshot;
  target: {
    x: number;
    y: number;
  };
}

export type DeskUpdatedPayload = ZoneSnapshot;

export type SfuMediaTag = 'mic' | 'camera' | 'screen';

export type SfuConsumerCloseReason =
  | 'distance'
  | 'left-office'
  | 'left-meeting'
  | 'producer-closed'
  | 'receiver-closed'
  | 'transport-closed'
  | 'server-cleanup'
  | 'worker-died';

export interface RemoteUserMedia {
  mic?: MediaStream;
  camera?: MediaStream;
  screen?: MediaStream;
}

export interface SfuGetRouterRtpCapabilitiesResponse {
  rtpCapabilities: unknown;
}

export interface SfuCreateWebRtcTransportRequest {
  direction: 'send' | 'recv';
  rtpCapabilities?: unknown;
}

export interface SfuTransportParameters {
  id: string;
  iceParameters: unknown;
  iceCandidates: unknown[];
  dtlsParameters: unknown;
  iceServers?: RTCIceServer[];
}

export interface SfuConnectTransportRequest {
  transportId: string;
  dtlsParameters: unknown;
}

export interface SfuRestartIceRequest {
  transportId: string;
}

export interface SfuRestartIceResponse {
  iceParameters: unknown;
}

export interface SfuProduceRequest {
  transportId: string;
  kind: 'audio' | 'video';
  rtpParameters: unknown;
  appData: {
    mediaTag: SfuMediaTag;
  };
}

export interface SfuProduceResponse {
  producerId: string;
}

export interface SfuResumeConsumerRequest {
  consumerId: string;
}

export interface SfuCloseProducerRequest {
  producerId?: string;
  mediaTag?: SfuMediaTag;
}

export interface SfuPauseProducerRequest {
  mediaTag: SfuMediaTag;
}

export interface SfuResumeProducerRequest {
  mediaTag: SfuMediaTag;
}

export interface SfuNewConsumerPayload {
  consumerId: string;
  producerId: string;
  remoteUserId: string;
  kind: 'audio' | 'video';
  rtpParameters: unknown;
  mediaTag: SfuMediaTag;
}

export interface SfuConsumerClosedPayload {
  consumerId: string;
  producerId?: string;
  remoteUserId?: string;
  mediaTag: SfuMediaTag;
  reason: SfuConsumerCloseReason;
}

export interface SocketRequestEvents {
  'sfu:get-router-rtp-capabilities': {
    payload: Record<string, never>;
    response: SfuGetRouterRtpCapabilitiesResponse;
  };
  'sfu:create-webrtc-transport': {
    payload: SfuCreateWebRtcTransportRequest;
    response: SfuTransportParameters;
  };
  'sfu:connect-transport': {
    payload: SfuConnectTransportRequest;
    response: { connected: true };
  };
  'sfu:restart-ice': {
    payload: SfuRestartIceRequest;
    response: SfuRestartIceResponse;
  };
  'sfu:produce': {
    payload: SfuProduceRequest;
    response: SfuProduceResponse;
  };
  'sfu:resume-consumer': {
    payload: SfuResumeConsumerRequest;
    response: { resumed: true };
  };
  'sfu:close-producer': {
    payload: SfuCloseProducerRequest;
    response: { closed: true };
  };
  'sfu:pause-producer': {
    payload: SfuPauseProducerRequest;
    response: { paused: true };
  };
  'sfu:resume-producer': {
    payload: SfuResumeProducerRequest;
    response: { resumed: true };
  };
  'desk:assign': {
    payload: DeskAssignPayload;
    response: ZoneSnapshot;
  };
  'desk:unassign': {
    payload: DeskUnassignPayload;
    response: ZoneSnapshot;
  };
  'desk:go-to-mine': {
    payload: Record<string, never>;
    response: DeskGoToMineResponse;
  };
}

export interface SocketClientToServerEvents {
  'office:join': (payload: OfficeJoinPayload) => void;
  'player:move': (payload: PlayerMovePayload) => void;
  'presence:heartbeat': () => void;
  'screenshare:start': (payload: Record<string, never>) => void;
  'screenshare:stop': (payload: Record<string, never>) => void;
  'media:state': (payload: { isMicOn?: boolean; isCameraOn?: boolean }) => void;
  'player:update-avatar': (payload: { avatarConfig: AvatarConfig }) => void;
  'furniture:place': (payload: PlacedFurnitureItem) => void;
  'furniture:remove': (payload: { instanceId: string }) => void;
  'furniture:move': (payload: { instanceId: string; gridX: number; gridY: number; rotation: number }) => void;
}

export interface SocketServerToClientEvents {
  'office:state': (payload: OfficeStatePayload) => void;
  'player:joined': (payload: PlayerState) => void;
  'player:left': (payload: PlayerLeftPayload) => void;
  'player:moved': (payload: PlayerMovedPayload) => void;
  'zones:updated': (payload: ZonesUpdatedPayload) => void;
  'zone:entered': (payload: ZoneEnteredPayload) => void;
  'zone:left': (payload: ZoneLeftPayload) => void;
  'zone:player-entered': (payload: ZonePlayerPayload) => void;
  'zone:player-left': (payload: ZonePlayerPayload) => void;
  'meeting:join': (payload: MeetingJoinPayload) => void;
  'meeting:peer-joined': (payload: MeetingPeerPayload) => void;
  'meeting:peer-left': (payload: MeetingPeerPayload) => void;
  'sfu:new-consumer': (payload: SfuNewConsumerPayload) => void;
  'sfu:consumer-closed': (payload: SfuConsumerClosedPayload) => void;
  'screenshare:start': (payload: ScreenSharePayload) => void;
  'screenshare:stop': (payload: ScreenSharePayload) => void;
  'media:state': (payload: MediaStatePayload) => void;
  'desk:updated': (payload: DeskUpdatedPayload) => void;
  'player:avatar-updated': (payload: { userId: string; avatarConfig: AvatarConfig }) => void;
  /** Our role changed, or we were removed from the company. */
  'access:changed': () => void;
  'furniture:placed': (payload: PlacedFurnitureItem) => void;
  'furniture:removed': (payload: { instanceId: string }) => void;
  'furniture:moved': (payload: { instanceId: string; gridX: number; gridY: number; rotation: number }) => void;
}
