"use client";
import { cancelDialog, closeDialog } from "@/lib/dialogMotion";

import { useEffect, useReducer, useRef, useState } from "react";
import { animate } from "animejs";
import { emptyReading, getPositions, meaningFor, readingReducer, restoreReading, shuffleDeck, type ReadingState } from "@/lib/reading";
import { getCard } from "@/lib/locale";
import { hasArchive, saveRitual } from "@/lib/pastRituals";
import { nextReveal, resumeRitual, type RitualStage } from "@/lib/cinematic";
import { spreadCount, spreadIds, spreadName } from "@/lib/spreads";
import type { ReadingTopic } from "@/lib/topics";
import { BurnReveal } from "./BurnReveal";
import { DealerTable } from "./DealerTable";
import { Dropdown } from "./Dropdown";
import { useExperience } from "./ExperienceShell";
import { Icon } from "./Icon";
import { useLanguage } from "./Language";
import { PositionGuide } from "./PositionGuide";
import { ReadingReport } from "./ReadingReport";
import { RevealCard } from "./RevealCard";
import { dialogStyle, eyebrow, iconButton, primary, secondary, sectionWidth, textButton } from "./ui";

const STORAGE_KEY = "midnight-arcana.reading.v2";
const archive = (reading: ReadingState) => saveRitual({
  draws: reading.selected.map(index => reading.deck[index]), question: reading.question, spread: reading,
});

