/**
 * 전단지 그림 (Satori용 JSX). next/og와 따로 떼어 둬서 같은 그림을 미리보기에서도 그릴 수 있음.
 * 우리 결: 크림 모눈종이 위에 테이프로 붙인 종이, 명조 제목, 수채화 언덕과 바라몽
 */
import type { ReactNode } from "react";

export const FLYER = {
  paper: "#f4ecdc",
  grid: "#e8dcc4",
  card: "#fffaf0",
  memo: "#fdf1d6",
  ink: "#2f261b",
  text: "#4f4335",
  muted: "#7c6d57",
  clay: "#b4573a",
  jade: "#3f6a54",
  tapeYellow: "rgba(241,217,160,0.88)",
  tapeSage: "rgba(188,211,196,0.9)",
  tapePink: "rgba(231,183,164,0.9)",
  hillBack: "#c9d6bf",
  hillFront: "#aec3a3",
};

const SERIF = "NanumMyeongjo";
const SANS = "NotoSansKR";

export interface CaseFlyerData {
  logo: string | null;
  baramong: string | null;
  qr: string;
  stampLabel: string;
  stampColor: string;
  title: string;
  titleNote: string | null;
  meta: string;
  summary: string;
  question: string | null;
}

export interface MissingFlyerData {
  logo: string | null;
  baramong: string | null;
  qr: string;
  photo: string | null;
  name: string;
  missingOn: string;
  place: string;
  appearance: string | null;
  tip: string;
  source: string;
}

/** 띄어쓰기에서만 줄을 바꿈 (Satori는 숫자·한글 사이에서도 끊어서 어절마다 따로 그림) */
export function Words({ text, gap = "0.28em" }: { text: string; gap?: string }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap" }}>
      {text.split(" ").map((w, i) => (
        <span key={i} style={{ marginRight: gap }}>{w}</span>
      ))}
    </div>
  );
}

function Tape({ color, width = 150, top = -22, rotate = -3, left = "50%" }: { color: string; width?: number; top?: number; rotate?: number; left?: string }) {
  return <div style={{ position: "absolute", top, left, width, height: 44, marginLeft: -width / 2, background: color, transform: `rotate(${rotate}deg)` }} />;
}

/** 크림 모눈종이 바탕 + 아래쪽 수채화 언덕 */
function Sheet({ width, children, hills = true }: { width: number; height?: number; children: ReactNode; hills?: boolean }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
        backgroundColor: FLYER.paper,
        backgroundImage: `linear-gradient(${FLYER.grid} 2px, transparent 2px), linear-gradient(90deg, ${FLYER.grid} 2px, transparent 2px)`,
        backgroundSize: "60px 60px",
        fontFamily: SANS,
        color: FLYER.text,
      }}
    >
      {hills && (
        <svg width={width} height={360} viewBox={`0 0 ${width} 360`} style={{ position: "absolute", left: 0, bottom: 0 }}>
          <path d={`M0 150 C ${width * 0.2} 90 ${width * 0.42} 110 ${width * 0.62} 150 S ${width * 0.9} 190 ${width} 130 V360 H0 Z`} fill={FLYER.hillBack} />
          <path d={`M0 240 C ${width * 0.25} 200 ${width * 0.5} 215 ${width * 0.72} 245 S ${width * 0.92} 262 ${width} 228 V360 H0 Z`} fill={FLYER.hillFront} />
        </svg>
      )}
      {children}
    </div>
  );
}

function Logo({ logo, width }: { logo: string | null; width: number }) {
  return logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logo} width={width} height={width / 3} style={{ marginLeft: -10 }} alt="" />
  ) : (
    <div style={{ display: "flex", fontSize: width / 6, fontWeight: 700, color: FLYER.jade }}>Wishwind</div>
  );
}

function Stamp({ label, color, size = 1 }: { label: string; color: string; size?: number }) {
  return (
    <div style={{ display: "flex", padding: `${8 * size}px ${26 * size}px`, border: `${5 * size}px solid ${color}`, borderRadius: 12 * size, color, fontSize: 44 * size, fontWeight: 700, letterSpacing: 8 * size, transform: "rotate(-7deg)", opacity: 0.9 }}>
      {label}
    </div>
  );
}

