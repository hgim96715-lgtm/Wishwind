import { notFound } from "next/navigation";
import { WeeklyCaseFileCard } from "@/components/home/WeeklyCaseFileCard";
import { WeeklyCaseFolder } from "@/components/home/WeeklyCaseFolder";
import type { WeeklyPick } from "@/lib/weekly/types";

/** 개발 모드 전용 미리보기: 관리실에서 이번 주 사건을 정하면 홈 맨 위에 이렇게 보임 (고르기 전 / 고른 뒤) */
const SAMPLE: WeeklyPick = {
  id: "preview",
  weekStart: "2026-11-30",
  weekEnd: "2026-12-06",
  question: "성인 실종 신고가 들어왔을 때, 스스로 떠났다고 판단하기 전에 무엇을 먼저 확인해야 할까요?",
  choices: ["마지막 행적과 CCTV", "휴대전화·금융 기록", "주변 사람들의 진술", "지금 자료만으로는 판단하기 어렵다"],
  note: "두 사람이 집을 나서는 장면은 어디에도 남지 않았습니다. 이번 주에는 이 사건을 함께 다시 펼쳐 봅니다.",
  case: {
    slug: "busan-newlywed-couple-disappearance",
    title: "부산 신혼부부 실종 사건",
    summary: "2016년 5월, 부산 수영구 광안리 인근 아파트에서 신혼살림을 꾸린 30대 부부가 귀가한 뒤 흔적 없이 사라졌습니다. 아파트 곳곳의 CCTV 22대 어디에도 두 사람이 집을 나서는 장면은 남아 있지 않았습니다.",
    status: "UNSOLVED",
    category: "MISSING",
    country: "KR",
    occurredAt: "2016-05-27",
  },
  total: 128,
  myChoice: null,
  votes: null,
};

export default function WeeklyPreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <div className="home-scene min-h-dvh">
      <main className="mx-auto max-w-5xl space-y-16 px-6 py-16">
        <div>
          <p className="text-sm text-muted">홈 (닫힌 서류철, 누르면 모달)</p>
          <WeeklyCaseFolder initial={SAMPLE} />
        </div>
        <div>
          <p className="mb-6 text-sm text-muted">고르기 전</p>
          <WeeklyCaseFileCard initial={SAMPLE} />
        </div>
        <div>
          <p className="mb-6 text-sm text-muted">고른 뒤</p>
          <WeeklyCaseFileCard initial={{ ...SAMPLE, myChoice: 0, votes: [52, 31, 18, 27], total: 128 }} />
        </div>
      </main>
    </div>
  );
}
