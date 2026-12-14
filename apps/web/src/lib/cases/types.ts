/**
 * NestJS API(/api/cases) 응답 타입.
 * 원본은 apps/api/prisma/schema.prisma. 공유 패키지가 생기면 그쪽으로 옮길 것.
 * Date 컬럼은 JSON으로 오면서 ISO 문자열이 됨.
 */
export type Country = "KR" | "US" | "JP" | "CN" | "GB" | "OTHER";
export type CaseCategory =
  | "MURDER"
  | "MISSING"
  | "KIDNAPPING"
  | "SEXUAL_CRIME"
  | "ROBBERY"
  | "ARSON"
  | "TERROR"
  | "FRAUD"
  | "OTHER";
export type CaseStatus = "UNSOLVED" | "IN_PROGRESS" | "ON_TRIAL" | "SEARCHING" | "SOLVED";
/** 끝난 사건(SOLVED)의 구분. 판결 확정(VERDICT) / 수사 종결(CLOSED). API가 판결 자료로 계산함 */
export type CaseClosure = "VERDICT" | "CLOSED";
/** 화면에 찍는 상태 도장 */
export type CaseStampKey = "UNSOLVED" | "IN_PROGRESS" | "ON_TRIAL" | "SEARCHING" | CaseClosure;
export type DatePrecision = "DAY" | "MONTH" | "YEAR" | "UNKNOWN";
export type SuspectStatus =
  | "SUSPECTED"
  | "ARRESTED"
  | "INDICTED"
  | "CONVICTED"
  | "ACQUITTED"
  | "CLEARED"
  | "DECEASED"
  | "AT_LARGE";
export type VictimStatus =
  | "DECEASED"
  | "INJURED"
  | "MISSING"
  | "FOUND_ALIVE"
  | "UNKNOWN";
export type Gender = "MALE" | "FEMALE" | "UNKNOWN";
export type CourtLevel = "FIRST" | "APPEAL" | "SUPREME" | "OTHER";
export type SentenceType =
  | "DEATH"
  | "LIFE"
  | "IMPRISONMENT"
  | "PROBATION"
  | "FINE"
  | "ACQUITTAL"
  | "OTHER";

export interface CaseListItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  country: Country;
  category: CaseCategory;
  status: CaseStatus;
  closure: CaseClosure | null;
  location: string | null;
  occurredAt: string | null;
  occurredAtPrecision: DatePrecision;
  updatedAt?: string;
  thumbnailUrl?: string | null;
  /** 개발 환경 미리보기에서만 true가 될 수 있음 */
  reviewPending?: boolean;
  unpublished?: boolean;
}

/** 영상(인스타 릴스)으로 다룬 사건. 릴스와 이어져 있으면 재생 주소·인스타 링크가 붙음 (없으면 null) */
export interface ReelCaseItem extends CaseListItem {
  reelVideoUrl?: string | null;
  reelPosterUrl?: string | null;
  reelPermalink?: string | null;
}

/** 다큐·방송·영화로 다뤄진 사건 (사건 기록실 '영상으로 본 사건') */
export interface MediaCaseItem extends CaseListItem {
  media: { kind: RelatedKind; platform: string; title: string }[];
}

export interface CaseListResponse {
  items: CaseListItem[];
  nextCursor: string | null;
}

export interface TimelineEvent {
  id: string;
  occurredAt: string | null;
  occurredAtPrecision: DatePrecision;
  title: string;
  description: string | null;
}

export interface Sentence {
  id: string;
  courtLevel: CourtLevel;
  courtName: string | null;
  type: SentenceType;
  verdict: string | null;
  penalty: string | null;
  isFinal: boolean;
  decidedAt: string | null;
}

export type SentenceVoteChoice = "AGREE" | "DISAGREE";
export type SentenceVoteDirection = "TOO_LENIENT" | "TOO_HARSH";

/** 집계는 투표한 사람에게만 내려옴 (results: null이면 아직 투표 전) */
export interface SentenceVoteState {
  choice: SentenceVoteChoice | null;
  direction: SentenceVoteDirection | null;
  results: {
    agree: number;
    disagree: number;
    total: number;
    tooLenient: number;
    tooHarsh: number;
  } | null;
}

export interface Suspect {
  id: string;
  name: string | null;
  alias: string | null;
  description: string | null;
  charges: string | null;
  status: SuspectStatus;
  identityDisclosedAt: string | null;
  identityDisclosureAgency: string | null;
  identityDisclosureSource: string | null;
  photoUrl: string | null;
  photoSourceAgency: string | null;
  photoSourceUrl: string | null;
  sentences: Sentence[];
}

