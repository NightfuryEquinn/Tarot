"use client";

import { QUESTION_LIMIT } from "@/lib/chat";
import { useLanguage } from "./Language";
import { sectionWidth } from "./ui";

/** Change the date with the wording. If AI chat sends anything new, also raise CONSENT in ReadingChat.tsx. */
const updated = new Date(2026, 11, 26);
type Text = [en: string, zh: string];
const sections: { title: Text; items: Text[] }[] = [
  { title: ["Using This Site", "使用本网站"], items: [
    ["Midnight Arcana is a free, personal, non-commercial project. By using it, you accept these terms.", "午夜塔罗是免费的个人非商业项目。使用本网站，即表示你接受这些条款。"],
    ["It is provided as is, with no promise that it will always be available, accurate, or free of errors. To the extent the law allows, its creator is not liable for loss that comes from using it.", "本网站按现状提供，不保证始终可用、准确或没有错误。在法律允许的范围内，创作者不对因使用本网站而造成的损失负责。"],
    ["Do not use AI chat for anything harmful or illegal, and do not try to get around its limits or overload it.", "请勿将 AI 聊天用于有害或违法的用途，也不要试图绕过限制或造成过量请求。"],
  ] },
  { title: ["What a Reading Is", "解读是什么"], items: [
    ["Tarot here is for reflection and entertainment. Cards are drawn at random. No reading, built-in or AI, can predict the future or know what another person thinks.", "这里的塔罗用于自我思考与娱乐。牌面随机抽取。无论内置解读还是 AI 解读，都不能预测未来，也无法得知他人的想法。"],
    ["Nothing here is medical, mental health, legal, or financial advice. Speak to a qualified professional before making an important decision.", "本网站的内容不构成医疗、心理健康、法律或财务建议。做重要决定前，请咨询合格的专业人士。"],
    ["If you are in danger or thinking of harming yourself, contact your local emergency or crisis service now. Do not rely on this site.", "如果你身处危险，或有伤害自己的念头，请立即联系当地的急救或危机援助机构，不要依赖本网站。"],
  ] },
  { title: ["AI Chat", "AI 聊天"], items: [
    [`You can ask the AI up to ${QUESTION_LIMIT} questions per reading. Answers from the built-in reading do not count. Clearing a chat does not give questions back.`, `每次解读最多可向 AI 提${QUESTION_LIMIT}个问题。由内置解读回答的不计入次数。清除聊天不会恢复提问次数。`],
    ["All visitors share a daily allowance. When it runs out, or the AI cannot be reached, the built-in reading answers and is labelled “not AI”.", "所有访客共用每日额度。额度用完或无法连接 AI 时，由内置解读回答，并标明「非 AI」。"],
    ["Replies are written by a machine. They can be wrong, incomplete, or unsuitable, and so can the reasoning shown with them. Check anything that matters.", "回复由机器生成，可能有误、不完整或不合适，附带的推理过程也是如此。重要的内容请自行核实。"],
  ] },
  { title: ["Your Data", "你的数据"], items: [
    ["There is no account, advertising, or tracking. Your questions, readings, past rituals, and chats are saved in this browser. Clearing browser data removes them.", "本网站没有账号、广告或跟踪。你的问题、解读、过往解读与聊天记录都保存在此浏览器中。清除浏览器数据会将其删除。"],
    ["If you agree to use AI chat, each message sends your question, the cards, the chat so far, and all past rituals saved on this device, including their questions, to Groq. With many rituals, the oldest are sent only as totals.", "如果你同意使用 AI 聊天，每条消息都会把你的问题、牌面、此前的聊天内容，以及此设备上保存的全部过往解读（包括当时的问题）发送给 Groq。解读较多时，最早的部分只以统计数字发送。"],
    ["This site’s server passes messages on and does not store them. Groq handles them under its own terms and may keep them for a limited time. Vercel hosts the site and handles technical data such as your IP address.", "本网站的服务器只负责转发消息，不会保存。Groq 按其自身条款处理这些内容，并可能在有限时间内保留。网站由 Vercel 托管，它会处理 IP 地址等技术数据。"],
    ["Do not include names, contact details, health records, or other sensitive details in your questions. Delete a past ritual to keep it out of future chats. This cannot recall what was already sent.", "请勿在问题中写入姓名、联系方式、健康记录或其他敏感信息。删除某次过往解读，以后的聊天就不会再包含它，但已发送的内容无法收回。"],
  ] },
  { title: ["Artwork, Music, and Code", "图像、音乐与代码"], items: [
    ["The 1909 card artwork is in the public domain. The background music was made with Suno’s free plan and is for non-commercial use only. The code is open source under the MIT License.", "1909年的牌面图像属于公有领域。背景音乐由 Suno 免费版生成，仅限非商业用途。代码以 MIT 许可证开源。"],
  ] },
  { title: ["Changes and Contact", "变更与联系"], items: [
    ["These terms may change; the date above shows the latest version. AI chat asks for your agreement again if it starts sending more data. Questions are welcome on the project’s GitHub page, which is public.", "条款可能会更新，以上方日期为准。如果 AI 聊天需要发送更多数据，会再次征求你的同意。如有疑问，欢迎在项目的 GitHub 页面提出，该页面是公开的。"],
  ] },
];
const links: [label: Text, href: string][] = [
  [["How Groq handles data", "Groq 如何处理数据"], "https://console.groq.com/docs/your-data"],
  [["Groq privacy policy", "Groq 隐私政策"], "https://groq.com/privacy-policy"],
  [["Vercel privacy policy", "Vercel 隐私政策"], "https://vercel.com/legal/privacy-policy"],
  [["Project on GitHub", "GitHub 项目页面"], "https://github.com/NightfuryEquinn/Tarot"],
];

export function Terms() {
  const { locale, t } = useLanguage();
  return <main id="main" className={`${sectionWidth} min-h-svh pb-20`}>
    <div className="mx-auto max-w-3xl">
      <h1 className="ritual-title">{t("Terms & Privacy", "条款与隐私")}</h1>
      <p className="mt-4 text-base leading-7 text-muted">{t("Last updated", "最近更新")}: {new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(updated)}</p>
      {sections.map(({ title, items }) => <section key={title[0]} className="mt-10 border-t border-line pt-8">
        <h2 className="font-display text-2xl">{t(...title)}</h2>
        <ul className="mt-4 list-disc space-y-3 pl-5 text-base leading-7 text-muted">
          {items.map(item => <li key={item[0]}>{t(...item)}</li>)}
        </ul>
      </section>)}
      <p className="mt-10 flex flex-wrap gap-x-7 border-t border-line pt-6 text-sm">
        {links.map(([label, href]) => <a key={href} href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">{t(...label)} ↗</a>)}
      </p>
    </div>
  </main>;
}
