# modules/auth — sign-in, registration, invites

UI-only module. All state and REST calls live in `@core/store/auth.store`.

| File | Role |
|------|------|
| `ui/screens/LoginScreen.tsx` | Toggles between the login and register forms. The register form is offered only when `GET /auth/signup` says sign-up is open. |
| `ui/components/LoginForm.tsx` | Calls `useAuthStore().login`, which hits `POST /auth/login`. |
| `ui/components/RegisterForm.tsx` | Calls `registerCompany` with `{ companyName, companyDomain, adminEmail, adminPassword, adminName, avatarConfig? }`, which hits `POST /auth/register-company` and then logs in automatically. |
| `ui/screens/InviteAcceptScreen.tsx` | Reads the token from `/invite/:token`, validates it with `GET /auth/invites/:token`, then `acceptInvite` (`POST /auth/invites/:token/accept`) creates the account and logs in. It reuses `AvatarPicker` from the spatial module. |
| `ui/screens/ResetPasswordScreen.tsx` | `/reset-password#<token>`, from a link an admin creates in the Team window. Sets the password (`POST /auth/reset-password`) and signs in. |

## Notes

- Backend validation: the company domain must look like `example.com`, and passwords need at least 8 characters.
  Show the server's message, which `ApiError` already flattens.
- After a successful invite accept, the URL still reads `/invite/...`. `App.tsx` checks the path before auth, so clear it
  with `history.replaceState` when you touch this flow.
- Route detection uses `window.location.pathname`. If a router is introduced (react-router or hash routing for Electron),
  this module is the first consumer.
