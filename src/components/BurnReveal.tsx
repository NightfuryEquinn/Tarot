"use client";

import { useEffect, useRef } from "react";
import { animate } from "animejs";

export function BurnReveal({ duration, card = false, delay = 0, onFinish }: {
  duration: number;
  card?: boolean;
  delay?: number;
  onFinish?: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let cancelled = false;
    let release: (() => void) | undefined;
    let animation: ReturnType<typeof animate> | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
      if (cancelled) return;
      cancelled = true;
      target.hidden = true;
      animation?.cancel();
      release?.();
      release = undefined;
      clearTimeout(timer);
      finishRef.current?.();
    };
    timer = setTimeout(finish, delay + duration + 350);
    void import("@/lib/burnRenderer").then(({ acquireBurnRenderer }) => {
      if (cancelled) return;
      const bounds = target.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return finish();
      const mobile = matchMedia("(pointer: coarse)").matches;
      const pixelRatio = Math.min(devicePixelRatio, mobile ? 1 : 1.5);
      target.width = Math.ceil(bounds.width * pixelRatio);
      target.height = Math.ceil(bounds.height * pixelRatio);
      const renderer = acquireBurnRenderer();
      release = () => renderer.release();
      renderer.draw(target, 0, card);
      target.style.background = "transparent";
      const state = { progress: 0 };
      animation = animate(state, {
        progress: 1, delay, duration, ease: "inOut(2)", frameRate: mobile ? 30 : 60,
        onUpdate: () => {
          try { renderer.draw(target, state.progress, card); }
          catch { finish(); }
        },
        onComplete: finish,
      });
    }).catch(() => {
      if (cancelled) return;
      animation = animate(target, { opacity: [1, 0], delay, duration: 280, onComplete: finish });
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      animation?.cancel();
      release?.();
    };
  }, [duration, card, delay]);

  return <canvas ref={canvas} aria-hidden="true" className="burn-canvas" style={{ background: "var(--color-ink)" }} />;
}
