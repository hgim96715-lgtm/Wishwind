import { createHash, createHmac } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { processSalt } from '../admin/auth/admin-auth.js';
import type { Env } from '../config/env.js';
import type { PageViewInput } from './dto/analytics.dto.js';
import { directKind, deviceFromUserAgent, primaryLang, stripEnPrefix, caseSlugOf, fillDays, growthTips, kstDay, kstPeriodStart, LOCAL_HOST, pathLabel, referrerHost, referrerLabel, appFromUserAgent, sourceOf, socialChannelOf, type TrafficSource, type SocialChannel } from './analytics.mapper.js';
import { AnalyticsRepository } from './analytics.repository.js';

const BOT = /bot|crawl|spider|slurp|headless|preview|lighthouse|monitor|curl|wget|python|axios|node-fetch|externalhit|inspectiontool|yeti|daumoa|scrapy|go-http|okhttp|java\/|httpclient|libwww|phantomjs|selenium|puppeteer|playwright/i;
/** 개발 중 내 컴퓨터(localhost)·사설망에서 본 것은 방문자 분석에 넣지 않음 */
const LOCAL_IP = /^(::1|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::ffff:127\.)/;
const SKIP = /^\/(admin|api|_next)(\/|$)/;

/**
 * 쿠키 없는 방문자 집계. IP·브라우저 정보를 그대로 저장하지 않고,
 * "날마다 바뀌는 비밀값 + IP + 브라우저"의 해시만 저장함 → 같은 날 안에서만 같은 사람으로 셈, 날이 바뀌면 추적 불가
 */
/** 같은 이름으로 보이는 들어온 곳(예: l.instagram.com과 utm 값)을 합침 */
function mergeByLabel(rows: { host: string | null; visitors: number; single: number; homeOnly: number; unknown: number; multiple: number }[]) {
  const map = new Map<string, { host: string; visitors: number; single: number; homeOnly: number; unknown: number; multiple: number }>();
  for (const r of rows) {
    const host = referrerLabel(r.host || null);
    const cur = map.get(host) ?? { host, visitors: 0, single: 0, homeOnly: 0, unknown: 0, multiple: 0 };
    cur.visitors += r.visitors;
    cur.single += r.single;
    cur.homeOnly += r.homeOnly;
    cur.unknown += r.unknown;
    cur.multiple += r.multiple;
    map.set(host, cur);
  }
  return [...map.values()].sort((a, b) => b.visitors - a.visitors);
}

