"use client";

import { useEffect, useRef, useState } from "react";

type Props = { title: string; description: string; body: string };

function toPlainText(value: string) {
  return value
    .replace(/^---[\s\S]*?---/m, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/[*_~]/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function ArticleSpeaker({ title, description, body }: Props) {
  const [mounted, setMounted] = useState(false);
  const [status, setStatus] = useState<"idle" | "playing" | "paused">("idle");
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true));
    return () => {
      window.cancelAnimationFrame(frame);
      window.speechSynthesis?.cancel();
    };
  }, []);

  function stop() {
    window.speechSynthesis?.cancel();
    utterance.current = null;
    setStatus("idle");
  }

  function toggle() {
    if (!("speechSynthesis" in window)) return;
    const speech = window.speechSynthesis;
    if (status === "playing") {
      speech.pause();
      setStatus("paused");
      return;
    }
    if (status === "paused") {
      speech.resume();
      setStatus("playing");
      return;
    }
    const text = [title, description, toPlainText(body)].filter(Boolean).join("。\n");
    const next = new SpeechSynthesisUtterance(text);
    next.lang = /[\u4e00-\u9fff]/.test(text) ? "zh-CN" : "en-US";
    next.rate = 0.95;
    next.onend = stop;
    next.onerror = stop;
    utterance.current = next;
    speech.cancel();
    speech.speak(next);
    setStatus("playing");
  }

  const label = status === "playing" ? "暂停播报" : status === "paused" ? "继续播报" : "播报文章";
  return (
    <div className="article-speaker" role="group" aria-label="文章播报">
      <button type="button" disabled={!mounted || !("speechSynthesis" in window)} onClick={toggle} aria-label={label} className="article-speaker-button">
        <span aria-hidden="true">{status === "playing" ? "Ⅱ" : "▶"}</span> {label}
      </button>
      {mounted && !("speechSynthesis" in window) && <span role="status">浏览器不支持语音播报</span>}
      {status !== "idle" && <button type="button" onClick={stop} className="article-speaker-stop">停止</button>}
    </div>
  );
}
