# Design System — Voxora

## Visual Direction: Studio Desktop (Discord × Raycast)

Sleek, high-contrast, real-time communication aesthetic with **both Dark (default) and Light themes**. No cheap neon/cyber teal glow, no violet/lavender gradients, no wireframe placeholders. Technical WebRTC diagnostics (`Signal Map`, RTT, jitter, packet loss, codec, simulcast) live behind the `Stats` toggle so the default calling experience stays calm and uncluttered.

## Color Tokens

### Dark Mode (default, `data-theme="dark"`)
- **Canvas (`--bg-canvas`):** `#0e0f12`
- **Surface (`--bg-surface`):** `#15171c`
- **Elevated (`--bg-elevated`):** `#1d2027`
- **Control Hover (`--bg-hover`):** `#262a33`
- **Hairline (`--border-subtle`):** `rgba(255, 255, 255, 0.08)`
- **Hairline Strong (`--border-strong`):** `rgba(255, 255, 255, 0.16)`
- **Text Primary (`--text-primary`):** `#f4f5f7`
- **Text Secondary (`--text-secondary`):** `#989fab`
- **Primary Button (`--btn-primary-bg` / `--btn-primary-fg`):** `#f4f5f7` / `#0e0f12`
- **Accent Active / Live (`--accent-ok`):** `#22c55e` (speaking, connected, healthy ICE)
- **Accent Warn / Relay (`--accent-warn`):** `#f59e0b` (TURN relay)
- **Accent Danger (`--accent-danger`):** `#e5484d` (Leave, Record, muted alert)

### Light Mode (`data-theme="light"`)
- **Canvas (`--bg-canvas`):** `#f6f6f4`
- **Surface (`--bg-surface`):** `#ecece8`
- **Elevated (`--bg-elevated`):** `#ffffff`
- **Control Hover (`--bg-hover`):** `#e4e4df`
- **Hairline (`--border-subtle`):** `rgba(17, 18, 22, 0.09)`
- **Hairline Strong (`--border-strong`):** `rgba(17, 18, 22, 0.18)`
- **Text Primary (`--text-primary`):** `#111216`
- **Text Secondary (`--text-secondary`):** `#5c616c`
- **Primary Button (`--btn-primary-bg` / `--btn-primary-fg`):** `#111216` / `#ffffff`
- **Accent Active / Live (`--accent-ok`):** `#16a34a`
- **Accent Warn / Relay (`--accent-warn`):** `#d97706`
- **Accent Danger (`--accent-danger`):** `#dc2626`

## Typography
- **UI & Display (`--font-sans`):** `Instrument Sans` (`next/font/google`), tight display tracking `-0.03em`.
- **Telemetry & IDs (`--font-mono`):** `IBM Plex Mono` (`tabular-nums`), used strictly inside `Signal Map` and real technical readouts.

## UX & Layout Rules
- **Clean Room default:** `Signal Map` starts **closed** on `/room/[id]`. Clicking `Stats` opens the right inspector smoothly.
- **No engineering jargon clutter** on default calling surfaces.
- **Both themes tested:** every color references CSS variables (`var(--bg-canvas)`, `var(--text-primary)`, etc.).
- **WCAG 2.2 AA:** clear 2px focus ring, ≥ 44px touch targets on dock buttons, non-color-only state labels.
