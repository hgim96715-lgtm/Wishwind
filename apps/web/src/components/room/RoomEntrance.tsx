"use client";

import { motion, MotionConfig } from "motion/react";

/**
 * 방에 처음 들어올 때 콘텐츠가 아래서 올라오며 나타남.
 * 사건 기록실·정원·바람 브리핑 공통으로 사용.
 */
export function RoomEntrance({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
