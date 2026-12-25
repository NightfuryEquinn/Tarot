"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate } from "animejs";
import { useExperience } from "./ExperienceShell";
import { useLanguage } from "./Language";
import { BurnReveal } from "./BurnReveal";
import { CardBack } from "./CardBack";

export function RitualEntry({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const { entered, enter, reduced, musicArmed } = useExperience();
  const [deepLink, setDeepLink] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [started, setStarted] = useState(false);
  const scene = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const visual = useRef<HTMLCanvasElement>(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    const sync = () => {
      if (["#ritual", "#reading", "#about"].includes(location.hash)) setDeepLink(true);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    if (deepLink || reduced || !visual.current || (entered && !leaving)) return;
    const canvas = visual.current;
    let disposed = false;
    let scene: ReturnType<typeof import("@/lib/ritualWebGL")["createCardScene"]> | undefined;
    let frame = 0;
    let last = 0;
    const started = performance.now();
    const render = (now: number) => {
      if (disposed || !scene) return;
      frame = requestAnimationFrame(render);
      if (document.hidden || now - last < 28) return;
      last = now;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const p = Math.min(1, (now - started) / 1000);
      try {
        scene.draw([{
          x: w * .5, y: h * .52 + Math.sin(now / 1450) * 5 + (leaving ? p * 24 : 0),
          z: 0, width: w * (leaving ? .82 - p * .26 : .82),
          height: h * (leaving ? .82 - p * .26 : .82),
          angle: -.08 + Math.sin(now / 1700) * .024,
        }], w, h);
        setRendered(true);
      } catch {
        cancelAnimationFrame(frame);
        setRendered(false);
      }
    };
    void import("@/lib/ritualWebGL").then(({ createCardScene }) => {
      if (disposed) return;
      scene = createCardScene(canvas);
      frame = requestAnimationFrame(render);
    }).catch(() => {});
    return () => { disposed = true; cancelAnimationFrame(frame); scene?.dispose(); };
  }, [entered, deepLink, leaving, reduced]);

  useEffect(() => {
    if (entered || deepLink || reduced || !card.current) return;
    const animation = animate(card.current, {
      y: [-6, 6], rotate: [-5, -3], duration: 4200, loop: true, alternate: true, ease: "inOut(sine)",
    });
    return () => { animation.revert(); };
  }, [entered, deepLink, reduced]);

  useEffect(() => {
    if (!leaving || reduced || !scene.current) return;
    const animation = animate(scene.current, { opacity: [1, 0], duration: 650, ease: "inOut(2)", onComplete: () => setLeaving(false) });
    return () => { animation.cancel(); };
  }, [leaving, reduced]);

  useEffect(() => {
    if (started && (!leaving || reduced)) document.querySelector<HTMLElement>("#main h1")?.focus({ preventScroll: true });
  }, [started, leaving, reduced]);

  const showLanding = !deepLink && (!entered || (leaving && !reduced));
  const transitioning = entered && showLanding;
  return (
    <>
    {(entered || deepLink) && <div inert={transitioning}>{children}</div>}
    {showLanding && <main id={transitioning ? undefined : "main"} className="landing" data-transitioning={transitioning} ref={scene}>
      <div className="landing-copy">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="landing-mark" src="/icon.svg" width="100" height="100" alt="" />
        <h1 className="landing-title">
          Midnight <em>Arcana</em>
          {!reduced && !leaving && <BurnReveal duration={1600} />}
        </h1>
        <button type="button" className="landing-start" onClick={() => {
          if (entered) return;
          setLeaving(!reduced);
          setStarted(true);
          enter();
        }}>{t("Start", "开始")} <span aria-hidden="true" /></button>
        <p className="text-sm text-muted">{musicArmed ? t("Music begins with Start", "点击开始播放音乐") : t("Music off", "音乐已关闭")}</p>
      </div>
      <div className="landing-object" aria-hidden="true" onPointerMove={(event) => {
        if (reduced || event.pointerType === "touch") return;
        const bounds = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty("--tilt-x", `${(0.5 - (event.clientY - bounds.top) / bounds.height) * 10}deg`);
        event.currentTarget.style.setProperty("--tilt-y", `${((event.clientX - bounds.left) / bounds.width - 0.5) * 14}deg`);
      }} onPointerLeave={(event) => {
        event.currentTarget.style.removeProperty("--tilt-x");
        event.currentTarget.style.removeProperty("--tilt-y");
      }}>
        <div className="landing-card relative">
          <div className="size-full" ref={card} style={{ opacity: rendered && !reduced ? 0 : 1 }}><CardBack /></div>
          <canvas ref={visual} className="landing-webgl" hidden={!rendered && reduced} />
        </div>
      </div>
    </main>}
    </>
  );
}
