# Design System — Voxora

## Visual Direction: Warm Studio Hardware

Inspired by Braun, Teenage Engineering, and Leica physical studio consoles: calm, tactile, daylight-ready surfaces where human faces and live media take priority over UI chrome. Zero dark-mode cyan/teal glow, zero neon accents, zero nested card boxes.

## Color Tokens

- **Canvas (`--bg-canvas`):** `#F4F2ED` (warm stone paper)
- **Surface (`--bg-surface`):** `#ECEAE3` (recessed hardware panel / dock)
- **Elevated (`--bg-elevated`):** `#FFFFFF` (active buttons, crisp input fields, focus sheets)
- **Hairline (`--border-hairline`):** `#D9D5CC` (single 1px structural dividers)
- **Hairline Strong (`--border-strong`):** `#B9B4A8` (interactive hover/outline borders)
- **Ink Primary (`--text-primary`):** `#141413` (≥ 14:1 contrast on `#F4F2ED`)
- **Ink Secondary (`--text-secondary`):** `#59564E` (≥ 6.1:1 contrast on `#F4F2ED` — WCAG AA+)
- **Signal Accent (`--accent-signal`):** `#C9410E` (vermilion-orange for active speaker, live indicator, primary action, Leave button; dark enough for ≥ 4.5:1 white text contrast)
- **Route Healthy (`--accent-ok`):** `#1B6B50` (deep forest green used strictly for healthy ICE/STUN route indicator)

## Typography

- **UI & Display (`--font-sans`):** `Instrument Sans` (loaded via `next/font/google`) — tight tracking `-0.025em` to `-0.03em` on headings, crisp legibility at 13–16px.
- **Telemetry & Identifiers (`--font-mono`):** `IBM Plex Mono` (`tabular-nums`) — used strictly for real measurements (RTT, jitter, packet loss, bitrate, codec, resolution, room IDs), never as decorative costume.

## Layout & Anti-Slop Rules

- **No eyebrow/kicker labels above headings.** Headings carry their own weight.
- **No nested bordered card boxes inside inspector panels.** `Signal Map` uses a single vertical hairline divider and flat ruled `dl` rows.
- **No same-size 3-card feature templates on `/`.** The landing hero shows a real embedded Room + Signal Map stage preview directly inside the first viewport.
- **Single elevation choice per element:** either a 1px hairline border or a subtle offset shadow — never a border under a glowing blur halo.
- **Equal left and right content edges** (`max-w-6xl mx-auto px-6` on public pages).
- **Target WCAG 2.2 AA:** visible 2px focus ring (`--accent-signal`), minimum 44px touch targets on interactive controls, non-color-only active/muted/speaking indicators.
