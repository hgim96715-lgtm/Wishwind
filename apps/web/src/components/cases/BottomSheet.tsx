"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { sheetPending } from "@/components/cases/sheet-pending";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function trapTab(e: KeyboardEvent, sheet: HTMLElement) {
  const items = [...sheet.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) =>
    el.checkVisibility(),
  );
  const first = items[0];
  const last = items.at(-1);
  if (!first || !last) {
    e.preventDefault();
    sheet.focus();
    return;
  }
  const active = document.activeElement;
  const outside = !sheet.contains(active);
  if (e.shiftKey && (outside || active === first || active === sheet)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (outside || active === last)) {
    e.preventDefault();
    first.focus();
  }
}

/**
 * 중앙 플랩 패널.
 * 표지(flap)가 perspective+rotateX로 뒤로 젖혀지면서 열리고,
 * 내부에 사건 파일 콘텐츠가 보임.
 */
export function BottomSheet({
  label,
  children,
  closeHref,
}: {
  label: string;
  closeHref?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const [takeover] = useState(() => sheetPending.active);
  const sheetRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const opener = document.activeElement;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab" && sheetRef.current) trapTab(e, sheetRef.current);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    sheetRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [close]);

  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    return () => setOpen(true);
  }, []);

  return (
    <AnimatePresence
      onExitComplete={() =>
        closeHref ? router.replace(closeHref, { scroll: false }) : router.back()
      }
    >
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto px-4 py-10 md:py-16"
          style={{ perspective: "1400px" }}
        >
          {/* 배경 딤 */}
          <motion.div
            aria-hidden
            onClick={close}
            initial={{ opacity: takeover ? 1 : 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 bg-[#0a0806]/72 backdrop-blur-[2px]"
          />

          {/* 패널 wrapper */}
          <motion.div
            style={{ width: "min(720px, 92vw)", transformOrigin: "top center", position: "relative", zIndex: 1 }}
            initial={{ opacity: takeover ? 1 : 0, y: takeover ? 0 : 26, scale: takeover ? 1 : 0.88 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 26, scale: 0.88 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* 플랩 — perspective rotateX 애니메이션 */}
            <motion.div
              style={{
                height: "40px",
                borderRadius: "10px 10px 0 0",
                background: "linear-gradient(160deg, #4a3b2d, #332821)",
                border: "1px solid #5a493a",
                borderBottom: "none",
                transformOrigin: "top center",
                boxShadow: "0 -8px 18px rgba(0,0,0,0.35)",
              }}
              initial={{ rotateX: takeover ? 8 : -125 }}
              animate={{ rotateX: 8 }}
              exit={{ rotateX: -125 }}
              transition={{ duration: 0.55, ease: [0.3, 1.5, 0.5, 1] }}
            />

            {/* 종이 본문 */}
            <div
              ref={sheetRef}
              role="dialog"
              aria-modal="true"
              aria-label={label}
              tabIndex={-1}
              style={{
                background: "#efe4d2",
                borderRadius: "0 0 10px 10px",
                boxShadow: "0 30px 60px rgba(0,0,0,0.45)",
                position: "relative",
                overflow: "hidden",
                outline: "none",
              }}
            >
              {/* 도장 장식 */}
              <span
                aria-hidden
                style={{
                  position: "absolute",
                  top: "10px",
                  left: "34px",
                  transform: "rotate(-8deg)",
                  border: "2px double #9c2c22",
                  borderRadius: "4px",
                  fontWeight: 800,
                  fontSize: "10px",
                  letterSpacing: "0.06em",
                  color: "#9c2c22",
                  opacity: 0.6,
                  fontFamily: "monospace",
                  padding: "2px 8px",
                  pointerEvents: "none",
                  userSelect: "none",
                }}
              >
                CONFIDENTIAL
              </span>

              {/* 닫기 버튼 */}
              <button
                type="button"
                onClick={close}
                aria-label="닫기"
                style={{
                  position: "absolute",
                  top: "14px",
                  right: "14px",
                  width: "34px",
                  height: "34px",
                  borderRadius: "50%",
                  border: "none",
                  background: "#2a2117",
                  color: "#efe4d2",
                  fontSize: "18px",
                  cursor: "pointer",
                  zIndex: 5,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  lineHeight: 1,
                }}
              >
                ×
              </button>

              {/* 콘텐츠 스크롤 영역 */}
              <div
                ref={scrollRef}
                tabIndex={0}
                style={{
                  overflowY: "auto",
                  maxHeight: "80dvh",
                  overscrollBehavior: "contain",
                  padding: "36px 36px 32px",
                  scrollbarWidth: "none",
                }}
              >
                {children}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
