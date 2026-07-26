"use client";

import { Player } from "@remotion/player";
import { useEffect, useRef } from "react";
import { Explainer } from "@/video/Explainer";
import { FPS, TOTAL_FRAMES } from "@/video/theme";

export function ExplainerPlayer() {
  const ref = useRef(null);
  const hostRef = useRef(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) ref.current?.pause();
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={hostRef}
      className="overflow-hidden rounded-tile border border-line bg-sunken shadow-[0_28px_80px_-32px_rgba(0,0,0,0.55)]"
    >
      <Player
        ref={ref}
        component={Explainer}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        compositionWidth={1920}
        compositionHeight={1080}
        style={{ width: "100%" }}
        controls
        loop
        doubleClickToFullscreen
        spaceKeyToPlayOrPause={false}
        acknowledgeRemotionLicense
      />
    </div>
  );
}
