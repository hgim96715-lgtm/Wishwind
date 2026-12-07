import { ImageResponse } from "next/og";
import { STATUS_STAMP } from "@/lib/cases/labels";
import { BRAND, BrandHeader, loadBaramong, loadBrand, PinwheelMark } from "@/lib/og/brand";
import { clip, koreanFonts } from "@/lib/og/helpers";
import { getCurrentWeekly } from "@/lib/weekly/api";

const W = 1200;
const H = 630;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const en = url.searchParams.get("locale") === "en";
  const [pick, brand, baramong] = await Promise.all([getCurrentWeekly(en ? "en" : "ko"), loadBrand(origin), loadBaramong(origin, "case")]);
  if (!pick) return Response.redirect(`${origin}/og-image.png?v=2`, 302);

  const stamp = { ...STATUS_STAMP[pick.case.status], label: en ? (pick.case.status === "SOLVED" ? "Solved" : "Unsolved") : STATUS_STAMP[pick.case.status].label };
  const title = clip(pick.case.title, en ? 40 : 22);
  const question = clip(pick.question, en ? 56 : 30);
  const choices = pick.choices.slice(0, 4).map((c) => clip(c, en ? 40 : 20));
  const tag = en ? "This week's case file" : "이번 주의 사건 파일";
  const foot = en ? "Pick one to see what others chose · wishwind.org" : "고르면 다른 사람들의 선택이 보여요 · wishwind.org";
  const texts = [tag, stamp.label, title, "Q.", question, ...choices, "ABCD", foot, "Wishwind"];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", position: "relative", background: BRAND.paper, padding: "40px 56px", fontFamily: "NotoSansKR", overflow: "hidden" }}>
        <PinwheelMark icon={brand.icon} size={380} right={-100} top={-110} opacity={0.1} />
        <BrandHeader logo={brand.logo} tag={tag} />
        <div style={{ display: "flex", flex: 1, marginTop: 22 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ display: "flex", padding: "4px 14px", border: `3px solid ${stamp.color}`, borderRadius: 8, color: stamp.color, fontSize: 22, fontWeight: 700 }}>{stamp.label}</div>
              <div style={{ display: "flex", fontSize: en ? 36 : 46, fontWeight: 700, color: BRAND.ink }}>{title}</div>
            </div>
            <div style={{ display: "flex", marginTop: 20, fontSize: en ? 26 : 32, fontWeight: 700, color: BRAND.tealDark }}>
              <span style={{ color: BRAND.orange, marginRight: 12 }}>Q.</span>
              <span>{question}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 20 }}>
              {choices.map((c, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", width: 640, padding: "10px 18px", borderRadius: 14, background: BRAND.card, border: `2px solid ${BRAND.line}`, fontSize: 24, color: BRAND.ink }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 34, height: 34, borderRadius: 999, background: BRAND.tealSoft, color: BRAND.teal, fontSize: 18, fontWeight: 700, marginRight: 14 }}>{"ABCD"[i]}</div>
                  {c}
                </div>
              ))}
            </div>
            <div style={{ display: "flex", marginTop: "auto", fontSize: 20, color: BRAND.muted }}>{foot}</div>
          </div>
          {baramong ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={baramong} width={300} height={360} style={{ objectFit: "contain", alignSelf: "flex-end" }} alt="" />
          ) : null}
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await koreanFonts(texts.join("")), headers: { "cache-control": "public, max-age=300, s-maxage=600" } },
  );
}
