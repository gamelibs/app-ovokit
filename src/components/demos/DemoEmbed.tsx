"use client";

import { FullscreenStage } from "@/components/demos/FullscreenStage";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useGameStartOnDemoReady, reportGameStart } from "@/lib/ovo-analytics/game-start";

type Props = {
  title: string;
  src: string;
  /** play 详情页传入文章 slug：demo 引擎初始化完成时上报一次 game_start（会话内去重） */
  gameSlug?: string;
  wrapperClassName?: string;
  stageClassName?: string;
  iframeClassName?: string;
  allow?: string;
  controls?: "toolbar" | "overlay" | "none";
  showRestart?: boolean;
  restartMessage?: unknown;
  restartStrategy?: "postMessage" | "reload";
  /** 游戏画面方向：竖屏游戏用竖版容器（居中限宽），横屏用宽容器 */
  orientation?: "portrait" | "landscape";
  /** 加载占位图标（缺省从 src 同目录推导 icon.svg） */
  iconSrc?: string;
  /** 规则提示与实验指导：注入 demo 右侧页签（规则/实验），不再占用文章侧栏 */
  ruleHint?: string;
  demoLab?: Array<{ title: string; action: string; observe: string }>;
};

export function DemoEmbed({
  title,
  src,
  gameSlug,
  wrapperClassName,
  stageClassName,
  iframeClassName,
  allow,
  controls = "toolbar",
  showRestart,
  restartMessage,
  restartStrategy = "postMessage",
  orientation = "landscape",
  iconSrc,
  ruleHint,
  demoLab,
}: Props) {
  const t = useTranslations("play");
  const locale = useLocale();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useGameStartOnDemoReady(gameSlug);

  // 引擎初始化完成口径兜底：previewReady 可能在 hydration 完成前发出（SSR 页消息监听错过），
  // iframe load 后同源轮询 v2 静态包的 boot 完成标记（__OVO_EVENTS/__OVO_DATA）；跨源读不到则只靠消息监听。
  useEffect(() => {
    if (!loaded || !gameSlug) return;
    const win = iframeRef.current?.contentWindow as
      | (Window & { __OVO_EVENTS?: unknown; __OVO_DATA?: unknown })
      | undefined;
    if (!win) return;
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      try {
        if (win.__OVO_EVENTS && win.__OVO_DATA) {
          reportGameStart(gameSlug);
          clearInterval(timer);
        }
      } catch {
        clearInterval(timer);
      }
      if (tries >= 50) clearInterval(timer);
    }, 200);
    return () => clearInterval(timer);
  }, [loaded, gameSlug]);

  // 加载占位图标：缺省取 iframe 同目录 icon.svg（平台静态包自带）
  const resolvedIconSrc = useMemo(() => {
    if (iconSrc) return iconSrc;
    if (!src.includes("/index.html")) return undefined;
    return `${src.slice(0, src.indexOf("/index.html"))}/icon.svg`;
  }, [iconSrc, src]);

  // 语言 plumbing：所有 demo src 统一追加 lang（zh-CN→zh；其余一律 en —— 显式 zh 才中文）
  const effectiveSrc = useMemo(() => {
    const lang = locale === "zh-CN" ? "zh" : "en";
    let out = src;
    out += (out.includes("?") ? "&" : "?") + `lang=${lang}`;
    if (restartStrategy === "reload") out += `&r=${reloadToken}`;
    if (ruleHint) out += `&rule=${encodeURIComponent(ruleHint)}`;
    if (demoLab && demoLab.length) out += `&lab=${encodeURIComponent(JSON.stringify(demoLab))}`;
    return out;
  }, [locale, reloadToken, restartStrategy, src, ruleHint, demoLab]);

  function sendRestart() {
    if (restartStrategy === "reload") {
      setReloadToken((v) => v + 1);
      return;
    }
    const msg = restartMessage ?? { type: "demo:restart" };
    try {
      iframeRef.current?.contentWindow?.postMessage(msg, window.location.origin);
    } catch {
      // ignore
    }
  }

  const stageWrapperClass =
    wrapperClassName ??
    (orientation === "portrait"
      ? // 竖屏 demo：允许更宽的自适应布局（游戏画面 + 右侧交互面板），避免过窄导致两侧空白
        "mx-auto w-full max-w-[760px] h-[620px] relative"
      : "min-h-[360px] h-[60vh] w-full sm:h-auto sm:aspect-[4/3] lg:aspect-[16/10] relative");

  return (
    <div className="w-full">
      {controls === "toolbar" ? (
        <div className="mb-2 flex items-center justify-end gap-2">
          {showRestart ? (
            <button
              type="button"
              onClick={sendRestart}
              className="inline-flex h-9 items-center justify-center rounded-full sketch-border bg-paper px-4 text-xs font-semibold font-kalam hover:bg-paper-warm"
            >
              {t("restart")}
            </button>
          ) : null}
        </div>
      ) : null}
      <div className={stageWrapperClass}>
        <FullscreenStage
          ref={stageRef}
          title={title}
          src={effectiveSrc}
          className={stageClassName}
          iframeClassName={iframeClassName}
          allow={allow}
          iframeRef={(node) => {
            iframeRef.current = node;
            if (!node) return;
            node.addEventListener("load", () => setLoaded(true));
            // 竞态兜底：iframe 在监听器挂上前就加载完（缓存命中）时直接判定
            try {
              if (node.contentDocument && node.contentDocument.readyState === "complete") {
                setLoaded(true);
              }
            } catch {
              // 跨域 iframe 读不到 document，只能靠 load 事件
            }
          }}
          controls={controls === "overlay" ? "overlay" : "none"}
        />
        {/* 加载占位：游戏图标 + 标题，iframe 加载完成后淡出 */}
        {!loaded ? (
          <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-xl bg-paper">
            <div className="flex flex-col items-center gap-3">
              {resolvedIconSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={resolvedIconSrc} alt="" className="h-16 w-16 rounded-xl sketch-border object-contain" />
              ) : null}
              <div className="font-kalam text-sm font-semibold text-ink">{title}</div>
              <div className="text-xs text-ink-muted animate-pulse">{t("loading")}</div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
