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

  useEffect(() => {
    const sync = () => {
      if (["#ritual", "#reading", "#about"].includes(location.hash)) setDeepLink(true);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    if (entered || deepLink || reduced || !card.current) return;
    const animation = animate(card.current, {
      y: [-6, 6], rotate: [-5, -3], duration: 4200, loop: true, alternate: true, ease: "inOut(sine)",
    });
    return () => { animation.revert(); };
  }, [entered, deepLink, reduced]);

  useEffect(() => {
    if (!leaving || reduced || !scene.current) return;
    const animation = animate(scene.current, { opacity: [1, 0], duration: 1200, ease: "inOut(2)", onComplete: () => setLeaving(false) });
    return () => { animation.cancel(); };
  }, [leaving, reduced]);

  useEffect(() => {
    if (started && (!leaving || reduced)) document.querySelector<HTMLElement>("#main h1")?.focus({ preventScroll: true });
  }, [started, leaving, reduced]);

  if (deepLink || (entered && (!leaving || reduced))) return children;

  return (
    <main id="main" className="landing" ref={scene}>
      <div className="landing-copy">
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
        <div className="landing-card"><div className="size-full" ref={card}><CardBack /></div></div>
      </div>
    </main>
  );
}
