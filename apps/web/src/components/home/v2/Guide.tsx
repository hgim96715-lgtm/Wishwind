"use client";

import Image from "next/image";
import Link from "@/i18n/Link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { LuArrowRight, LuX } from "react-icons/lu";
import type { HomeData } from "./data";

type Line = { label: string; text: string; href: string; go: string };

const CLOSED_KEY = "ww-guide-closed";
const noop = () => () => {};
const readClosed = () => { try { return localStorage.getItem(CLOSED_KEY) === kstToday(); } catch { return false; } };
const kstToday = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);

/** 받침이 있으면 a, 없으면 b ('이/가', '은/는') */
function josa(word: string, a: string, b: string) {
  const ch = word.trim().replace(/[\s)'"’”]+$/, "").slice(-1);
  const code = ch.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return a;
  return (code - 0xac00) % 28 ? a : b;
}
const shortTitle = (t: string) => t.replace(/\s*\([^)]*\)\s*$/, "").trim();

function buildLines(data: Pick<HomeData, "dated" | "drawers" | "briefing" | "stats">, lang: "ko" | "en"): Line[] {
  const en = lang === "en";
  const today = kstToday();
  const [yyyy, mmdd] = [Number(today.slice(0, 4)), today.slice(5)];
  const lines: Line[] = [];
  // 1) 오늘 날짜에 일어난 사건: 조용히 오늘의 기억으로 추천
  for (const c of data.dated.filter((d) => d.mmdd === mmdd).slice(0, 2)) {
    const years = c.year ? yyyy - c.year : null;
    const name = shortTitle(c.title);
    lines.push({
      label: en ? "Today's memory" : "오늘의 기억",
      text: en
        ? `${years ? `${years} years ago today` : "On this day"}, ${name}. Shall we start with this record today?`
        : years
          ? `오늘은 ‘${name}’${josa(name, "이", "가")} 일어난 지 ${years}년이 되는 날이에요. 오늘은 이 기록부터 읽어 볼래요?`
          : `오늘은 ‘${name}’${josa(name, "이", "가")} 일어난 날이에요. 오늘은 이 기록부터 읽어 볼래요?`,
      href: `/cases?file=${encodeURIComponent(c.slug)}`,
      go: en ? "Read the record" : "기록 읽기",
    });
  }
  // 2) 오늘 날짜에 맞는 기록이 없으면, 날마다 바뀌는 미제 사건 한 건
  if (lines.length === 0 && data.drawers.ALL.length > 0) {
    const day = Math.floor(Date.parse(today) / 86_400_000);
    const c = data.drawers.ALL[day % data.drawers.ALL.length];
    const name = shortTitle(c.title);
    lines.push({
      label: en ? "Today's memory" : "오늘의 기억",
      text: en ? `Today, let's revisit ${name}. Some answers are still out there.` : `오늘은 ‘${name}’${josa(name, "을", "를")} 다시 펼쳐 볼까요? 아직 답을 기다리는 기록이에요.`,
      href: `/cases?file=${encodeURIComponent(c.slug)}`,
      go: en ? "Read the record" : "기록 읽기",
    });
  }
  lines.push({
    label: en ? "Good to know" : "알아 두면 좋아요",
    text: en ? "In Korea you don't have to wait 24 hours to report someone missing. Call 182 right away." : "실종 신고는 24시간을 기다릴 필요가 없어요. 걱정되면 바로 182에 알려 주세요.",
    href: "/help",
    go: en ? "Where to call" : "신고·상담 번호",
  });
  if (data.stats.missing) {
    lines.push({
      label: en ? "The garden" : "실종자들의 정원",
      text: en ? `${data.stats.missing.toLocaleString("en-US")} people are still awaited. Will you light a small lantern for one of them?` : `지금 ${data.stats.missing.toLocaleString("ko-KR")}명이 돌아오기를 기다리고 있어요. 한 사람의 이름을 기억해 줄래요?`,
      href: "/missing",
      go: en ? "Visit the garden" : "정원으로",
    });
  }
  if (data.briefing[0]) {
    lines.push({
      label: en ? "Today's briefing" : "오늘의 브리핑",
      text: data.briefing[0],
      href: "/briefing",
      go: en ? "Open the briefing" : "브리핑 보기",
    });
  }
  return lines;
}

/**
 * 히어로 바로 아래 바라몽의 말풍선. 팝업·깜빡임 없이 제자리에 놓이고, 누르면 다음 이야기로 부드럽게 바뀜.
 * 닫으면 그날은 다시 보이지 않음 (한국 날짜 기준)
 */
export function Guide({ data, lang }: { data: Pick<HomeData, "dated" | "drawers" | "briefing" | "stats">; lang: "ko" | "en" }) {
  const en = lang === "en";
  // 날짜·저장값에 따라 달라지므로 브라우저에서만 고름 (서버 그림과 어긋나지 않게 서버에서는 비워 둠)
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const closedToday = useSyncExternalStore(noop, readClosed, () => false);
  const [closedNow, setClosedNow] = useState(false);
  const closed = closedToday || closedNow;
  const [i, setI] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const lines = useMemo(() => (ready ? buildLines(data, lang) : []), [ready, data, lang]);
  if (!ready || closed || lines.length === 0) return <div className="min-h-[1px]" aria-hidden />;
  const line = lines[i % lines.length];
  const next = () => {
    if (lines.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setI((v) => v + 1); return; }
    setLeaving(true);
    window.setTimeout(() => { setI((v) => v + 1); setLeaving(false); }, 280);
  };
  return (
    <aside className="hv2-guide hv2-reveal" data-in aria-label={en ? "A note from Baramong" : "바라몽의 한마디"}>
      <Image src="/images/flyer/baramong-case.png" alt="" width={256} height={256} className="hv2-guide__mascot" />
      <div className="hv2-guide__bubble">
        <p className="hv2-guide__label"><span aria-hidden>✦</span>{line.label}</p>
        <button type="button" className="hv2-guide__text" data-leaving={leaving || undefined} onClick={next} aria-live="polite" aria-label={`${line.text} ${en ? "(tap for the next note)" : "(누르면 다음 이야기)"}`}>
          {line.text}
        </button>
        <div className="hv2-guide__row">
          <span className="hv2-guide__dots" aria-hidden>{lines.map((_, k) => <i key={k} data-on={k === i % lines.length || undefined} />)}</span>
          <Link href={line.href} className="hv2-guide__go">{line.go} <LuArrowRight aria-hidden /></Link>
        </div>
        <button type="button" className="hv2-guide__close" aria-label={en ? "Close Baramong's note for today" : "오늘은 바라몽 말풍선 닫기"} onClick={() => { setClosedNow(true); try { localStorage.setItem(CLOSED_KEY, kstToday()); } catch {} }}>
          <LuX aria-hidden className="size-4" />
        </button>
      </div>
    </aside>
  );
}
