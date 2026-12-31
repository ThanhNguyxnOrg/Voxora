'use client';

import Hls from 'hls.js';
import { useEffect, useRef, useState } from 'react';

export function HlsPlayer({ src, title }: { src: string; title: string }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
      setStatus('ready');
      return;
    }

    if (Hls.isSupported()) {
      const hls = new Hls({ lowLatencyMode: true });
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => setStatus('ready'));
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) setStatus('error');
      });
      return () => hls.destroy();
    }

    setStatus('error');
  }, [src]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black">
      <video
        ref={videoRef}
        controls
        playsInline
        aria-label={title}
        className="aspect-video w-full bg-black"
      />
      {status === 'error' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-6 text-center text-sm text-slate-300">
          Broadcast stream is currently offline or unavailable.
        </div>
      )}
    </div>
  );
}
