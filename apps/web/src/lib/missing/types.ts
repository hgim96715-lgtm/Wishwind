export type MissingSource = "FBI" | "SAFE182";
export type Gender = "MALE" | "FEMALE" | "UNKNOWN";

/** 길가 등불 하나 = 실종자 한 명 (목록 API) */
export interface MissingSummary {
  appearance?: string | null;
  lightCount?: number;
  id: string;
  source: MissingSource;
  name: string;
  gender: Gender;
  missingDate: string | null;
  lastSeenPlace: string | null;
  region: string;
  thumbUrl: string | null;
  briefingExcluded?: boolean;
  /** 실종 당시 나이. FBI 자료는 대부분 비어 있음 */
  ageAtMissing: number | null;
}

/** 등불을 눌렀을 때 펼쳐지는 카드 (상세 API) */
export interface MissingDetail extends MissingSummary {
  ageNow: number | null;
  appearance: string | null;
  description: string | null;
  photoUrl: string | null;
  sourceUrl: string;
  sourceLabel: string;
  lastSyncedAt: string;
  tip: { label: string; url: string };
}

export interface MissingListResponse {
  items: MissingSummary[];
  nextCursor: string | null;
}
