# Voxora

Real-time video calling, community voice/text workspaces, and livestreaming platform built on WebRTC, STUN/TURN, and a self-hosted SFU.

## Language

### Community & Spaces

**Workspace**:
A persistent community space (similar to a Discord server) containing channels, members, and roles.
_Avoid_: Server, guild, org, team

**Channel**:
A named communication room inside a Workspace, typed as either `text`, `voice`, or `stage`.
_Avoid_: Group, chatroom, feed

**Member**:
A User who belongs to a Workspace, carrying one or more Roles that govern permissions.
_Avoid_: Subscriber, account

**Role**:
A named set of permissions assigned to Members within a Workspace or overridden per Channel.
_Avoid_: Rank, tier, group

### Real-Time Calling & Media

**Room**:
An active real-time WebRTC session backing either a Voice/Stage Channel or a standalone Meeting.
_Avoid_: Call, lobby, conference

**Meeting**:
A standalone, invite-link-based Room (instant or scheduled) that exists outside a Workspace hierarchy.
_Avoid_: Event, hangout, webinar

**Participant**:
A User (or approved Guest) currently joined to an active Room with a signaling session and media transports.
_Avoid_: Peer, viewer, client, user (when inside a Room)

**Producer**:
An upstream media track (audio, camera video, or screen share) published by a Participant into the SFU.
_Avoid_: Publisher, sender, upload stream

**Consumer**:
A downstream media track forwarded by the SFU to a subscribing Participant.
_Avoid_: Receiver, subscriber, download stream

**Host**:
A Participant with moderation authority inside a Meeting (admit from waiting room, mute all, kick, lock room, spotlight).
_Avoid_: Admin (reserved for Workspace/platform level), owner

### Livestreaming & Recording

**Broadcast**:
A one-to-many livestream session produced by a Stage Room, browser, or external encoder (RTMP/WHIP) and distributed via LL-HLS to Viewers.
_Avoid_: Live call, stream (when ambiguous with RTP track)

**Viewer**:
A passive audience member watching a Broadcast over LL-HLS without publishing WebRTC media tracks.
_Avoid_: Participant, listener

**Recording**:
A server-side captured media file produced from a Room or Broadcast and stored in object storage.
_Avoid_: Replay, clip, VOD (until published)

### Access & Security

**User**:
An authenticated identity registered in Voxora with profile details and credentials.
_Avoid_: Account, customer, member (outside a Workspace)

**Guest**:
An unauthenticated visitor permitted to join a specific Meeting or public Broadcast subject to Host approval or invite policy.
_Avoid_: Anonymous user, stranger
