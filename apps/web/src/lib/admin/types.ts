import type { CaseCategory, CaseChange, CaseClosure, CaseStatus, Country, RelatedContent, TimelineEvent } from "@/lib/cases/types";

export type ReviewStatus = "DRAFT" | "NEEDS_REVIEW" | "VERIFIED" | "REJECTED";
export type ContentStatus = "PUBLISHED" | "HELD" | "BLOCKED" | "HIDDEN";
export type BriefingKind = "NOTICE" | "NEWS" | "CASE_UPDATE" | "OPINION";
export type BriefingStatus = "DRAFT" | "PUBLISHED";
export type InquiryKind = "QUESTION" | "CORRECTION" | "FEEDBACK" | "REMOVAL";
export type InquiryStatus = "OPEN" | "ANSWERED" | "CLOSED";
export type DatePrecision = "DAY" | "MONTH" | "YEAR" | "UNKNOWN";

export interface ActionState {
  ok?: string;
  error?: string;
}

export interface Overview {
  cases: { needsReview: number; drafts: number; unpublishedVerified: number; published: number; autoImported: number };
  moderation: { held: number; reported: number; blockedVoters: number };
  inquiries: { open: number; newFeedback: number };
  briefing: { drafts: number; newNews: number };
  /** 자동 작업 안내: 언제·무엇을 하는지, 마지막으로 한 때 */
  jobs: { key: string; name: string; schedule: string; description: string; lastAt: string | null; enabled: boolean }[];
}

export interface AdminCaseRow {
  id: string;
  slug: string;
  title: string;
  country: Country;
  category: CaseCategory;
  status: CaseStatus;
  closure: CaseClosure | null;
  occurredAt: string | null;
  occurredAtPrecision: DatePrecision;
  reviewStatus: ReviewStatus;
  isPublished: boolean;
  lastVerifiedAt: string | null;
  updatedAt: string;
  sourceCount: number;
}

export interface AdminCaseList {
  items: AdminCaseRow[];
  counts: { reviewStatus: ReviewStatus; isPublished: boolean; count: number }[];
}

export interface AdminCaseDetail {
  id: string;
  isFilePick?: boolean;
  slug: string;
  title: string;
  summary: string;
  overview: string | null;
  overviewLinkLabel: string | null;
  overviewLinkUrl: string | null;
  imageData: string | null;
  imageAlt: string | null;
  imageSourceUrl: string | null;
  imageCredit: string | null;
  victimCountNote: string | null;
  country: Country;
  category: CaseCategory;
  status: CaseStatus;
  location: string | null;
  occurredAt: string | null;
  occurredAtPrecision: DatePrecision;
  solvedAt: string | null;
  isPublished: boolean;
  reviewStatus: ReviewStatus;
  reviewNote: string | null;
  lastVerifiedAt: string | null;
  updatedAt: string;
  sources: {
    id: string;
    title: string;
    publisher: string;
    url: string;
    type: string;
    publishedAt: string | null;
    _count: { claims: number };
  }[];
  /** 관련 콘텐츠(다큐·방송·유튜브 등). 사실의 출처가 아니라 '더 보기' 링크 */
  relatedContents: RelatedContent[];
  /** 이 사건 뒤에 바뀐 것(법·기념일·제도) */
  changes: CaseChange[];
  /** 사건 타임라인 (날짜순) */
  timeline: TimelineEvent[];
  briefingPosts: { id: string; kind: BriefingKind; status: BriefingStatus; title: string; createdAt: string }[];
  _count: Record<
    "timeline" | "suspects" | "victims" | "unsolvedQuestions" | "suspiciousCircumstances" | "userQuestions",
    number
  >;
}

export interface ModerationLog {
  stage: string | null;
  verdict: string | null;
  category: string;
  reason: string | null;
  createdAt: string;
}

export interface ModerationItem {
  type: "answer" | "question";
  id: string;
  body: string;
  status: ContentStatus;
  voterId: string;
  voterBlocked: boolean;
  reportCount: number;
  at: string;
  context: string;
  caseSlug: string | null;
  moderations: ModerationLog[];
  reports: { reason: string | null; createdAt: string }[];
}

export interface VoterPost {
  id: string;
  body: string;
  status: ContentStatus;
  reportCount: number;
  at: string;
  context: string;
}

export interface VoterDetail {
  voterId: string;
  blocked: { reason: string | null; createdAt: string } | null;
  inquiries: number;
  summary: { total: number; byStatus: Record<ContentStatus, number>; reports: number };
  answers: VoterPost[];
  questions: VoterPost[];
}

export interface BriefingPost {
  id: string;
  kind: BriefingKind;
  status: BriefingStatus;
  title: string;
  body: string;
  isPinned: boolean;
  caseId: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  case: { slug: string; title: string } | null;
}

export interface Inquiry {
  id: string;
  kind: InquiryKind;
  status: InquiryStatus;
  voterId: string;
  caseSlug: string | null;
  body: string;
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
}

