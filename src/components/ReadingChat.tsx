"use client";

import { useEffect, useRef, useState } from "react";
import { askModel, buildContext, loadChat, localReply, otherRituals, saveChat, starters, type ChatMessage, type Fallback } from "@/lib/chat";
import { loadRituals, type PastRitual } from "@/lib/pastRituals";
import type { DrawnCard } from "@/lib/reading";
import type { SpreadContext } from "@/lib/spreads";
import type { ReadingTopic } from "@/lib/topics";
import { Icon } from "./Icon";
import { useLanguage } from "./Language";
import { chip, eyebrow, primary, textButton } from "./ui";

const CONSENT = "midnight-arcana.chat-consent.v1";
function read<T>(load: () => T, fallback: T): T {
  try { return load(); } catch { return fallback; }
}

/** Rendered only after a reading is restored in the browser, so storage is safe to read at once. */
export function ReadingChat({ draws, question, spread }: {
  draws: DrawnCard[]; question: string; spread: SpreadContext & { topic?: ReadingTopic | "auto" };
}) {
  const { locale, t } = useLanguage();
  const ritual = { draws, question, spread: { ...spread, spreadId: spread.spreadId ?? "five" } };
  const [agreed, setAgreed] = useState(() => read(() => localStorage.getItem(CONSENT) === "yes", false));
  const [messages, setMessages] = useState<ChatMessage[]>(() => read(() => loadChat(ritual), []));
  const [past] = useState<PastRitual[]>(() => read(loadRituals, []));
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [unsaved, setUnsaved] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef<HTMLLIElement>(null);
  const answered = useRef(false);

  useEffect(() => {
    if (answered.current) latest.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [messages]);

  const store = (next: ChatMessage[]) => {
    setMessages(next);
    try { saveChat(ritual, next); setUnsaved(false); }
    catch { setUnsaved(true); }
  };
  const send = async (value: string) => {
    const content = value.trim();
    if (!content || busy) return;
    const asked: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(asked);
    setDraft("");
    setBusy(true);
    answered.current = true;
    const reply = await askModel(buildContext(ritual, past, locale), asked, locale);
    store([...asked, typeof reply === "string"
      ? { role: "assistant", content: localReply(content, ritual, past, locale), offline: reply }
      : { role: "assistant", content: reply.text, reasoning: reply.reasoning }]);
    setBusy(false);
  };
  const reasons: Record<Fallback, string> = {
    quota: t("AI replies are used up for now, so the built-in reading answered.", "AI 回复次数暂时用完，由内置解读回答。"),
    network: t("AI chat needs a connection, so the built-in reading answered.", "AI 聊天需要联网，由内置解读回答。"),
    down: t("AI chat is unavailable right now, so the built-in reading answered.", "AI 聊天暂时无法使用，由内置解读回答。"),
  };

  return <section className="mt-14 max-w-3xl" aria-labelledby="chat-title">
    <h2 id="chat-title" className="font-display text-3xl leading-tight">{t("Ask About Your Reading", "聊聊这次解读")}</h2>
    {!agreed ? <>
      <p className="mt-4 text-base leading-7 text-muted">{t(
        "Chat with an AI that knows your cards. It sends your question, cards, messages, and up to 5 recent past rituals to Groq, an outside AI service. Chats are saved on this device.",
        "与了解你牌面的 AI 聊一聊。聊天会把你的问题、牌面、消息，以及最近最多5次过往解读发送给外部 AI 服务 Groq。聊天记录保存在此设备上。",
      )}</p>
      <button type="button" className={`${primary} mt-6`} onClick={() => {
        setAgreed(true);
        read(() => localStorage.setItem(CONSENT, "yes"), undefined);
        requestAnimationFrame(() => input.current?.focus());
      }}>{messages.length ? t("Agree and continue", "同意并继续") : t("Agree and start", "同意并开始")}</button>
    </> : <p className="mt-4 text-sm leading-7 text-muted">{t(
      "AI can be wrong. Messages, cards, and recent rituals go to Groq.",
      "AI 可能出错。消息、牌面与近期解读会发送给 Groq。",
    )}</p>}

    <ul role="log" aria-live="polite" aria-busy={busy} aria-label={t("Chat messages", "聊天消息")} className="mt-6">
      {messages.map((message, i) => <li key={i} ref={i === messages.length - 1 ? latest : undefined} className="scroll-my-28 border-t border-line py-5">
        <span className={eyebrow}>{message.role === "user" ? t("You", "你")
          : message.offline ? t("Built-in reading · not AI", "内置解读 · 非 AI") : t("AI reader", "AI 解读")}</span>
        <p className={`mt-3 whitespace-pre-line break-words text-base leading-7 ${message.role === "user" ? "text-muted" : "text-parchment"}`}>{message.content}</p>
        {message.offline && <p className="mt-3 text-sm leading-6 text-muted">{reasons[message.offline]}</p>}
        {message.reasoning && <details className="mt-3 text-sm leading-7 text-muted">
          <summary className="min-h-11 cursor-pointer py-2 text-gold">{t("See the reasoning", "查看推理过程")}</summary>
          <p className="pt-2">{t("The model’s raw working notes. They may be rough.", "这是模型的原始思考笔记，可能较为粗略，也可能是英文。")}</p>
          <p className="whitespace-pre-line break-words pt-2 italic">{message.reasoning}</p>
        </details>}
      </li>)}
      {busy && <li className="border-t border-line py-5 text-base text-muted">{t("Reading the cards…", "正在解读牌面…")}</li>}
    </ul>

    {unsaved && <p role="status" className="mb-4 text-sm leading-6 text-muted">{t("This browser is blocking saved data, so this chat will be lost when you leave.", "此浏览器阻止了数据保存，离开后聊天记录将会丢失。")}</p>}
    {agreed && <>
      <div className="mb-5 flex flex-wrap gap-2">
        {Object.entries(starters).filter(([id]) => id !== "patterns" || otherRituals(ritual, past).length > 0).map(([id, [en, zh]]) =>
          <button key={id} type="button" className={chip} disabled={busy} onClick={() => send(t(en, zh))}>{t(en, zh)}</button>)}
      </div>
      <form onSubmit={event => { event.preventDefault(); send(draft); }}>
        <label htmlFor="chat-message" className="mb-2 block text-sm">{t("Your message", "你的消息")}</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input id="chat-message" ref={input} className="field" value={draft} maxLength={300} autoComplete="off" enterKeyHint="send"
            onChange={event => setDraft(event.target.value)} placeholder={t("Ask about a card, a position, or your question", "问问某张牌、某个牌位，或你的问题")} />
          <button type="submit" className={primary} disabled={busy || !draft.trim()}>{t("Send", "发送")}<Icon name="arrow" size={18} /></button>
        </div>
      </form>
    </>}
    {messages.length > 0 && <button type="button" className={`${textButton} mt-3`} disabled={busy} onClick={() => {
      if (confirm(t("Clear this chat? This cannot be undone.", "清除这段聊天？清除后无法恢复。"))) store([]);
    }}>{t("Clear chat", "清除聊天")}</button>}
  </section>;
}