export function TarotExperience() {
  const { locale, t } = useLanguage();
  const { reduced } = useExperience();
  const [reading, dispatch] = useReducer(readingReducer, emptyReading);
  const [stage, setStage] = useState<RitualStage>("intention");
  const [ready, setReady] = useState(false);
  const [round, setRound] = useState(0);
  const [focus, setFocus] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<"storage" | "shuffle" | null>(null);
  const [preferences, setPreferences] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLElement>(null);
  const restart = useRef<HTMLDialogElement>(null);
  const revealLock = useRef(false);
  const shuffleLock = useRef(false);
  const count = spreadCount(reading.spreadId);
  const positions = getPositions(locale, reading);
  const draws = reading.selected.map(index => reading.deck[index]);
  const draw = draws[focus];
  const card = draw && getCard(draw.id, locale);
  const revealed = draw && reading.revealed.includes(draw.id);
  const remaining = count - reading.revealed.length;
  const drawing = stage === "shuffle" || stage === "choose";
  const scene = drawing ? "table" : stage;

  useEffect(() => {
    try {
      const saved = restoreReading(localStorage.getItem(STORAGE_KEY)) ?? restoreReading(localStorage.getItem("midnight-arcana.reading.v1"));
      if (saved) {
        dispatch({ type: "restore", state: saved });
        const resumed = resumeRitual(saved);
        setStage(resumed.stage);
        setFocus(resumed.focus);
        // A reading finished before past rituals existed.
        if (resumed.stage === "reading" && !hasArchive()) archive(saved);
      }
    } catch {
      setNotice("storage");
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(reading)); }
    catch { setNotice("storage"); }
  }, [ready, reading]);

  useEffect(() => {
    if (reduced) return;
    let disposed = false;
    let release: (() => void) | undefined;
    void Promise.all([import("@/lib/ritualWebGL"), import("@/lib/webglRenderer")]).then(([, webgl]) => {
      if (!disposed) release = webgl.retainRenderer().release;
    }).catch(() => {});
    return () => { disposed = true; release?.(); };
  }, [reduced]);

  useEffect(() => {
    if (!ready || scene === "reading") return;
    title.current?.focus({ preventScroll: true });
    if (scene !== "intention") window.scrollTo({ top: 0, behavior: "instant" });
    if (!panel.current || reduced) return;
    const entrance = animate(panel.current, { opacity: [.35, 1], y: [8, 0], duration: 520, ease: "out(3)" });
    return () => { entrance.revert(); };
  }, [ready, scene, reduced]);

  function finishReveal() {
    revealLock.current = false;
    setBusy(false);
  }

  useEffect(() => {
    if (!busy) return;
    if (reduced) { finishReveal(); return; }
    const timer = setTimeout(finishReveal, 2550);
    return () => clearTimeout(timer);
  }, [busy, reduced]);

  function shuffle() {
    if (!ready || reading.selected.length || shuffleLock.current) return;
    shuffleLock.current = true;
    try {
      dispatch({ type: "start", deck: shuffleDeck(reading.reversals) });
      if (notice === "shuffle") setNotice(null);
      setRound(n => n + 1);
      setStage("shuffle");
    } catch {
      shuffleLock.current = false;
      setNotice("shuffle");
    }
  }

  // Called once, when the last card turns. Saving in an effect would bring back deleted rituals on reload.
  function complete() {
    try { archive(reading); }
    catch { setNotice("storage"); }
  }

  function openReport() {
    finishReveal();
    setStage("reading");
    history.replaceState(history.state, "", "#reading");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function revealNext() {
    if (revealLock.current || stage !== "reveal" || !draw) return;
    const index = revealed ? nextReveal(reading, focus) : focus;
    if (index < 0) { openReport(); return; }
    setFocus(index);
    if (!reduced) {
      revealLock.current = true;
      setBusy(true);
    }
    if (remaining === 1) complete();
    dispatch({ type: "reveal", id: draws[index].id });
  }

  function reset() {
    dispatch({ type: "reset" });
    setFocus(0);
    setStage("intention");
    setPreferences(false);
    finishReveal();
    shuffleLock.current = false;
    closeDialog(restart.current);
    history.replaceState(history.state, "", location.pathname + location.search);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  return (
    <div className="ritual-shell">
      {stage === "reading" ? (
        <ReadingReport spread={reading} draws={draws} question={reading.question} reduced={reduced} onRestart={() => restart.current?.showModal()} />
      ) : (
        <main id="main" className={`${sectionWidth} ritual-main`}>
          {stage === "intention" && (
            <section id="ritual" ref={panel} className="intention-layout">
              <h1 ref={title} tabIndex={-1} className="ritual-title">{t("What’s on Your Mind?", "此刻，有什么心事？")}</h1>
              <form className="ritual-form" onSubmit={event => { event.preventDefault(); shuffle(); }}>
                <div className="ritual-fields">
                  <label htmlFor="intention">{t("Your question (optional)", "你的问题（可留空）")}</label>
                  <textarea id="intention" className="field" aria-describedby="intention-note" rows={2} maxLength={300} value={reading.question}
                    onChange={event => dispatch({ type: "question", value: event.target.value })}
                    placeholder={t("What would you like to reflect on?", "你想思考些什么？")} />
                  <p id="intention-note" className="field-note text-sm text-muted">
                    <span>{t("Your question stays on this device unless you use AI chat.", "除非使用 AI 聊天，你的问题只保存在此设备上。")}</span>
                    {reading.question.length >= 240 && <span>{reading.question.length}/300</span>}
                  </p>
                  <Dropdown label={t("Choose a spread", "选择牌阵")} value={reading.spreadId}
                    onChange={value => dispatch({ type: "spread", value })}
                    options={spreadIds.map(value => ({ value, label: spreadName(value, locale), hint: {
                      three: t("Past influences, the present, and a possible way forward.", "过去的影响、当下的处境与可能的方向。"),
                      five: t("Five perspectives on one situation.", "从五个角度梳理同一个处境。"),
                      celtic: t("Ten positions for a closer look at a complex question.", "用十个牌位深入探索复杂的问题。"),
                      annual: t("Twelve months and an overall guide.", "十二个月的主题与全年指引。"),
                    }[value] }))} />
                </div>
                <div className="ritual-preferences">
                  <h2 className="preference-heading">{t("Reading Preferences", "解读偏好")}</h2>
                  <button type="button" className="preference-toggle" aria-expanded={preferences} aria-controls="reading-preferences"
                    onClick={() => setPreferences(value => !value)}>
                    {t("Reading Preferences", "解读偏好")} <span aria-hidden="true">{preferences ? "−" : "+"}</span>
                  </button>
                  <div className="disclosure" data-expanded={preferences} id="reading-preferences">
                    <div className="disclosure-inner">
                      <Dropdown<ReadingTopic | "auto"> label={t("Reading topic", "解读主题")} value={reading.topic ?? "auto"}
                        onChange={value => dispatch({ type: "topic", value })}
                        options={([
                          ["auto", "Automatic", "自动识别"], ["general", "General", "综合"],
                          ["relationships", "Relationships", "情感与关系"], ["work", "Work & study", "工作与学业"],
                          ["finances", "Money & resources", "金钱与资源"], ["growth", "Personal growth", "个人成长"],
                        ] as const).map(([value, en, zh]) => ({ value, label: t(en, zh) }))} />
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base">
                        <input type="checkbox" checked={reading.reversals} onChange={event => dispatch({ type: "reversals", value: event.target.checked })} />
                        {t("Include reversed cards", "包含逆位牌")}
                      </label>
                      <PositionGuide spread={reading} />
                    </div>
                  </div>
                </div>
                <button type="submit" className={`${primary} ritual-primary`} disabled={!ready}>
                  {t("Shuffle Cards", "洗牌")} <Icon name="arrow" size={17} />
                </button>
              </form>
            </section>
          )}
          {drawing && (
            <section ref={panel} className="ritual-table">
              <h1 ref={title} tabIndex={-1} className="ritual-title" aria-live="polite">
                {stage === "shuffle" ? t("Shuffling the Deck", "正在洗牌") : t("Choose Your Cards", "选择你的牌")}
              </h1>
              <p className="ritual-instructions text-sm text-muted">
                {stage === "shuffle" ? t("Your deck will open in a moment.", "牌组即将展开。")
                  : t("Swipe or drag to browse. Tap a card to choose it.", "滑动或拖动以浏览，轻触选择。")}
              </p>
              <DealerTable reading={reading} phase={stage} round={round} reduced={reduced}
                onShuffled={() => {
                  shuffleLock.current = false;
                  setStage(current => current === "shuffle" ? "choose" : current);
                  if (stage === "shuffle") requestAnimationFrame(() => {
                    if (document.activeElement === document.body) title.current?.focus({ preventScroll: true });
                  });
                }}
                onReshuffle={shuffle} onPick={index => { if (stage === "choose") dispatch({ type: "select", index }); }}
                onUndo={() => dispatch({ type: "undo" })}
                onReveal={() => { setFocus(0); setStage("reveal"); }} />
            </section>
          )}
          {stage === "reveal" && card && draw && (
            <section ref={panel} className="ritual-reveal">
              <div className="reveal-heading">
                <p className={eyebrow}>{t(`Card ${focus + 1} of ${count}`, `第 ${focus + 1} 张，共 ${count} 张`)}</p>
                <h1 ref={title} tabIndex={-1} className="ritual-title">{positions[focus].name}</h1>
                <p className="text-sm text-muted">{positions[focus].prompt}</p>
              </div>
              <div className="reveal-layout">
                <div key={draw.id} className="reveal-art">
                  {revealed
                    ? <div role="img" aria-label={`${card.name} · ${draw.reversed ? t("Reversed", "逆位") : t("Upright", "正位")}`}>
                        <RevealCard image={card.image} reversed={draw.reversed} revealed animating={busy && !reduced} />
                      </div>
                    : <button type="button" onClick={revealNext} aria-label={t("Turn over this card", "翻开这张牌")} className="block w-full">
                        <RevealCard image={card.image} reversed={draw.reversed} revealed={false} animating={false} />
                      </button>}
                </div>
                <div className="reveal-copy">
                  <div aria-live="polite" className="relative">
                    {revealed && <>
                      <p className={eyebrow}>{draw.reversed ? t("Reversed", "逆位") : t("Upright", "正位")}</p>
                      <h2 className="my-2 font-display text-3xl">{card.name}</h2>
                      <p className="text-sm leading-7 text-muted">{meaningFor(draw, locale).keywords.join(" · ")}</p>
                      {busy && !reduced && <BurnReveal key={draw.id} duration={900} delay={1200} onFinish={finishReveal} />}
                    </>}
                  </div>
                  <div className="reveal-actions">
                    <button className={primary} aria-disabled={busy} onClick={() => {
                      if (revealLock.current) return;
                      if (revealed && !remaining) openReport();
                      else revealNext();
                    }}>
                      {!revealed ? t("Reveal Card", "翻牌")
                        : remaining ? t("Reveal Next Card", "翻开下一张") : t("View My Reading", "查看我的解读")}
                      <Icon name="arrow" size={17} />
                    </button>
                    {remaining > 1 && <button className={secondary} disabled={busy} onClick={() => {
                      complete();
                      dispatch({ type: "revealRemaining" });
                      openReport();
                    }}>{t("Reveal Remaining", "翻开其余的牌")}</button>}
                    {!reading.revealed.length && <button className={textButton} onClick={() => setStage("choose")}>
                      <span aria-hidden="true">←</span> {t("Back to Cards", "返回选牌")}
                    </button>}
                  </div>
                </div>
              </div>
            </section>
          )}
          {stage !== "intention" && <button className={`${textButton} ritual-reset`} onClick={() => restart.current?.showModal()}>
            {t("Start a new reading", "开始新的解读")}
          </button>}
        </main>
      )}
      {notice && <div className="ritual-notice" role="status">
        {notice === "storage"
          ? t("Progress cannot be saved in this browser. You can still complete your reading.", "此浏览器无法保存进度，你仍可完成本次解读。")
          : t("The deck could not be shuffled. Please try again.", "无法洗牌，请重试。")}
        <button className={iconButton} onClick={() => setNotice(null)} aria-label={t("Dismiss notice", "关闭提示")}><Icon name="close" /></button>
      </div>}
      <dialog onCancel={cancelDialog} ref={restart} className={dialogStyle} aria-labelledby="restart-title">
        <h2 id="restart-title">{t("Start a New Reading?", "开始新的解读？")}</h2>
        <p>{remaining
          ? t("This clears your current cards and question.", "这会清除当前的牌阵与问题。")
          : t("You can find this reading again in Past Rituals.", "你可以在“过往解读”中再次查看这次解读。")}</p>
        <div className="flex flex-wrap items-center gap-3">
          <button className={primary} onClick={reset}>{t("Start a new reading", "开始新的解读")}</button>
          <button className={secondary} onClick={() => closeDialog(restart.current)}>{t("Keep this reading", "保留本次解读")}</button>
        </div>
      </dialog>
    </div>
  );
}
