import { ImageResponse } from "next/og";
import { adminGet } from "@/lib/admin/session";
import { STATUS_STAMP } from "@/lib/cases/labels";
import { BRAND, loadBaramong, loadBrand, PinwheelMark } from "@/lib/og/brand";
import { koreanFonts } from "@/lib/og/helpers";
import { percent, weekRangeLabel, type AdminWeeklyResponse } from "@/lib/weekly/types";

const W = 1080;
const H = 1920;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const week = url.searchParams.get("week");
  const result = url.searchParams.get("mode") === "result";
  const data = await adminGet<AdminWeeklyResponse>("/weekly");
  const pick = data.picks.find((p) => p.weekStart === week);
  if (!pick) return Response.json({ message: "그 주의 사건 파일이 없습니다" }, { status: 404 });

  const [brand, baramong] = await Promise.all([loadBrand(url.origin), loadBaramong(url.origin, "case")]);
  const stamp = STATUS_STAMP[pick.case.status];
  const range = weekRangeLabel(pick.weekStart, pick.weekEnd);
  const rows = pick.choices.map((c, i) => ({ c, p: percent(pick.votes[i] ?? 0, pick.total) }));
  const top = Math.max(...rows.map((r) => r.p));
  const footer = result ? `${pick.total.toLocaleString("ko-KR")}명이 함께 생각을 남겨 주셨습니다` : "wishwind.org에서 함께 골라 주세요";
  const texts = ["이번 주의 사건 파일", "결과", range, stamp.label, pick.case.title, "Q.", pick.question, pick.note ?? "", ...pick.choices, "ABCD%", footer, "wishwind.org"];

  const image = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", position: "relative", background: BRAND.paper, padding: "260px 80px 240px", fontFamily: "NotoSansKR", overflow: "hidden" }}>
        <PinwheelMark icon={brand.icon} size={620} right={-200} top={-160} opacity={0.09} />
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {brand.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brand.logo} width={300} height={130} alt="" />
          ) : null}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 18, marginTop: 36 }}>
          <div style={{ display: "flex", fontSize: 46, fontWeight: 700, color: BRAND.tealDark }}>{result ? "이번 주의 사건 파일 결과" : "이번 주의 사건 파일"}</div>
          <div style={{ display: "flex", fontSize: 30, color: BRAND.subtle }}>{range}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 44, padding: "48px 52px", borderRadius: 36, background: BRAND.card, border: `3px solid ${BRAND.line}` }}>
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", padding: "6px 20px", border: `4px solid ${stamp.color}`, borderRadius: 10, color: stamp.color, fontSize: 32, fontWeight: 700 }}>{stamp.label}</div>
          </div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 64, fontWeight: 700, lineHeight: 1.25, color: BRAND.ink }}>{pick.case.title}</div>
          {pick.note ? <div style={{ display: "flex", marginTop: 24, fontSize: 32, lineHeight: 1.5, color: BRAND.muted }}>{pick.note}</div> : null}

          <div style={{ display: "flex", marginTop: 44, fontSize: 44, fontWeight: 700, lineHeight: 1.35, color: BRAND.tealDark }}>
            <span style={{ color: BRAND.orange, marginRight: 16 }}>Q.</span>
            <span style={{ display: "flex", flex: 1 }}>{pick.question}</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 36 }}>
            {rows.map(({ c, p }, i) => {
              const lead = result && p === top && pick.total > 0;
              return (
                <div key={i} style={{ display: "flex", position: "relative", alignItems: "center", padding: "22px 26px", borderRadius: 22, background: BRAND.paper, border: `3px solid ${lead ? BRAND.teal : BRAND.line}`, overflow: "hidden" }}>
                  {result ? <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${p}%`, background: lead ? "#cfe4dc" : BRAND.tealSoft }} /> : null}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 52, height: 52, borderRadius: 999, background: BRAND.card, color: BRAND.teal, fontSize: 28, fontWeight: 700, marginRight: 22 }}>{"ABCD"[i]}</div>
                  <div style={{ display: "flex", flex: 1, fontSize: 36, color: BRAND.ink, fontWeight: lead ? 700 : 400 }}>{c}</div>
                  {result ? <div style={{ display: "flex", fontSize: 38, fontWeight: 700, color: lead ? BRAND.tealDark : BRAND.muted }}>{p}%</div> : null}
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginTop: "auto" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", fontSize: 34, fontWeight: 700, color: BRAND.ink }}>{footer}</div>
            {result ? <div style={{ display: "flex", fontSize: 30, color: BRAND.subtle }}>wishwind.org</div> : null}
          </div>
          {baramong ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={baramong} width={260} height={312} style={{ objectFit: "contain" }} alt="" />
          ) : null}
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await koreanFonts(texts.join("")) },
  );
  const headers = new Headers(image.headers);
  headers.set("cache-control", "no-store");
  headers.set("content-disposition", `attachment; filename="weekly-${pick.weekStart}-${result ? "result" : "question"}.png"`);
  return new Response(image.body, { status: 200, headers });
}
