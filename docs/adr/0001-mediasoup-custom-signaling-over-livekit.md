---
status: accepted
---

# Use mediasoup with custom signaling instead of LiveKit

For Voxora we need both production-grade WebRTC quality (simulcast, active speaker, adaptive bitrate, multi-worker scaling) and direct ownership of signaling, SDP/ICE, transport lifecycle, and STUN/TURN configuration so the system genuinely exercises WebRTC internals. We chose `mediasoup` with a custom WebSocket signaling server and `coturn` over LiveKit (which abstracts away signaling and transport mechanics) and over writing a raw SFU in Pion (which risks stalling on RTP congestion control and packet recovery).

## Considered Options

- **LiveKit (self-hosted)**: Faster initial delivery and built-in scaling/egress, but hides too much of the signaling/SDP/ICE surface this project exists to master and demonstrate.
- **mediasoup + custom signaling + coturn**: Best balance of deep WebRTC control and production-ready C++ RTP forwarding.
- **Custom SFU (Pion WebRTC)**: Maximum low-level learning, but high risk of weak media stability and long time-to-demo.

## Consequences

- We own and must maintain the signaling protocol contract (`packages/shared`), transport state recovery on reconnect, and `PipeTransport` orchestration for multi-worker/multi-node scaling.
- `services/media` runs Node.js/TypeScript to align with `mediasoup`'s native worker API.
