"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { animate, stagger } from "animejs";
import Lenis from "lenis";
import { useLanguage, LanguageSwitch } from "./Language";
import { OfflineStatus } from "./OfflineStatus";

const tracks = ["/audios/for.mp3", "/audios/lorn.mp3"];
const volume = 0.25;
const Experience = createContext({
  entered: false,
  musicArmed: true,
  enter: () => {},
  reduced: true,
});

export const useExperience = () => useContext(Experience);

export function ExperienceShell({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const routeContent = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(false);
  const [directRitual, setDirectRitual] = useState(false);
  const [systemReduced, setSystemReduced] = useState(true);
  const [gentle, setGentle] = useState(false);
  const [sound, setSound] = useState<"ready" | "off" | "starting" | "playing" | "failed">("ready");
  const menu = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuAnimation = useRef<ReturnType<typeof animate> | null>(null);
  const player = useRef<HTMLAudioElement | null>(null);
  const track = useRef(0);
  const attempt = useRef(0);
  const fadeFrame = useRef(0);
  const requested = useRef(false);
  const reduced = gentle || systemReduced;
  useEffect(() => { document.documentElement.dataset.reduced = String(reduced); }, [reduced]);
  useEffect(() => {
    if (!routeContent.current || reduced) return;
    const entrance = animate(routeContent.current, { opacity: [.45, 1], duration: 450, ease: "out(3)" });
    return () => { entrance.revert(); };
  }, [pathname, reduced]);
  const awaitingStart = !entered && pathname === "/" && !directRitual;

  useEffect(() => {
    const sync = () => setDirectRitual(['#ritual', '#reading', '#about'].includes(location.hash));
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [pathname]);

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setSystemReduced(preference.matches);
    sync();
    preference.addEventListener("change", sync);
    try {
      setGentle(localStorage.getItem("midnight-arcana.gentle") === "true");
    } catch {}
    return () => preference.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.085,
      syncTouch: false,
      anchors: { offset: -24 },
      stopInertiaOnNavigate: true,
      prevent: (node) => Boolean(node.closest("dialog, [role=listbox]")),
    });
    const observer = new MutationObserver(() => {
      if (document.querySelector("dialog[open]")) lenis.stop();
      else lenis.start();
    });
    observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
    return () => {
      observer.disconnect();
      lenis.destroy();
    };
  }, [reduced]);

  const pause = useCallback(() => {
    attempt.current++;
    cancelAnimationFrame(fadeFrame.current);
    player.current?.pause();
  }, []);

  const play = useCallback(function play(fadeIn = false) {
    let audio = player.current;
    if (!audio) {
      audio = new Audio();
      player.current = audio;
      const element = audio;
      element.onended = () => {
        track.current = (track.current + 1) % tracks.length;
        element.src = tracks[track.current];
        if (requested.current && !document.hidden) play();
      };
      element.src = tracks[track.current];
    }

    requested.current = true;
    setSound("starting");
    const currentAttempt = ++attempt.current;
    const element = audio;
    cancelAnimationFrame(fadeFrame.current);
    element.volume = fadeIn ? 0 : volume;
    void element.play().then(() => {
      if (currentAttempt !== attempt.current) return;
      setSound("playing");
      if (!fadeIn) return;
      const start = performance.now();
      const fade = (now: number) => {
        const progress = Math.min(1, (now - start) / 2500);
        element.volume = progress * volume;
        if (progress < 1) fadeFrame.current = requestAnimationFrame(fade);
      };
      fadeFrame.current = requestAnimationFrame(fade);
    }).catch(() => {
      if (currentAttempt !== attempt.current) return;
      requested.current = false;
      setSound("failed");
    });
  }, []);

  function enter() {
    if (!entered && sound === "ready") play(true);
    setEntered(true);
  }

  function toggleSound() {
    if (awaitingStart && !player.current && (sound === "off" || sound === "ready")) {
      setSound(sound === "ready" ? "off" : "ready");
      return;
    }
    if (requested.current) {
      requested.current = false;
      pause();
      setSound("off");
    } else {
      if (player.current?.error) player.current.load();
      play();
    }
  }

  useEffect(() => {
    const onVisibility = () => {
      if (!requested.current) return;
      if (document.hidden) {
        pause();
        setSound("starting");
      } else {
        play();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      requested.current = false;
      pause();
      const audio = player.current;
      player.current = null;
      if (audio) {
        audio.onended = null;
        audio.removeAttribute("src");
        audio.load();
      }
    };
  }, [pause, play]);

  function closeMenu(immediate = false, after?: () => void) {
    const dialog = menu.current;
    if (!dialog?.open) return;
    menuAnimation.current?.revert();
    if (immediate || reduced) { dialog.close(); after?.(); }
    else {
      menuAnimation.current = animate(dialog.querySelectorAll("[data-menu-item]"), {
        opacity: [1, 0], y: [0, -8], duration: 330, delay: stagger(15),
        onComplete: () => { dialog.close(); after?.(); },
      });
    }
  }

  useEffect(() => {
    menu.current?.close();
  }, [pathname]);

  function openMenu() {
    const dialog = menu.current;
    if (!dialog) return;
    menuAnimation.current?.revert();
    dialog.showModal();
    if (!reduced) {
      menuAnimation.current = animate(dialog.querySelectorAll("[data-menu-item]"), {
        opacity: [0, 1], y: [18, 0], duration: 415, delay: stagger(27), ease: "out(3)",
      });
    }
  }

  const soundLabel = sound === "playing" || sound === "starting"
    ? t("Pause music", "暂停音乐")
    : awaitingStart && sound === "off"
      ? t("Enable music before starting", "启用开始时的音乐")
      : awaitingStart && sound === "ready"
        ? t("Disable music before starting", "关闭开始时的音乐")
      : t("Play music", "播放音乐");

  function soundToggle() {
    return (
      <button className="corner-button" type="button" onClick={toggleSound} aria-label={soundLabel} aria-pressed={sound === "playing"}>
        <span aria-hidden="true" className="sound-bars" data-playing={sound === "playing" && !reduced}><i /><i /><i /></span>
        <span>{t("Sound", "声音")} <span className="sr-only">{sound === "playing" ? t("on", "开启") : t("off", "关闭")}</span></span>
      </button>
    );
  }

  return (
    <Experience.Provider value={{ entered, enter, reduced, musicArmed: sound === "ready" }}>
      <header className="corner-controls">
        {soundToggle()}
        <button ref={trigger} type="button" className="corner-button" aria-haspopup="dialog" onClick={openMenu}>
          <span aria-hidden="true" className="menu-icon" />{t("Menu", "菜单")}
        </button>
      </header>
      <dialog data-lenis-prevent ref={menu} className="fullscreen-menu" aria-label={t("Main navigation", "主导航")}
        onCancel={(event) => { event.preventDefault(); closeMenu(); }}
        onClose={() => { menuAnimation.current?.revert(); trigger.current?.focus({ preventScroll: true }); }}>
        <div className="corner-controls">
          {soundToggle()}
          <button autoFocus type="button" className="corner-button" onClick={() => closeMenu()}>{t("Close", "关闭")} <span aria-hidden="true">×</span></button>
        </div>
        <div className="menu-content">
          <nav aria-label={t("Main navigation", "主导航")}>
            {[
              ["/#ritual", t("The Ritual", "开始解读")],
              ["/rituals/", t("Past Rituals", "过往解读")],
              ["/cards/", t("The Deck", "牌库")],
              ["/history/", t("History & Stories", "历史与故事")],
              ["/cards/#credits", t("Credits", "鸣谢")],
            ].map(([href, label]) => (
              <Link key={href} data-menu-item href={href} onClick={event => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                closeMenu(false, () => {
                  if (href === "/#ritual") setEntered(true);
                  router.push(href);
                });
              }}>{label}</Link>
            ))}
          </nav>
          <div className="menu-settings" data-menu-item>
            <LanguageSwitch />
            <button type="button" className="corner-button" disabled={systemReduced} aria-pressed={reduced}
              onClick={() => {
                setGentle(!gentle);
                try { localStorage.setItem("midnight-arcana.gentle", String(!gentle)); } catch {}
              }}>
              {reduced ? t("Motion reduced", "已减少动效") : t("Reduce motion", "减少动效")}
            </button>
            <Link href="/terms/" className="corner-button">{t("Terms & Privacy", "条款与隐私")}</Link>
            <OfflineStatus />
          </div>
        </div>
      </dialog>
      {sound === "failed" && <p className="sound-notice" role="status">{t("Music is unavailable. Use Sound to retry.", "暂时无法播放音乐。点击声音重试。")}</p>}
      <div ref={routeContent}>{children}</div>
    </Experience.Provider>
  );
}
