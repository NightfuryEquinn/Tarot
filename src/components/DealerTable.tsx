"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { animate } from "animejs";
import { getPositions, type ReadingState } from "@/lib/reading";
import type { CardPose } from "@/lib/ritualWebGL";
import { CardBack } from "./CardBack";
import { useLanguage } from "./Language";
import { primary, secondary, textButton } from "./ui";

type Props = {
  reading: ReadingState;
  phase: "shuffle" | "choose";
  round: number;
  reduced: boolean;
  onShuffled: () => void;
  onReshuffle: () => void;
  onPick: (index: number) => void;
  onUndo: () => void;
  onReveal: () => void;
};

const SHUFFLE_MS = 2800;
const FLIGHT_MS = 600;

export function DealerTable({ reading, phase, round, reduced, onShuffled, onReshuffle, onPick, onUndo, onReveal }: Props) {
  const { t, locale } = useLanguage();
  const { deck, selected } = reading;
  const positions = getPositions(locale, reading);
  const complete = selected.length === positions.length;
  const nextPosition = positions[selected.length];
  const root = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const buttonRefs = useRef(new Map<number, HTMLButtonElement>());
  const animatedRef = useRef<ReturnType<typeof animate> | null>(null);
  const invalidate = useRef<() => void>(() => {});
  const layoutUntil = useRef(0);
  const initialTime = useRef(0);
  const flight = useRef<{ index: number; slot: number; source: CardPose; undo: boolean; progress: number } | null>(null);
  const prior = useRef(selected);
  const lastPose = useRef(new Map<number, CardPose>());
  const gesture = useRef<{ x: number; y: number; scroll: number; moved: boolean; time: number } | null>(null);
  const ignoreClick = useRef(false);
  const [highlight, setHighlight] = useState<number | null>(null);
  const [roving, setRoving] = useState(0);
  const [gpu, setGpu] = useState(false);
  const [inFlight, setInFlight] = useState<number | null>(null);
  const [inView, setInView] = useState({ first: 0, last: 4 });
  const live = useRef({ phase, highlight, selected });
  live.current = { phase, highlight, selected };
  const done = useRef(onShuffled);
  done.current = onShuffled;

  function updateViewport() {
    const element = strip.current;
    if (!element) return;
    const viewport = element.getBoundingClientRect();
    const visible = [...buttonRefs.current].filter(([, button]) => {
      const cell = button.getBoundingClientRect();
      const center = cell.left + cell.width / 2;
      return cell.width >= 22 && center >= viewport.left && center <= viewport.right;
    });
    const first = visible[0]?.[0] ?? 0;
    const last = visible.at(-1)?.[0] ?? 0;
    setInView(old => old.first === first && old.last === last ? old : { first, last });
    invalidate.current();
  }

  useEffect(() => {
    if (phase !== "shuffle") return;
    initialTime.current = performance.now();
    const timer = setTimeout(() => done.current(), reduced ? 0 : SHUFFLE_MS);
    invalidate.current();
    return () => clearTimeout(timer);
  }, [phase, round, reduced]);

  useEffect(() => {
    const viewport = strip.current;
    if (!viewport) return;
    const observer = new ResizeObserver(updateViewport);
    observer.observe(viewport);
    return () => observer.disconnect();
  // The viewport's card count stays fixed at 78 during a reading.
  }, [deck.length]);

  useEffect(() => {
    if (reduced || !canvas.current || !root.current) {
      setGpu(false);
      return;
    }
    const layer = canvas.current;
    const bounds = root.current;
    let renderer: ReturnType<typeof import("@/lib/ritualWebGL")["createCardScene"]> | undefined;
    let cancelled = false;
    let frame = 0;
    let ready = false;
    const lifts = new Map<number, number>();
    const fail = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      renderer?.dispose();
      renderer = undefined;
      setGpu(false);
    };
    const request = () => {
      if (!cancelled && renderer && !frame && !document.hidden) frame = requestAnimationFrame(draw);
    };
    function draw(now: number) {
      frame = 0;
      if (!renderer || cancelled) return;
      const area = bounds.getBoundingClientRect();
      const viewport = strip.current?.getBoundingClientRect();
      if (!area.width || !area.height || !viewport?.width) return;
      const { phase: current, highlight: focus, selected: chosen } = live.current;
      const poses: CardPose[] = [];
      let easing = false;
      for (const index of lastPose.current.keys()) {
        if (!chosen.includes(index) && !buttonRefs.current.has(index)) lastPose.current.delete(index);
      }
      for (const [index, button] of buttonRefs.current) {
        const cell = button.getBoundingClientRect();
        if (cell.width < 20) continue;
        const midpoint = cell.left + cell.width / 2;
        if (midpoint < viewport.left || midpoint > viewport.right) continue;
        const target = focus === index && !chosen.includes(index) ? 1 : 0;
        const previous = lifts.get(index) ?? 0;
        const next = previous + (target - previous) * .22;
        const lift = Math.abs(target - next) < .015 ? target : next;
        lifts.set(index, lift);
        easing ||= lift !== target;
        const offset = Math.max(-1, Math.min(1, (midpoint - viewport.left - viewport.width / 2) / (viewport.width / 2)));
        const artWidth = Math.min(cell.width * 1.38, 106);
        const pose = {
          x: midpoint - area.left + (focus !== null && Math.abs(index - focus) === 1 ? (index - focus) * 5 : 0),
          y: viewport.top - area.top + viewport.height * .51 + offset * offset * 17 - lift * 16,
          z: 5 - Math.abs(offset) * 9 + lift * 30,
          width: artWidth, height: artWidth / .6, angle: offset * .25, side: offset * .10,
        };
        if (!chosen.includes(index)) lastPose.current.set(index, pose);
        if (!chosen.includes(index) && flight.current?.index !== index) poses.push(pose);
      }
      const elapsed = now - initialTime.current;
      const visible = current === "shuffle" && initialTime.current ? choreography(elapsed, area.width, viewport.bottom - area.top, poses) : poses;
      const moving = flight.current;
      if (moving) {
        const slot = tray.current?.querySelector<HTMLElement>(`[data-slot="${moving.slot}"]`)?.getBoundingClientRect();
        if (slot) {
          const p = moving.progress;
          const fan = lastPose.current.get(moving.index) ?? moving.source;
          const inTray = { x: slot.left + slot.width / 2 - area.left, y: slot.top + slot.height / 2 - area.top, z: 0, angle: 0, width: slot.width, height: slot.height };
          const from = moving.undo ? inTray : moving.source;
          const to = moving.undo ? fan : inTray;
          const mix = (a: number, b: number) => a + (b - a) * p;
          visible.push({
            x: mix(from.x, to.x), y: mix(from.y, to.y) - Math.sin(p * Math.PI) * 28,
            z: mix(from.z, to.z) + Math.sin(p * Math.PI) * 60, angle: mix(from.angle, to.angle),
            width: mix(from.width, to.width), height: mix(from.height, to.height),
          });
        }
      }
      try {
        renderer.draw(visible, area.width, area.height);
        if (!ready) { ready = true; setGpu(true); }
        if ((current === "shuffle" && elapsed < SHUFFLE_MS) || easing || moving || now < layoutUntil.current) request();
      } catch { fail(); }
    }
    let choreography: typeof import("@/lib/ritualWebGL")["shufflePoses"];
    void import("@/lib/ritualWebGL").then(module => {
      if (cancelled) return;
      choreography = module.shufflePoses;
      renderer = module.createCardScene(layer);
      request();
    }).catch(() => { if (!cancelled) fail(); });
    invalidate.current = request;
    const observer = new ResizeObserver(request);
    observer.observe(bounds);
    document.addEventListener("visibilitychange", request);
    return () => {
      cancelled = true;
      invalidate.current = () => {};
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", request);
      renderer?.dispose();
    };
  }, [reduced]);

  useEffect(() => { invalidate.current(); }, [highlight, phase, round]);
  useEffect(() => {
    const before = prior.current;
    prior.current = selected;
    if (before.length === selected.length) return;
    layoutUntil.current = performance.now() + 360;
    const refresh = setTimeout(updateViewport, reduced ? 0 : 340);
    const undo = before.length > selected.length;
    const slot = (undo ? before : selected).length - 1;
    const index = (undo ? before : selected)[slot];
    const target = tray.current?.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
    if (target && tray.current) {
      const scroller = tray.current;
      const targetRect = target.getBoundingClientRect();
      const trayRect = scroller.getBoundingClientRect();
      if (targetRect.right > trayRect.right || targetRect.left < trayRect.left) {
        scroller.scrollBy({ left: targetRect.left - trayRect.left, behavior: reduced ? "instant" : "smooth" });
      }
    }
    const source = lastPose.current.get(index);
    animatedRef.current?.cancel();
    flight.current = null;
    setInFlight(null);
    if (gpu && !reduced && source) {
      const moving = { index, slot, source, undo, progress: 0 };
      flight.current = moving;
      if (!undo) setInFlight(slot);
      animatedRef.current = animate(moving, {
        progress: 1, duration: FLIGHT_MS, ease: "inOut(3)", onUpdate: () => invalidate.current(),
        onComplete: () => { flight.current = null; setInFlight(null); invalidate.current(); },
      });
      invalidate.current();
    }
    return () => { clearTimeout(refresh); animatedRef.current?.cancel(); flight.current = null; };
  }, [selected, gpu, reduced]);

  function browse(index: number, focus = false) {
    const direction = index < inView.first ? -1 : 1;
    let next = Math.max(0, Math.min(deck.length - 1, index));
    while (selected.includes(next)) next += direction;
    if (next < 0 || next >= deck.length) return;
    const element = buttonRefs.current.get(next);
    const viewport = strip.current;
    setRoving(next);
    if (!element || !viewport) return;
    const cell = element.getBoundingClientRect();
    const window = viewport.getBoundingClientRect();
    if (cell.left < window.left + 4 || cell.right > window.right - 4) {
      viewport.scrollTo({ left: element.offsetLeft - (viewport.clientWidth - element.offsetWidth) / 2, behavior: reduced || focus ? "instant" : "smooth" });
    }
    if (focus) element.focus({ preventScroll: true });
  }

  function keyboardBrowse(event: KeyboardEvent, index: number) {
    const direction = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (!direction && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const step = direction || (event.key === "Home" ? 1 : -1);
    let next = direction ? index + step : event.key === "Home" ? 0 : deck.length - 1;
    while (selected.includes(next)) next += step;
    if (next >= 0 && next < deck.length) browse(next, true);
  }

  function pointerStart(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary || !strip.current) return;
    ignoreClick.current = false;
    gesture.current = { x: event.clientX, y: event.clientY, scroll: strip.current.scrollLeft, moved: false, time: performance.now() };
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    const element = strip.current;
    if (!start || !element) return;
    const delta = event.clientX - start.x;
    if (Math.hypot(delta, event.clientY - start.y) > 8) {
      start.moved = true;
      ignoreClick.current = true;
    }
    if (start.moved && (event.pointerType !== "mouse" || (event.buttons & 1))) {
      if (!element.hasPointerCapture(event.pointerId)) element.setPointerCapture(event.pointerId);
      element.style.scrollSnapType = "none";
      element.scrollLeft = start.scroll - delta;
      setHighlight(null);
    }
  }

  function pointerEnd(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const start = gesture.current;
    const element = strip.current;
    gesture.current = null;
    if (!start || !element) return;
    element.style.removeProperty("scroll-snap-type");
    ignoreClick.current ||= cancelled || start.moved;
    if (start.moved && !cancelled) {
      const momentum = Math.max(-140, Math.min(140, (event.clientX - start.x) / Math.max(60, performance.now() - start.time) * 160));
      element.scrollBy({ left: -momentum, behavior: reduced ? "instant" : "smooth" });
    }
  }

  const tabIndex = selected.includes(roving) ? deck.findIndex((_, index) => !selected.includes(index)) : roving;
  return (
    <div ref={root} className="card-table" data-webgl={gpu} data-phase={phase}>
      <canvas ref={canvas} className="table-canvas" aria-hidden="true" />
      <div className="fan-frame" data-lenis-prevent>
        <div className="fan-strip" ref={strip} inert={phase === "shuffle"} onScroll={updateViewport} aria-busy={phase === "shuffle"} role="group"
          aria-label={t("Face-down cards. Use arrow keys to browse or Enter to choose.", "背面朝上的牌。按方向键浏览，按回车选择。")}
          onPointerDown={pointerStart} onPointerMove={pointerMove} onPointerUp={pointerEnd}
          onPointerCancel={event => pointerEnd(event, true)}>
          {deck.map((card, index) => {
            const chosen = selected.includes(index);
            return (
              <button type="button" key={card.id} ref={node => { if (node) buttonRefs.current.set(index, node); else buttonRefs.current.delete(index); }}
                className="fan-cell" data-chosen={chosen} aria-label={t(`Choose face-down card ${index + 1}`, `选择第 ${index + 1} 张牌`)}
                disabled={phase !== "choose" || chosen || complete} tabIndex={index === tabIndex ? 0 : -1}
                onKeyDown={event => keyboardBrowse(event, index)}
                onPointerEnter={event => { if (event.pointerType === "mouse") setHighlight(index); }}
                onPointerLeave={() => setHighlight(null)}
                onFocus={() => { setRoving(index); setHighlight(index); }}
                onBlur={() => setHighlight(null)}
                onClick={event => {
                  if (event.detail !== 0 && ignoreClick.current) return;
                  const keyboard = event.detail === 0;
                  onPick(index);
                  if (keyboard && selected.length + 1 < positions.length) {
                    const available = deck.findIndex((_, i) => i > index && !selected.includes(i));
                    browse(available >= 0 ? available : deck.findIndex((_, i) => i !== index && !selected.includes(i)), true);
                  } else if (keyboard) requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("[data-reveal-ready]")?.focus());
                }}>
                <span className="fan-art" aria-hidden="true"><CardBack compact /></span>
              </button>
            );
          })}
        </div>
        {phase === "shuffle" && !gpu && (
          <div className="shuffle-fallback" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map(index => <span key={index} style={{ "--pile-offset": index } as React.CSSProperties}><CardBack /></span>)}
          </div>
        )}
      </div>
      {phase === "shuffle" ? (
        <div className="table-actions">
          <button className={secondary} onClick={() => done.current()}>{t("Skip animation", "跳过动画")}</button>
        </div>
      ) : (
        <>
          <div className="fan-navigation">
            <button className={textButton} type="button" disabled={inView.first <= 0} onClick={() => browse(inView.first - 1)} aria-label={t("Browse previous cards", "浏览前面的牌")}>←</button>
            <p className="text-sm text-muted">{t(`Cards ${inView.first + 1}–${inView.last + 1} of 78`, `第 ${inView.first + 1}–${inView.last + 1} 张，共 78 张`)}</p>
            <button className={textButton} type="button" disabled={inView.last >= deck.length - 1} onClick={() => browse(inView.last + 1)} aria-label={t("Browse next cards", "浏览后面的牌")}>→</button>
          </div>
          <div className="tray-status" aria-live="polite">
            <p>{t(`${selected.length} of ${positions.length} chosen`, `已选 ${selected.length} 张，共 ${positions.length} 张`)}</p>
            {nextPosition && <p className="text-muted">{t("Next position", "下一个牌位")} · {nextPosition.name}</p>}
          </div>
          <div className="chosen-tray" ref={tray} data-lenis-prevent aria-label={t("Your spread", "你的牌阵")}>
            {positions.map((position, index) => (
              <div key={position.id} className="chosen-position">
                <span className="tray-slot" data-slot={index} data-filled={selected[index] !== undefined && inFlight !== index}>
                  {selected[index] !== undefined && inFlight !== index ? <CardBack compact /> : index + 1}
                </span>
                <span>{position.label}</span>
              </div>
            ))}
          </div>
          <div className="table-actions">
            {complete && <button className={primary} data-reveal-ready onClick={onReveal}>{t("Reveal my cards", "翻开我的牌")}</button>}
            {selected.length > 0
              ? <button className={secondary} onClick={onUndo}>{t("Undo", "撤销")}</button>
              : <button className={secondary} onClick={onReshuffle}>{t("Shuffle again", "重新洗牌")}</button>}
          </div>
        </>
      )}
    </div>
  );
}
