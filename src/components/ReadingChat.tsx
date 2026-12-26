"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { askModel, buildContext, loadChat, localReply, otherRituals, QUESTION_LIMIT, saveChat, starters, type Chat, type ChatMessage, type Fallback } from "@/lib/chat";
import { loadRituals, type PastRitual } from "@/lib/pastRituals";
import type { DrawnCard } from "@/lib/reading";
import type { SpreadContext } from "@/lib/spreads";
import type { ReadingTopic } from "@/lib/topics";
import { Icon } from "./Icon";
import { useLanguage } from "./Language";
import { chip, eyebrow, primary, textButton } from "./ui";

/** Raise the version whenever more is sent than the visitor agreed to. */
const CONSENT = "midnight-arcana.chat-consent.v2";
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
  const [{ messages, used }, setChat] = useState<Chat>(() => read(() => loadChat(ritual), { messages: [], used: 0 }));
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

  const left = Math.max(0, QUESTION_LIMIT - used);
  const store = (next: Chat) => {
    setChat(next);
    try { saveChat(ritual, next); setUnsaved(false); }
    catch { setUnsaved(true); }
  };
  const send = async (value: string) => {
    const content = value.trim();
    if (!content || busy || !left) return;
    const asked: ChatMessage[] = [...messages, { role: "user", content }];
    setChat({ messages: asked, used });
    setDraft("");
    setBusy(true);
    answered.current = true;
    const reply = await askModel(buildContext(ritual, past, locale), asked, locale);
    store(typeof reply === "string"
      ? { messages: [...asked, { role: "assistant", content: localReply(content, ritual, past, locale), offline: reply }], used }
      : { messages: [...asked, { role: "assistant", content: reply.text, reasoning: reply.reasoning }], used: used + 1 });
    setBusy(false);
  };
  const reasons: Record<Fallback, string> = {
    quota: t("AI replies are used up for now, so the built-in reading answered. This did not use a question.", "AI 回复次数暂时用完，由内置解读回答。本次不计入提问次数。"),
    network: t("AI chat needs a connection, so the built-in reading answered. This did not use a question.", "AI 聊天需要联网，由内置解读回答。本次不计入提问次数。"),
    down: t("AI chat is unavailable right now, so the built-in reading answered. This did not use a question.", "AI 聊天暂时无法使用，由内置解读回答。本次不计入提问次数。"),
  };

  const terms = <Link href="/terms/" className="text-parchment underline underline-offset-4">{t("Terms & Privacy", "条款与隐私")}</Link>;

  return <section className="mt-14 max-w-3xl" aria-labelledby="chat-title">
    <h2 id="chat-title" className="font-display text-3xl leading-tight">{t("Ask About Your Reading", "聊聊这次解读")}</h2>
    {!agreed ? <>
      <p className="mt-4 text-base leading-7 text-muted">{t(
        `Ask an AI up to ${QUESTION_LIMIT} questions about this reading. It sends your question, cards, messages, and all past rituals saved on this device, including their questions, to Groq, an outside AI service. Chats are saved on this device.`,
        `你可以就这次解读向 AI 提${QUESTION_LIMIT}个问题。聊天会把你的问题、牌面、消息，以及此设备上保存的全部过往解读（包括当时的问题）发送给外部 AI 服务 Groq。聊天记录保存在此设备上。`,
      )} {terms}</p>
      <button type="button" className={`${primary} mt-6`} onClick={() => {
        setAgreed(true);
        read(() => localStorage.setItem(CONSENT, "yes"), undefined);
        requestAnimationFrame(() => input.current?.focus());
      }}>{messages.length ? t("Agree and continue", "同意并继续") : t("Agree and start", "同意并开始")}</button>
    </> : <p className="mt-4 text-sm leading-7 text-muted">{t(
      `You get ${QUESTION_LIMIT} AI questions per reading. The AI can see this reading and all your past rituals, sent to Groq. It can be wrong.`,
      `每次解读可向 AI 提${QUESTION_LIMIT}个问题。AI 可以看到这次解读与你的全部过往解读，内容会发送给 Groq。AI 可能出错。`,
    )} {terms}</p>}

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
    {agreed && !left && <p role="status" className="border-t border-line pt-5 text-base leading-7">{t(
      `You have asked all ${QUESTION_LIMIT} questions for this reading. Begin a new reading to ask more.`,
      `这次解读的${QUESTION_LIMIT}个问题已经用完。开始新的解读，就可以继续提问。`,
    )}</p>}
    {agreed && left > 0 && <>
      <div className="mb-5 flex flex-wrap gap-2">
        {Object.entries(starters).filter(([id]) => id !== "patterns" || otherRituals(ritual, past).length > 0).map(([id, [en, zh]]) =>
          <button key={id} type="button" className={chip} disabled={busy} onClick={() => send(t(en, zh))}>{t(en, zh)}</button>)}
      </div>
      <form onSubmit={event => { event.preventDefault(); send(draft); }}>
        <label htmlFor="chat-message" className="mb-2 flex justify-between gap-4 text-sm">{t("Your message", "你的消息")}
          <span className="text-muted">{t(`${left} of ${QUESTION_LIMIT} questions left`, `还可提问${left}次（共${QUESTION_LIMIT}次）`)}</span></label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input id="chat-message" ref={input} className="field" value={draft} maxLength={300} autoComplete="off" enterKeyHint="send"
            onChange={event => setDraft(event.target.value)} placeholder={t("Ask about a card, a position, or your question", "问问某张牌、某个牌位，或你的问题")} />
          <button type="submit" className={primary} disabled={busy || !draft.trim()}>{t("Send", "发送")}<Icon name="arrow" size={18} /></button>
        </div>
      </form>
    </>}
    {messages.length > 0 && <button type="button" className={`${textButton} mt-3`} disabled={busy} onClick={() => {
      if (confirm(t("Clear this chat? This cannot be undone, and used questions do not come back.", "清除这段聊天？清除后无法恢复，已用的提问次数也不会恢复。"))) store({ messages: [], used });
    }}>{t("Clear chat", "清除聊天")}</button>}
  </section>;
}