export interface Victim {
  id: string;
  name: string | null;
  alias: string | null;
  age: number | null;
  gender: Gender;
  description: string | null;
  status: VictimStatus;
}

export interface UnsolvedQuestion {
  id: string;
  question: string;
  description: string | null;
  isResolved: boolean;
  answer: string | null;
}

export interface SuspiciousCircumstance {
  id: string;
  title: string;
  description: string | null;
}

export interface CaseDetail extends CaseListItem {
  /** 영어 화면에서 저장된 번역을 덧씌웠는지 (API가 ?locale=en일 때만 줌) */
  translated?: boolean;
  overview: string | null;
  overviewLinkLabel: string | null;
  overviewLinkUrl: string | null;
  imageData: string | null;
  imageAlt: string | null;
  imageSourceUrl: string | null;
  imageCredit: string | null;
  victimCountNote: string | null;
  solvedAt: string | null;
  timeline: TimelineEvent[];
  audioVersion?: string | null;
  suspects: Suspect[];
  victims: Victim[];
  unsolvedQuestions: UnsolvedQuestion[];
  suspiciousCircumstances: SuspiciousCircumstance[];
  /** 관리실에서 이 사건에 연결해 공개한 최근 기사 */
  newsItems?: CaseNewsItem[];
  /** 다큐·방송·영화·유튜브 등 더 볼거리 */
  relatedContents?: RelatedContent[];
  /** 이 사건 뒤에 바뀐 것(법·기념일·제도) */
  changes?: CaseChange[];
  /** 사건 정리에 쓴 기사·판결·공공기관 자료 (나무위키 제외) */
  sources?: CaseSourceLink[];
  updatedAt?: string;
}

export type RelatedKind =
  | "INSTAGRAM_REEL"
  | "DOCUMENTARY"
  | "TV_PROGRAM"
  | "YOUTUBE"
  | "PODCAST"
  | "MOVIE"
  | "SERIES"
  | "BOOK";

export interface RelatedContent {
  id: string;
  kind: RelatedKind;
  title: string;
  platform: string;
  creator: string | null;
  url: string;
  releaseYear: number | null;
  language: string;
  note: string | null;
  isDramatized: boolean;
}

export type SourceType = "COURT" | "GOVERNMENT" | "NEWS_AGENCY" | "NEWS" | "BROADCAST" | "OTHER";

export interface CaseSourceLink {
  id: string;
  url: string;
  title: string;
  publisher: string;
  type: SourceType;
  publishedAt: string | null;
}

export interface CaseNewsItem {
  id: string;
  url: string;
  title: string;
  titleKo: string | null;
  publisher: string;
  publishedAt: string | null;
}

export type UserContentStatus = "PUBLISHED" | "HELD" | "BLOCKED" | "HIDDEN";

export interface CaseNoteAnswer {
  id: string;
  body: string;
  createdAt: string;
  /** 무작위 별명 ("바람 37") */
  nickname: string;
  empathyCount: number;
  empathizedByMe: boolean;
  isMine: boolean;
}

export interface CaseNotesState {
  canAsk: boolean;
  questions: {
    questionId: string;
    answerCount: number;
    /** empathyCount: 내 노트가 받은 공감 수 (나에게만 보임) */
    mine: { body: string; status: UserContentStatus; empathyCount: number } | null;
    /** 내 노트를 남겨 다른 사람 노트가 모두 열렸는지 */
    unlocked: boolean;
    /** 열리기 전에는 미리 보기 몇 개만 */
    answers: CaseNoteAnswer[];
  }[];
  myQuestion: { id: string; body: string; status: UserContentStatus } | null;
  userQuestions: {
    id: string;
    body: string;
    curiousCount: number;
    curiousByMe: boolean;
    isMine: boolean;
  }[];
}

export interface CaseNoteSaveResult {
  result: { status: UserContentStatus; message: string };
  notes: CaseNotesState;
}

export type ChangeKind = "LAW" | "DAY" | "SYSTEM";

/** 사건을 계기로 생긴 법·기념일·제도 하나 */
export interface CaseChange {
  id: string;
  kind: ChangeKind;
  name: string;
  year: number | null;
  /** 기념일이면 매년 돌아오는 날 (MM-DD) */
  observedOn: string | null;
  country: Country | null;
  description: string;
  sourceUrl: string;
  sourceTitle: string;
}

/** 모아 보기용: 어느 사건에서 비롯됐는지 함께 */
export interface CaseChangeWithCase extends CaseChange {
  /** occurredAt: 사건이 일어난 날 (연도가 없는 기념일을 사건 연도로 묶는 데 씀. 오래된 API 응답에는 없을 수 있음) */
  case: { slug: string; title: string; country: Country; occurredAt?: string | null };
}