function mergeReferrers<T extends { host: string; views: number }>(rows: T[]) {
  const map = new Map<string, T>();
  for (const r of rows) {
    const host = referrerLabel(r.host);
    const cur = map.get(host);
    map.set(host, cur ? { ...cur, views: cur.views + r.views } : { ...r, host });
  }
  return [...map.values()].sort((a, b) => b.views - a.views);
}

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly repo: AnalyticsRepository,
    private readonly config: ConfigService<Env, true>,
  ) {}

  private publicSocialCache: { day: string; result: ReturnType<AnalyticsService['loadPublicSocial']> } | null = null;

  publicSocial() {
    const now = Date.now();
    const day = kstDay(now);
    if (this.publicSocialCache?.day === day) return this.publicSocialCache.result;
    const result = this.loadPublicSocial(day, now);
    this.publicSocialCache = { day, result };
    void result.catch(() => { if (this.publicSocialCache?.result === result) this.publicSocialCache = null; });
    return result;
  }

  private async loadPublicSocial(day: string, now: number) {
    const since = kstPeriodStart(30, now);
    const visits = await this.repo.firstVisits(since);
    const counts = { instagram: 0, facebook: 0, youtube: 0 };
    for (const visit of visits) {
      const channel = socialChannelOf(visit.host);
      if (channel === 'instagram' || channel === 'facebook' || channel === 'youtube') counts[channel]++;
      if (channel === 'youtubeShorts') counts.youtube++;
    }
    return { counts, periodStart: kstDay(since.getTime()), periodEnd: day, updatedAt: new Date().toISOString() };
  }

  visitorHash(ip: string, ua: string, day: string) {
    const secret = this.config.get('ADMIN_SESSION_SECRET', { infer: true }) ?? processSalt;
    const daily = createHmac('sha256', secret).update(`visitor:${day}`).digest('hex');
    return createHash('sha256').update(`${daily}|${ip}|${ua}`).digest('hex');
  }

  async record(input: PageViewInput, ip: string, ua: string, siteHost?: string, country?: string) {
    const path = input.path.split(/[?#]/)[0] || '/';
    if (!ua || BOT.test(ua) || SKIP.test(path)) return { recorded: false };
    if ((siteHost && LOCAL_HOST.test(siteHost)) || LOCAL_IP.test(ip)) return { recorded: false };
    const referrer = referrerHost(input.referrer, siteHost);
    // localhost 페이지에서 눌러 들어온 것은 내가 개발 중에 확인한 것이므로 세지 않음
    if (referrer && LOCAL_HOST.test(referrer)) return { recorded: false };
    if (input.event === 'support_click') {
      await this.repo.createEngagement(path, 'SUPPORT_CLICK', this.visitorHash(ip, ua, kstDay()));
      return { recorded: true };
    }
    if (input.event === 'dwell30' || input.event === 'scroll90') {
      if (!stripEnPrefix(path).startsWith('/cases/')) return { recorded: false };
      await this.repo.createEngagement(path, input.event === 'dwell30' ? 'DWELL_30' : 'SCROLL_90', this.visitorHash(ip, ua, kstDay()));
      return { recorded: true };
    }
    if (input.event === 'language_switch') {
      if (!input.language) return { recorded: false };
      await this.repo.createLanguageSwitch({ visitorHash: this.visitorHash(ip, ua, kstDay()), language: input.language });
      return { recorded: true };
    }
    const { device, os } = deviceFromUserAgent(ua);
    await this.repo.createPageView({
      lang: primaryLang(input.lang),
      device,
      os,
      country: country && /^[A-Z]{2}$/.test(country) ? country : null,
      path,
      visitorHash: this.visitorHash(ip, ua, kstDay()),
      // 링크에 출처 표시(utm_source)가 있으면 그것을 우선함. 앱 안 브라우저는 이전 사이트를 안 알려 주는 경우가 많음
      referrerHost: input.source ? `utm:${input.source.toLowerCase()}` : (referrer ?? appFromUserAgent(ua) ?? (input.referrer ? null : directKind(input.fetchSite, input.navType))),
    });
    return { recorded: true };
  }

  async stats(days: number) {
    const since = kstPeriodStart(days);
    const todayStart = new Date(`${kstDay()}T00:00:00+09:00`);
    const [daily, topPaths, topCases, referrers, rooms, today, participation, topAnsweredQuestions, firstVisits, singlePageVisitors, hourlyRows, bounceRows, sentenceVotes, rememberedCases, sourcePageRows, countryRows, countryPageRows, languageSwitches, supportClickRows] = await Promise.all([
      this.repo.daily(since),
      this.repo.topPaths(since),
      this.repo.topCases(since),
      this.repo.referrers(since),
      this.repo.rooms(since),
      this.repo.since(todayStart),
      this.repo.participation(since),
      this.repo.topAnsweredQuestions(since),
      this.repo.firstVisits(since),
      this.repo.singlePageVisitors(since),
      this.repo.hourly(since),
      this.repo.sourceBounce(since),
      this.repo.sentenceVoteBreakdown(since),
      this.repo.rememberBreakdown(since),
      this.repo.sourcePages(since),
      this.repo.countries(since),
      this.repo.countryPages(since),
      this.repo.languageSwitches(since),
      this.repo.supportClicks(since),
    ]);
    const journeys = await this.journeys(since);
    const engagement = await this.engagement(since);
    // 들어온 곳(검색·SNS·직접·다른 사이트)과 처음 연 페이지
    const sources: Record<TrafficSource, number> = { search: 0, sns: 0, direct: 0, other: 0 };
    const socialChannels: Record<SocialChannel, number> = { instagram: 0, facebook: 0, threads: 0, x: 0, youtube: 0, youtubeShorts: 0 };
    const landingCount = new Map<string, number>();
    for (const v of firstVisits) {
      sources[sourceOf(v.host)]++;
      const channel = socialChannelOf(v.host);
      if (channel) socialChannels[channel]++;
      landingCount.set(v.path, (landingCount.get(v.path) ?? 0) + 1);
    }
    const landing = await this.labelPaths(
      [...landingCount].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([path, visitors]) => ({ path, visitors })),
    );
    const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, views: hourlyRows.find((r) => r.hour === hour)?.views ?? 0 }));
    const peak = hourly.reduce((best, h) => (h.views > best.views ? h : best), hourly[0]);
    const labeledCases = await this.labelPaths(topCases);
    const labeledSourcePages = await this.labelPaths(sourcePageRows);
    const bySource = new Map<string, Map<string, { path: string; label: string; visitors: number; views: number }>>();
    for (const row of labeledSourcePages) {
      const host = referrerLabel(row.host || null);
      const pages = bySource.get(host) ?? new Map();
      const previous = pages.get(row.path);
      pages.set(row.path, previous ? { ...previous, visitors: previous.visitors + row.visitors, views: previous.views + row.views } : { path: row.path, label: row.label, visitors: row.visitors, views: row.views });
      bySource.set(host, pages);
    }
    const sourcePages = [...bySource].map(([host, pages]) => ({ host, pages: [...pages.values()].sort((a, b) => b.visitors - a.visitors || b.views - a.views) }));
    const visitorDays = daily.reduce((n, d) => n + d.visitors, 0);
    return {
      days,
      topPaths: await this.labelPaths(topPaths),
      topCases: labeledCases,
      sources,
      socialChannels,
      landing,
      hourly,
      singlePageVisitors,
      bounceBySource: mergeByLabel(bounceRows),
      sourcePages,
      countries: countryRows,
      countryPages: await this.labelPaths(countryPageRows),
      languageSwitches,
      supportClicks: await this.supportClicks(supportClickRows),
      journeys,
      engagement,
      tips: growthTips({
        days,
        visitorDays,
        sources,
        singlePageVisitors,
        topCase: labeledCases[0]?.label.replace(/^사건 기록실 · /, ''),
        topLanding: landing[0]?.label,
        peakHour: peak.views > 0 ? peak.hour : undefined,
      }),
      today,
      totals: {
        views: daily.reduce((n, d) => n + d.views, 0),
        // 방문자 해시가 날마다 바뀌므로 기간 합계는 "일별 방문자의 합"임
        visitorDays,
      },
      daily: fillDays(daily, days),
      referrers: mergeReferrers(referrers),
      rooms,
      participation,
      topAnsweredQuestions,
      sentenceVotes,
      rememberedCases,
    };
  }

  /** 영어 페이지는 한국어 사건과 합쳐서 같은 사건으로 셈 */
  private async engagement(since: Date) {
    const rows = await this.repo.engagement(since);
    const merged = new Map<string, { path: string; visitors: number; dwell: number; scroll: number }>();
    for (const r of rows) {
      const path = stripEnPrefix(r.path);
      const cur = merged.get(path) ?? { path, visitors: 0, dwell: 0, scroll: 0 };
      cur.visitors += r.visitors;
      cur.dwell += r.dwell;
      cur.scroll += r.scroll;
      merged.set(path, cur);
    }
    const labeled = await this.labelPaths([...merged.values()].sort((a, b) => b.visitors - a.visitors).slice(0, 15));
    return labeled.map((r) => ({ path: r.path, label: r.label.replace(/^사건 기록실 · /, ''), visitors: r.visitors, dwell: r.dwell, scroll: r.scroll }));
  }

  private async journeys(since: Date) {
    const rows = await this.repo.journeys(since);
    const paths = [...new Set(rows.flatMap((r) => r.paths.map(stripEnPrefix)))];
    const labels = new Map((await this.labelPaths(paths.map((path) => ({ path })))).map((r) => [r.path, r.label]));
    return rows.map((r) => ({
      firstAt: r.firstAt,
      lastAt: r.lastAt,
      country: r.country,
      lang: r.lang,
      device: r.device,
      os: r.os,
      source: referrerLabel(r.host),
      views: r.views,
      pages: r.paths.map((path) => ({ label: labels.get(stripEnPrefix(path))?.replace(/ \(영어\)$/, '') ?? path, en: path === '/en' || path.startsWith('/en/') })),
    }));
  }

  /** 응원 링크 누름: 영어 페이지는 한국어 페이지와 합쳐서 셈 */
  private async supportClicks(rows: { path: string; clicks: number }[]) {
    const merged = new Map<string, number>();
    for (const r of rows) {
      const path = stripEnPrefix(r.path);
      merged.set(path, (merged.get(path) ?? 0) + r.clicks);
    }
    const pages = await this.labelPaths([...merged].map(([path, clicks]) => ({ path, clicks })));
    return { total: pages.reduce((n, r) => n + r.clicks, 0), pages: pages.sort((a, b) => b.clicks - a.clicks) };
  }

  private async labelPaths<T extends { path: string }>(rows: T[]) {
    const slugs = rows.flatMap((r) => caseSlugOf(stripEnPrefix(r.path)) ?? []);
    const titles = new Map((await this.repo.caseTitles(slugs)).map((c) => [c.slug, c.title]));
    return rows.map((r) => {
      const bare = stripEnPrefix(r.path);
      const label = pathLabel(bare, titles);
      return { ...r, label: bare === r.path ? label : `${label} (영어)` };
    });
  }
}
