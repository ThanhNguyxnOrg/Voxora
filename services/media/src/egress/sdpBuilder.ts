export interface EgressRtpTrack {
  kind: 'audio' | 'video';
  port: number;
  payloadType: number;
  codecName: string;
  clockRate: number;
  channels?: number;
  fmtp?: string;
}

export interface EgressSdpOptions {
  sessionId?: string;
  address?: string;
  tracks: EgressRtpTrack[];
}

export function buildEgressSdp(options: EgressSdpOptions): string {
  if (options.tracks.length === 0) {
    throw new Error('At least one RTP track is required to build egress SDP');
  }

  const address = options.address ?? '127.0.0.1';
  const sessionId = options.sessionId ?? '0';
  const lines = [
    'v=0',
    `o=- ${sessionId} 1 IN IP4 ${address}`,
    's=Voxora Egress',
    `c=IN IP4 ${address}`,
    't=0 0',
  ];

  for (const track of options.tracks) {
    const codecPart =
      track.kind === 'audio' && track.channels
        ? `${track.codecName}/${track.clockRate}/${track.channels}`
        : `${track.codecName}/${track.clockRate}`;

    lines.push(`m=${track.kind} ${track.port} RTP/AVP ${track.payloadType}`);
    lines.push(`a=rtpmap:${track.payloadType} ${codecPart}`);
    if (track.fmtp) {
      lines.push(`a=fmtp:${track.payloadType} ${track.fmtp}`);
    }
    lines.push('a=sendonly');
  }

  return `${lines.join('\r\n')}\r\n`;
}

export function buildRecordingFfmpegArgs(sdpPath: string, outputMp4Path: string): string[] {
  return [
    '-protocol_whitelist', 'file,udp,rtp',
    '-fflags', '+genpts',
    '-i', sdpPath,
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-movflags', '+faststart',
    '-y',
    outputMp4Path,
  ];
}

export function buildLlHlsFfmpegArgs(sdpPath: string, outputDir: string): string[] {
  return [
    '-protocol_whitelist', 'file,udp,rtp',
    '-fflags', '+genpts',
    '-i', sdpPath,
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-tune', 'zerolatency',
    '-g', '60',
    '-sc_threshold', '0',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-f', 'hls',
    '-hls_time', '2',
    '-hls_list_size', '6',
    '-hls_segment_type', 'fmp4',
    '-hls_flags', 'delete_segments+append_list+independent_segments',
    '-hls_fmp4_init_filename', 'init.mp4',
    '-hls_segment_filename', `${outputDir}/seg_%05d.m4s`,
    `${outputDir}/index.m3u8`,
  ];
}
