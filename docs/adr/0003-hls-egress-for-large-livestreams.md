---
status: accepted
---

# Route one-to-many livestreams through LL-HLS egress instead of SFU fan-out

An SFU excels at low-latency many-to-many Rooms (sub-second interaction), but egress bandwidth and CPU grow linearly with every subscribing Viewer. For Broadcasts targeting large audiences, we keep WebRTC/SFU for the Host(s) and interactive Speakers, and egress the mixed/primary stream through FFmpeg/GStreamer to LL-HLS segments served over HTTP/CDN (with object storage backing Recordings).

## Consequences

- Interactive Rooms stay sub-second on WebRTC; passive Viewers watch with higher latency (~2–5s) at much lower per-viewer server cost.
- Recording and Broadcast share an egress pipeline design, allowing us to build Recording first and extend it to HLS segments.
