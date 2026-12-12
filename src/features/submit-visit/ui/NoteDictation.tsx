"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "@/shared/ui";

interface Recognition {
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: () => void;
  onend: () => void;
}
type SpeechConstructor = new () => Recognition;
function getSpeech() {
  const browser = window as Window & {
    SpeechRecognition?: SpeechConstructor;
    webkitSpeechRecognition?: SpeechConstructor;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export function NoteDictation({
  disabled,
  active,
  onActive,
  onText,
}: {
  disabled: boolean;
  active: boolean;
  onActive: (state: boolean) => void;
  onText: (text: string) => void;
}) {
  const locale = useLocale();
  const t = useTranslations("visit.step3");
  const speech = useRef<Recognition | null>(null);
  const [supported, setSupported] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setSupported(Boolean(getSpeech()));
    return () => {
      const instance = speech.current;
      speech.current = null;
      instance?.abort();
    };
  }, []);
  if (!supported) return null;
  function toggle() {
    if (speech.current) {
      speech.current.stop();
      return;
    }
    const Speech = getSpeech();
    if (!Speech) return;
    setFailed(false);
    try {
      const instance = new Speech();
      speech.current = instance;
      instance.lang = locale === "id" ? "id-ID" : locale === "ru" ? "ru-RU" : "en-US";
      instance.onresult = (event) => {
        if (speech.current !== instance) return;
        const text = event.results[0]?.[0]?.transcript.trim();
        if (text) onText(text);
      };
      instance.onerror = () => {
        if (speech.current === instance) setFailed(true);
      };
      instance.onend = () => {
        if (speech.current === instance) {
          speech.current = null;
          onActive(false);
        }
      };
      onActive(true);
      instance.start();
    } catch {
      speech.current = null;
      onActive(false);
      setFailed(true);
    }
  }
  return (
    <div className="flex flex-col items-start">
      <button
        type="button"
        disabled={disabled && !active}
        aria-pressed={active}
        onClick={toggle}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-accent disabled:opacity-50"
      >
        {active ? (
          <Square className="size-4" aria-hidden="true" />
        ) : (
          <Mic className="size-4" aria-hidden="true" />
        )}
        {t(active ? "stopDictating" : "dictate")}
      </button>
      <p role="status" className="text-xs leading-4 text-ink-secondary">
        {t(failed ? "dictationFailed" : "dictationPrivacy")}
      </p>
    </div>
  );
}