/** 바라몽 + 말풍선 + 폴라로이드 QR (맨 아래 언덕 위) */
function Ground({ baramong, qr, say, caption, scale = 1 }: { baramong: string | null; qr: string; say: string; caption: string; scale?: number }) {
  const b = 270 * scale;
  const q = 170 * scale;
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexShrink: 0 }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        {baramong && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={baramong} width={b} height={b} style={{ marginLeft: -16 * scale }} alt="" />
        )}
        <div style={{ display: "flex", flexDirection: "column", position: "relative", marginLeft: 6 * scale, marginBottom: b * 0.35, width: 480 * scale, padding: `${20 * scale}px ${26 * scale}px`, borderRadius: 28 * scale, background: FLYER.card, boxShadow: "0 10px 24px rgba(80,56,20,0.16)", fontSize: 28 * scale, lineHeight: 1.5, color: FLYER.ink, fontWeight: 700 }}>
          {/* 말풍선 꼬리 (바라몽 쪽) */}
          <div style={{ position: "absolute", left: -12 * scale, top: 40 * scale, width: 28 * scale, height: 28 * scale, background: FLYER.card, transform: "rotate(45deg)" }} />
          <Words text={say} />
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", position: "relative", padding: `${14 * scale}px ${14 * scale}px ${16 * scale}px`, background: "#ffffff", boxShadow: "0 14px 28px rgba(60,44,24,0.25)", transform: "rotate(3deg)", marginBottom: 30 * scale }}>
        <Tape color={FLYER.tapeSage} width={90 * scale} top={-16 * scale} rotate={-4} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} width={q} height={q} alt="" />
        <div style={{ display: "flex", marginTop: 10 * scale, fontSize: 22 * scale, fontWeight: 700, color: FLYER.ink }}>{caption}</div>
      </div>
    </div>
  );
}

/** 인스타그램 스토리 (1080×1920) · 피드 (1080×1350, compact) */
export function CaseFlyer({ d, compact = false }: { d: CaseFlyerData; compact?: boolean }) {
  const W = 1080;
  const H = compact ? 1350 : 1920;
  const s = compact ? 0.82 : 1;
  const titleSize = (d.title.length > 22 ? 70 : d.title.length > 14 ? 84 : 100) * s;
  return (
    <Sheet width={W} height={H}>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, position: "relative", padding: compact ? "56px 70px 40px" : "80px 84px 56px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <Logo logo={d.logo} width={300 * s} />
          <div style={{ display: "flex", padding: `${10 * s}px ${26 * s}px`, borderRadius: 999, background: "#e6cf9c", color: "#4a3a22", fontSize: 30 * s, fontWeight: 700 }}>사건 파일</div>
        </div>

        {/* 사건 종이 */}
        <div style={{ display: "flex", flexDirection: "column", flexShrink: 0, position: "relative", marginTop: 52 * s, padding: `${54 * s}px ${56 * s}px ${50 * s}px`, background: FLYER.card, borderRadius: 8, boxShadow: "0 18px 36px rgba(80,56,20,0.18)", transform: "rotate(-1deg)" }}>
          <Tape color={FLYER.tapeYellow} width={190 * s} top={-24 * s} rotate={-3} />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 26 * s }}>
            <div style={{ display: "flex", flex: 1, minWidth: 0, marginRight: 24 * s, fontSize: 30 * s, color: FLYER.muted }}>{d.meta}</div>
            <div style={{ display: "flex", flexShrink: 0 }}>
              <Stamp label={d.stampLabel} color={d.stampColor} size={s * 0.85} />
            </div>
          </div>
          <div style={{ display: "flex", fontSize: titleSize, fontFamily: SERIF, fontWeight: 800, lineHeight: 1.3, color: FLYER.ink }}>
            <Words text={d.title} gap="0.3em" />
          </div>
          {d.titleNote && <div style={{ display: "flex", marginTop: 10 * s, fontSize: titleSize * 0.5, fontFamily: SERIF, fontWeight: 700, color: FLYER.muted }}>{d.titleNote}</div>}
          <div style={{ display: "flex", height: 0, borderTop: `3px dashed ${FLYER.grid}`, margin: `${34 * s}px 0` }} />
          <div style={{ display: "flex", fontSize: 38 * s, lineHeight: 1.7, color: FLYER.text }}>
            <Words text={d.summary} />
          </div>
        </div>

        {/* 함께 생각해 볼 질문 */}
        {d.question && (
          <div style={{ display: "flex", flexDirection: "column", flexShrink: 0, position: "relative", marginTop: 56 * s, marginLeft: 40 * s, padding: `${50 * s}px ${50 * s}px ${44 * s}px`, background: FLYER.memo, borderRadius: 6, boxShadow: "0 14px 28px rgba(80,56,20,0.16)", transform: "rotate(1.2deg)" }}>
            <Tape color={FLYER.tapeSage} width={150 * s} top={-22 * s} rotate={3} />
            <div style={{ display: "flex", alignItems: "center", gap: 18 * s }}>
              <div style={{ display: "flex", width: 58 * s, height: 58 * s, alignItems: "center", justifyContent: "center", borderRadius: 999, border: `4px solid ${FLYER.clay}`, color: FLYER.clay, fontSize: 32 * s, fontWeight: 700, transform: "rotate(-8deg)" }}>Q</div>
              <div style={{ display: "flex", fontSize: 30 * s, fontWeight: 700, color: FLYER.clay }}>함께 생각해 볼 질문</div>
            </div>
            <div style={{ display: "flex", marginTop: 20 * s, fontSize: 42 * s, fontFamily: SERIF, fontWeight: 800, lineHeight: 1.55, color: FLYER.ink }}>
              <Words text={d.question} />
            </div>
          </div>
        )}

        <div style={{ display: "flex", flex: 1 }} />
        <Ground baramong={d.baramong} qr={d.qr} say="같은 일이 다시 일어나지 않도록, 함께 기억해 주세요" caption="사건 파일 열기" scale={compact ? 0.78 : 1} />
      </div>
    </Sheet>
  );
}

