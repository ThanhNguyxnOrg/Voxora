# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js App Router web client, TypeScript monorepo with pnpm/Turborepo, Fastify control-plane API, and a separate mediasoup media service. Architecture and implementation details are recorded in `docs/superpowers/specs/2026-12-31-voxora-design.md`.

## Users

The primary user for the initial Room experience is a Participant joining or taking part in a live WebRTC Room. Other confirmed user types are authenticated Users and Workspace Members, Meeting Hosts, approved Guests, and passive Broadcast Viewers.

## Product Purpose

Voxora provides community Workspaces, real-time voice/video Rooms and Meetings, and one-to-many Broadcasts. It is also a personal engineering portfolio project intended to demonstrate real ownership of WebRTC signaling, SDP/ICE, SFU routing, TURN, media observability, and production system design.

## Positioning

The portfolio's distinctive mechanism is a self-hosted mediasoup SFU with custom signaling and explicit control over WebRTC transport lifecycle, paired with a separate control plane. This describes the engineering approach, not a claim of market leadership or production scale.

## Operating Context

People use Voxora from responsive desktop and mobile browsers to join Workspace voice/stage Channels, attend invite-based Meetings, publish media as Room Participants or Broadcast Hosts, and watch public Broadcasts as Viewers. Network conditions may require TURN relay, reconnect, or device handoff.

## Capabilities and Constraints

- Domain vocabulary is governed by `GLOSSARY.md`; architectural trade-offs are captured in `docs/adr/`.
- Control-plane APIs and persistence are separate from the media service; the media service does not query PostgreSQL directly.
- A User has at most one active Participant session in a Room; reconnect may resume that session during the grace period.
- E2EE Rooms must not be recorded or broadcast by the server.
- Initial delivery is web-first. Native apps, billing, and managed WebRTC services are outside the current scope.
- Public routes are intended to be indexable; authenticated application and private Room routes are not. Real-domain SEO audit is deferred until deployment.

## Brand Commitments

The product name is Voxora. Domain terms must follow `GLOSSARY.md`. No visual identity, logo, or color system has been approved; do not imply that one exists.

## Evidence on Hand

Architecture and product intent are documented in the glossary, ADRs, design spec, and implementation plan. There is no deployed production domain/site, customer evidence, testimonial, or production performance data yet. Do not invent these claims or assets.

## Product Principles

- Keep WebRTC behavior observable and understandable rather than hiding it behind a managed service.
- Prefer dependable calls, reconnect, and TURN fallback over breadth of unfinished features.
- Separate audience-scale Broadcast delivery from interactive Room media.
- Make privacy boundaries real: a server must not claim to record or transcode E2EE media.

## Accessibility & Inclusion

Target WCAG 2.2 AA for user-facing web surfaces, including keyboard operation, clear focus, meaningful labels, and non-color-only status communication.
