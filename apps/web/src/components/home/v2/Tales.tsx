"use client";

import Image from "next/image";
import Link from "@/i18n/Link";
import { useState } from "react";
import { LuArrowRight } from "react-icons/lu";
import type { HomeData } from "./data";

/**
 * 바라몽의 이야기: 한 장의 보드 안에 왼쪽은 카드뉴스 목록, 오른쪽은 고른 이야기의 앞 장들이 부채처럼 펼쳐짐.
 * 목록을 누르면 오른쪽 카드 묶음이 바뀌고, 카드 묶음을 누르면 그 이야기로 들어감
 */
export function Tales({ stories, lang }: { stories: HomeData["stories"]; lang: "ko" | "en" }) {
  const en = lang === "en";
  const [active, setActive] = useState(0);
  const cur = stories[active];
  return (
    <section className="hv2-section" aria-labelledby="hv2-tales-title">
      <div className="hv2-tales hv2-reveal" data-trail>
        <span className="hv2-tales__tab" aria-hidden />
        <div className="hv2-tales__copy">
          <p className="hv2-eyebrow">Baramong&apos;s stories</p>
          <h2 id="hv2-tales-title" className="hv2-h2 mt-2">{en ? "Baramong's stories" : "바라몽의 이야기"}</h2>
          <p className="hv2-lead">{en ? "Laws and habits a case left behind, as watercolor cards." : "사건이 남긴 법과 습관, 알아 두면 도움이 되는 이야기를 수채화 카드로 정리했어요."}</p>
          {stories.length > 0 && (
            <ol className="hv2-tales__list">
              {stories.map((s, i) => (
                <li key={s.id}>
                  <button type="button" aria-pressed={i === active} onClick={() => setActive(i)}>
                    <span className="hv2-tales__no">{String(i + 1).padStart(2, "0")}</span>
                    <span className="hv2-tales__t">{s.title}</span>
                    <span className="hv2-tales__n">{en ? `${s.count} cards` : `${s.count}장`}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
          <Link href="/changes" className="hv2-more">{en ? "All stories" : "이야기 모두 보기"} <LuArrowRight aria-hidden /></Link>
        </div>

        <div className="hv2-tales__stage">
          {cur ? (
            <Link href={`/changes/cards/${cur.id}`} className="hv2-deck" key={cur.id} aria-label={en ? `Read "${cur.title}"` : `‘${cur.title}’ 카드뉴스 넘겨 보기`}>
              {[...cur.slides].reverse().map((src, k, arr) => (
                <span key={src} className="hv2-deck__card" style={{ ["--k" as string]: arr.length - 1 - k }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" loading="lazy" decoding="async" />
                </span>
              ))}
            </Link>
          ) : (
            <span className="hv2-deck hv2-deck--empty" aria-hidden><span className="hv2-deck__card" /></span>
          )}
          <span className="hv2-tales__bubble">{cur ? (en ? "Swipe through with me!" : "같이 넘겨 볼래요?") : en ? "New cards soon" : "곧 새 카드가 나와요"}</span>
          <Image src="/images/rooms/changes-character.webp" alt="" width={256} height={256} className="hv2-tales__mascot" />
          {cur?.summary && <p className="hv2-tales__sum">{cur.summary}</p>}
        </div>
      </div>
    </section>
  );
}
