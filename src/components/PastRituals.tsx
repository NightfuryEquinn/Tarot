"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { cancelDialog, closeDialog } from "@/lib/dialogMotion";
import { deleteChat } from "@/lib/chat";
import { getCard } from "@/lib/locale";
import { deleteRitual, loadRituals, type PastRitual } from "@/lib/pastRituals";
import { spreadName } from "@/lib/spreads";
import { useExperience } from "./ExperienceShell";
import { useLanguage } from "./Language";
import { ReadingReport } from "./ReadingReport";
import { dialogStyle, primary, secondary, sectionWidth, textButton } from "./ui";

export function PastRituals() {
  const { locale, t } = useLanguage();
  const { reduced } = useExperience();
  const router = useRouter();
  const selected = Number(useSearchParams().get("r"));
  const [rituals, setRituals] = useState<PastRitual[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [doomed, setDoomed] = useState<PastRitual | null>(null);
  const confirm = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const refresh = () => {
    try { setRituals(loadRituals().reverse()); }
    catch { setRituals([]); setFailed(true); }
  };
  useEffect(refresh, []);
  useEffect(() => { if (selected) window.scrollTo({ top: 0, behavior: "instant" }); }, [selected]);

  const date = (time: number) => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(time);
  const title = ({ question }: PastRitual) => question.trim() || t("No question asked", "没有提出问题");

  if (!rituals) return <main id="main" className="min-h-svh" />;
  const ritual = rituals.find(item => item.time === selected);
  if (ritual) return <ReadingReport key={ritual.time} spread={ritual.spread} draws={ritual.draws} question={ritual.question}
    reduced={reduced} past={date(ritual.time)} onRestart={() => router.push("/rituals/")} />;

  return <main id="main" className={`${sectionWidth} min-h-svh pb-20`}>
    <div className="mx-auto max-w-3xl">
      <h1 ref={heading} tabIndex={-1} className="ritual-title">{t("Past Rituals", "过往解读")}</h1>
      <p className="mt-4 text-base leading-7 text-muted">{failed
        ? t("This browser is blocking saved data, so past rituals cannot be shown.", "此浏览器阻止了数据保存，无法显示过往解读。")
        : t("Finished readings are saved on this device. If you use AI chat, it can see all of them. Clearing browser data removes them.", "完成的解读保存在此设备上。如果你使用 AI 聊天，它可以看到全部解读。清除浏览器数据会将其删除。")}</p>
      {!rituals.length ? !failed && <div className="mt-12 border-t border-line pt-10">
        <p className="text-lg">{t("Nothing here yet. Your next finished reading will appear here.", "这里还没有内容。完成下一次解读后，就会出现在这里。")}</p>
        <Link href="/#ritual" className={`${primary} mt-7`}>{t("Begin a reading", "开始解读")}</Link>
      </div> : <ul className="mt-10">
        {rituals.map(item => <li key={item.time} className="flex flex-col gap-1 border-t border-line py-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
          <Link href={`/rituals/?r=${item.time}`} className="group min-w-0 flex-1 rounded-md">
            <span className="block text-sm text-muted">{date(item.time)} · {spreadName(item.spread.spreadId, locale)}</span>
            <span className={`mt-2 block break-words text-xl leading-snug underline-offset-[.35em] group-hover:underline ${item.question.trim() ? "" : "text-muted"}`}>{title(item)}</span>
            <span className="mt-2 block text-sm leading-6 text-muted">{item.draws.map(draw =>
              `${getCard(draw.id, locale).name}${draw.reversed ? t(" (reversed)", "（逆位）") : ""}`).join(t(", ", "、"))}</span>
          </Link>
          <button type="button" className={`${textButton} self-start`} aria-label={t(`Delete ritual from ${date(item.time)}`, `删除${date(item.time)}的解读`)}
            onClick={() => { setDoomed(item); confirm.current?.showModal(); }}>{t("Delete", "删除")}</button>
        </li>)}
      </ul>}
    </div>
    <dialog ref={confirm} onCancel={cancelDialog} className={dialogStyle} aria-labelledby="delete-title">
      <h2 id="delete-title">{t("Delete This Ritual?", "删除这次解读？")}</h2>
      {doomed && <p className="break-words">{date(doomed.time)} · {title(doomed)}</p>}
      <p>{t("This cannot be undone.", "删除后无法恢复。")}</p>
      <div className="flex flex-wrap items-center gap-3">
        <button className={primary} onClick={() => {
          try { if (doomed) { deleteRitual(doomed.time); deleteChat(doomed); } refresh(); }
          catch { setFailed(true); }
          closeDialog(confirm.current);
          heading.current?.focus({ preventScroll: true });
        }}>{t("Delete", "删除")}</button>
        <button className={secondary} onClick={() => closeDialog(confirm.current)}>{t("Keep it", "保留")}</button>
      </div>
    </dialog>
  </main>;
}
