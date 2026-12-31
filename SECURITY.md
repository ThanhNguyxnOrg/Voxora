# Security Policy & Architecture Notes

## Reporting a Vulnerability

Please open a private security advisory on GitHub rather than filing a public issue for vulnerabilities affecting authentication, authorization, media isolation, or secret handling.

## Security Controls in Voxora

- **Authentication & Token Isolation**
  - Passwords hashed with Argon2id.
  - Short-lived JWT access tokens paired with rotating `HttpOnly` refresh cookies stored hashed in PostgreSQL.
  - WebSocket signaling authenticates via the `voxora.v1` subprotocol (`voxora.auth.<token>`) rather than query-string tokens, keeping credentials out of proxy access logs.
  - Room-join tokens are signed with `iss: 'voxora-api'`, `aud: 'voxora-media'`, and short TTL (`60s`). Guest tokens are scoped strictly to a single Meeting and rejected by authenticated Workspace/API routes.

- **E2EE Privacy Boundary**
  - When `e2eeEnabled = true` on a Meeting, both `services/api` (`409 Conflict`) and `services/media` (`e2ee_forbidden`) reject server-side Recording and LL-HLS Broadcast egress.

- **Dependency Overrides**
  - `postcss` is overridden to `8.5.35` in `pnpm-workspace.yaml` to eliminate transitive `postcss@8.4.31` vulnerabilities pulled by `next`.

## Known CodeQL Findings (Intentional Protocol Requirement)

CodeQL flags **2 alerts** (`Use of a broken or weak cryptographic algorithm`) for `createHmac('sha1', ...)`:

- `services/api/src/modules/turn/service.ts`
- `services/api/src/modules/turn/__tests__/turn.test.ts`

**Why these are intentional and must not be changed to SHA-256:**
`coturn`'s `use-auth-secret` mechanism (`draft-uberti-behave-turn-rest-00`) **requires HMAC-SHA1**. Switching the algorithm breaks TURN relay authentication. Risk is mitigated by:
- Enforcing a secret length floor of at least **32 bytes**.
- Issuing ephemeral credentials with short TTL (capped at **12 hours**).
- Never storing static TURN passwords in client code.

Recommended GitHub Code Scanning dismissal reasons:
- `services/api/src/modules/turn/service.ts`: **Won't fix** — *Required by coturn use-auth-secret (`draft-uberti-behave-turn-rest-00`).*
- `services/api/src/modules/turn/__tests__/turn.test.ts`: **Used in tests** — *Verifies RFC TURN REST HMAC-SHA1 vector.*