export interface Analytics {
  days: number;
  today: { views: number; visitors: number };
  totals: { views: number; visitorDays: number };
  daily: { day: string; views: number; visitors: number }[];
  topPaths: { path: string; label: string; views: number; visitors: number }[];
  topCases: { path: string; label: string; views: number; visitors: number }[];
  /** 사건별 방문자 중 30초 넘게 머문 사람·글 90%까지 내려간 사람 */
  engagement?: { path: string; label: string; visitors: number; dwell: number; scroll: number }[];
  referrers: { host: string; views: number }[];
  rooms: { room: string; views: number }[];
  /** 방문자(하루 단위)가 처음 들어온 곳 */
  sources: { search: number; sns: number; direct: number; other: number };
  /** 하루 단위 첫 방문에서 확인된 채널. 쇼츠는 전용 태그가 있는 경우만 별도 집계 */
  socialChannels?: { instagram: number; facebook?: number; threads?: number; x?: number; youtube: number; youtubeShorts: number };
  /** 처음 연 페이지 */
  landing: { path: string; label: string; visitors: number }[];
  /** 한국 시간 시각별 조회수 (0~23시) */
  hourly: { hour: number; views: number }[];
  singlePageVisitors: number;
  /** 들어온 곳별 방문자와 한 페이지만 보고 나간 방문자 */
  bounceBySource?: { host: string; visitors: number; single: number; homeOnly: number; unknown?: number; multiple?: number }[];
  countries?: { country: string | null; visitors: number; views: number }[];
  countryPages?: { country: string; path: string; label: string; visitors: number; views: number }[];
  languageSwitches?: { language: string; switches: number; visitors: number }[];
  /** 응원하기 링크를 누른 사람 수 (하루 단위, 페이지별) */
  supportClicks?: { total: number; pages: { path: string; label: string; clicks: number }[] };
  journeys?: { firstAt: string; lastAt: string; country: string | null; lang: string | null; device: string | null; os: string | null; source: string; views: number; pages: { label: string; en: boolean }[] }[];
  sourcePages?: { host: string; pages: { path: string; label: string; visitors: number; views: number }[] }[];
  /** 숫자를 보고 만든 할 일 제안 */
  tips: string[];
  participation: {
    answers: number;
    questions: number;
    votes: number;
    remembers: number;
    inquiries: number;
    feedback: number;
    blockedAnswers: number;
  };
  sentenceVotes?: { sentenceId: string; caseSlug: string; caseTitle: string; penalty: string | null; agree: number; disagree: number; lenient: number; harsh: number; unspecified: number; total: number }[];
  rememberedCases?: { caseSlug: string; caseTitle: string | null; total: number }[];
  /** 선택 기간에 공개 답변이 많이 모인 수사 노트 질문 */
  topAnsweredQuestions: {
    questionId: string;
    question: string;
    caseSlug: string;
    caseTitle: string;
    answers: number;
    empathy: number;
  }[];
}

export type NewsStatus = "NEW" | "PUBLISHED" | "DISMISSED";

export interface NewsItem {
  id: string;
  url: string;
  title: string;
  publisher: string;
  query: string;
  status: NewsStatus;
  region: "KR" | "US" | "GB" | "JP" | "CN" | "OTHER";
  lang: string;
  titleKo: string | null;
  /** Claude 자동 분류 결과 (분류 전이거나 키가 없으면 null) */
  autoVerdict: "PUBLISH" | "HOLD" | "DISMISS" | null;
  autoReason: string | null;
  publishedAt: string | null;
  reviewedAt: string | null;
  caseId: string | null;
  case: { slug: string; title: string } | null;
  /** 제목 낱말이 겹치는 사건 후보 (연결 안 된 기사만) */
  suggestions: { id: string; title: string; status: string; isPublished: boolean }[];
  createdAt: string;
}

export type InstagramAudienceItem = { label: string; percentage: number };
export type InstagramAudience = { countries: InstagramAudienceItem[]; ageGroups: InstagramAudienceItem[]; genders: InstagramAudienceItem[]; followStatus?: InstagramAudienceItem[] };

export interface InstagramPostRow {
  hasThumbnail: boolean;
  instagramMediaId?: string | null;
  id: string;
  postedOn: string;
  kind: "STORY" | "FEED" | "REEL";
  title: string;
  caseSlug: string | null;
  reach: number;
  likes: number;
  saves: number;
  shares: number;
  profileVisits: number;
  followsGained: number;
  note: string | null;
  views: number | null;
  viewers: number | null;
  avgWatchSec: number | null;
  durationSec: number | null;
  skipRate: number | null;
  srcReels: number | null;
  srcExplore: number | null;
  srcProfile: number | null;
  srcStory: number | null;
  srcSearch: number | null;
  srcFeed: number | null;
  srcFollow: number | null;
  audience: InstagramAudience | null;
  retention: { t: number; p: number }[] | null;
}

export interface InstagramPosts {
  items: InstagramPostRow[];
  featured: { slug: string; title: string }[];
}
