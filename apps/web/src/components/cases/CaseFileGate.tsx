"use client";

import { useSearchParams } from "next/navigation";

/**
 * 사건 기록실 위 서류철(?file=슬러그)은 주소에 그 파일이 있을 때만 보임.
 * 닫기는 주소에서 file만 바로 지우므로(서버를 기다리지 않음), 주소가 바뀌는 즉시 서류철도 사라짐.
 * 뒤로 가기로 file 주소에 돌아오면 다시 열림
 */
export function CaseFileGate({ slug, children }: { slug: string; children: React.ReactNode }) {
  const file = useSearchParams().get("file");
  return file === slug ? children : null;
}