export function MissingFlyer({ d }: { d: MissingFlyerData }) {
  const W = 1080;
  return (
    <Sheet width={W} height={1920}>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, position: "relative", padding: "80px 84px 56px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <Logo logo={d.logo} width={300} />
          <div style={{ display: "flex", padding: "10px 26px", borderRadius: 999, background: FLYER.clay, color: "#fffaf0", fontSize: 32, fontWeight: 700 }}>이 분을 찾습니다</div>
        </div>

        <div style={{ display: "flex", flexShrink: 0, marginTop: 64, gap: 48, alignItems: "flex-start" }}>
          {/* 폴라로이드 사진 */}
          <div style={{ display: "flex", flexDirection: "column", position: "relative", padding: "18px 18px 70px", background: "#ffffff", boxShadow: "0 18px 36px rgba(60,44,24,0.25)", transform: "rotate(-2.5deg)" }}>
            <Tape color={FLYER.tapeYellow} width={150} top={-22} rotate={4} />
            {d.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={d.photo} width={380} height={475} style={{ objectFit: "cover" }} alt="" />
            ) : (
              <div style={{ display: "flex", width: 380, height: 475, alignItems: "center", justifyContent: "center", background: "#f3ebdb", color: FLYER.muted, fontSize: 30 }}>공개된 사진이 없어요</div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingTop: 20 }}>
            <div style={{ display: "flex", fontSize: d.name.length > 14 ? 60 : 80, fontFamily: SERIF, fontWeight: 800, lineHeight: 1.2, color: FLYER.ink }}>
              <Words text={d.name} />
            </div>
            <div style={{ display: "flex", marginTop: 22, fontSize: 36, color: FLYER.muted }}>{d.missingOn}</div>
            <div style={{ display: "flex", marginTop: 44, fontSize: 28, fontWeight: 700, color: FLYER.jade }}>마지막으로 본 곳</div>
            <div style={{ display: "flex", marginTop: 10, fontSize: 38, lineHeight: 1.45, color: FLYER.ink }}>
              <Words text={d.place} />
            </div>
          </div>
        </div>

        {d.appearance && (
          <div style={{ display: "flex", flexDirection: "column", flexShrink: 0, position: "relative", marginTop: 64, padding: "48px 48px 42px", background: FLYER.card, borderRadius: 6, boxShadow: "0 14px 28px rgba(80,56,20,0.16)", transform: "rotate(.8deg)" }}>
            <Tape color={FLYER.tapeSage} width={150} top={-22} rotate={-3} />
            <div style={{ display: "flex", fontSize: 30, fontWeight: 700, color: FLYER.jade }}>인상착의</div>
            <div style={{ display: "flex", marginTop: 16, fontSize: 38, lineHeight: 1.65, color: FLYER.text }}>
              <Words text={d.appearance} />
            </div>
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", flexShrink: 0, marginTop: 40, padding: "30px 44px", borderRadius: 999, background: FLYER.jade, color: "#fbf6ea" }}>
          <div style={{ display: "flex", fontSize: 28 }}>보셨다면 공식 창구로 알려 주세요</div>
          <div style={{ display: "flex", marginTop: 6, fontSize: 42, fontWeight: 700 }}>{d.tip}</div>
        </div>

        <div style={{ display: "flex", flex: 1 }} />
        <Ground baramong={d.baramong} qr={d.qr} say="한 번 더 봐 주세요. 기억이 길을 찾게 도와요" caption="정원에서 자세히 보기" />
        <div style={{ display: "flex", justifyContent: "center", marginTop: 14, fontSize: 22, color: "#5c6f57" }}>자료 출처: {d.source}</div>
      </div>
    </Sheet>
  );
}

export interface MissingShareData {
  logo: string | null;
  baramong: string | null;
  qr: string;
  /** 해외 공개 자료만 사진을 넣음. 국내 자료는 사진 자리에 바람개비를 든 바라몽 */
  photo: string | null;
  domestic: boolean;
  name: string;
  missingOn: string;
  place: string;
  tip: string;
  source: string;
}

/** 링크 미리보기 (1200×630): 메신저·SNS에 실종자 링크를 붙였을 때 보이는 카드 */
export function MissingShareCard({ d }: { d: MissingShareData }) {
  const W = 1200;
  return (
    <Sheet width={W} height={630} hills={false}>
      <svg width={W} height={170} viewBox={`0 0 ${W} 170`} style={{ position: "absolute", left: 0, bottom: 0 }}>
        <path d={`M0 70 C 240 30 480 50 720 76 S 1080 96 ${W} 60 V170 H0 Z`} fill={FLYER.hillBack} />
        <path d={`M0 120 C 300 96 600 104 860 124 S 1120 134 ${W} 112 V170 H0 Z`} fill={FLYER.hillFront} />
      </svg>
      <div style={{ display: "flex", flex: 1, position: "relative", padding: "38px 56px 34px", gap: 52 }}>
        {/* 왼쪽: 폴라로이드 (사진 또는 바라몽) */}
        <div style={{ display: "flex", flexDirection: "column", position: "relative", flexShrink: 0, marginTop: 14, padding: "14px 14px 54px", background: "#ffffff", boxShadow: "0 16px 30px rgba(60,44,24,0.22)", transform: "rotate(-2.5deg)" }}>
          <Tape color={FLYER.tapeYellow} width={120} top={-18} rotate={4} />
          {d.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={d.photo} width={300} height={380} style={{ objectFit: "cover" }} alt="" />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", position: "relative", width: 300, height: 380, overflow: "hidden", backgroundImage: "linear-gradient(180deg, #cfe1dc, #f4ead3)" }}>
              <svg width={300} height={150} viewBox="0 0 300 150" style={{ position: "absolute", left: 0, bottom: 0 }}>
                <path d="M0 60 C 70 30 150 40 210 62 S 280 70 300 52 V150 H0 Z" fill={FLYER.hillBack} />
                <path d="M0 104 C 90 84 170 92 240 106 S 290 110 300 100 V150 H0 Z" fill={FLYER.hillFront} />
              </svg>
              {d.baramong && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={d.baramong} width={230} height={230} style={{ position: "relative", marginBottom: 18 }} alt="" />
              )}
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "center", marginTop: 12, fontSize: 22, fontFamily: SERIF, fontWeight: 800, color: FLYER.ink }}>{d.domestic ? "실종 신고 182 · 긴급할 때 112" : d.name}</div>
        </div>

        {/* 오른쪽: 이름·날짜·장소·제보처 */}
        <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Logo logo={d.logo} width={180} />
            <div style={{ display: "flex", padding: "8px 20px", borderRadius: 999, background: FLYER.clay, color: "#fffaf0", fontSize: 22, fontWeight: 700 }}>이 분을 찾습니다</div>
          </div>
          <div style={{ display: "flex", marginTop: 26, fontSize: d.name.length > 16 ? 46 : 62, fontFamily: SERIF, fontWeight: 800, lineHeight: 1.15, color: FLYER.ink }}>
            <Words text={d.name} />
          </div>
          <div style={{ display: "flex", marginTop: 10, fontSize: 24, color: FLYER.muted }}>{d.missingOn}</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginTop: 18 }}>
            <div style={{ display: "flex", fontSize: 19, fontWeight: 700, color: FLYER.jade }}>마지막으로 본 곳</div>
            <div style={{ display: "flex", fontSize: 26, color: FLYER.ink }}>{d.place}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", position: "relative", marginTop: 26, padding: "20px 26px 18px", background: FLYER.memo, borderRadius: 6, boxShadow: "0 10px 20px rgba(80,56,20,0.14)", transform: "rotate(.8deg)" }}>
            <Tape color={FLYER.tapeSage} width={96} top={-14} rotate={-3} />
            <div style={{ display: "flex", fontSize: 19, color: FLYER.muted }}>보셨다면 공식 창구로 알려 주세요</div>
            <div style={{ display: "flex", marginTop: 4, fontSize: 27, fontWeight: 700, color: FLYER.ink }}>{d.tip}</div>
          </div>
          <div style={{ display: "flex", flex: 1 }} />
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ display: "flex", padding: 8, background: "#ffffff", boxShadow: "0 8px 16px rgba(60,44,24,0.18)", transform: "rotate(2deg)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d.qr} width={84} height={84} alt="" />
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 19, fontWeight: 700, color: FLYER.ink }}>실종자들의 정원에서 자세히 보기</div>
              <div style={{ display: "flex", marginTop: 2, fontSize: 15, color: "#5c6f57" }}>자료 출처: {d.source}</div>
            </div>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
