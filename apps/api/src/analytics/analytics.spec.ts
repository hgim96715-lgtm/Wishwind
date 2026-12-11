import { appFromUserAgent, fillDays, growthTips, kstPeriodStart, pathLabel, referrerLabel, sourceOf, socialChannelOf } from './analytics.mapper.js';

describe('fillDays', () => {
  it('빈 날을 0으로 채우고 날짜 순서를 유지함', () => {
    const now = Date.parse('2026-11-19T03:00:00Z'); // KST 12:00
    const rows = fillDays([{ day: '2026-11-18', views: 4, visitors: 2 }], 3, now);
    expect(rows.map((r) => r.day)).toEqual(['2026-11-17', '2026-11-18', '2026-11-19']);
    expect(rows[1]).toEqual({ day: '2026-11-18', views: 4, visitors: 2 });
    expect(rows[2].views).toBe(0);
  });
});

describe('pathLabel', () => {
  const titles = new Map([['hwaseong', '화성 연쇄살인 사건']]);
  it('주소를 방 이름·사건 제목으로 바꿈', () => {
    expect(pathLabel('/briefing', titles)).toBe('바람 브리핑');
    expect(pathLabel('/', titles)).toBe('홈');
    expect(pathLabel('/cases/hwaseong', titles)).toBe('사건 기록실 · 화성 연쇄살인 사건');
    expect(pathLabel('/cases/unknown', titles)).toBe('사건 기록실 · 사건 파일');
  });
});

describe('들어온 곳 분류와 할 일 제안', () => {
  it('검색·SNS·직접·다른 사이트로 나눔', () => {
    expect(sourceOf(null)).toBe('direct');
    expect(sourceOf('google.com')).toBe('search');
    expect(sourceOf('search.naver.com')).toBe('search');
    expect(sourceOf('l.instagram.com')).toBe('sns');
    expect(sourceOf('t.co')).toBe('sns');
    expect(sourceOf('example.org')).toBe('other');
  });

  it('검색 유입이 적고 SNS가 없으면 그에 맞는 제안을 함', () => {
    const tips = growthTips({ days: 7, visitorDays: 6, sources: { search: 0, sns: 0, direct: 6, other: 0 }, singlePageVisitors: 5, peakHour: 21 });
    expect(tips.some((t) => t.includes('검색으로 들어온 방문이 0%'))).toBe(true);
    expect(tips.some((t) => t.includes('SNS에서 들어온 방문이 아직 없습니다'))).toBe(true);
    expect(tips.some((t) => t.includes('한 종류의 페이지만 열었습니다'))).toBe(true);
    expect(tips.some((t) => t.includes('오후 9시대'))).toBe(true);
  });
});

describe('앱 안 브라우저와 링크 표시', () => {
  it('접속 정보에서 앱 이름을 찾고, 모르면 null', () => {
    expect(appFromUserAgent('Mozilla/5.0 (iPhone) Instagram 350.0.0')).toBe('app:instagram');
    expect(appFromUserAgent('Mozilla/5.0 (Android) KAKAOTALK 10.4')).toBe('app:kakaotalk');
    expect(appFromUserAgent('Mozilla/5.0 (iPhone) Safari/604.1')).toBeNull();
  });

  it('들어온 곳 분류와 화면 이름', () => {
    expect(sourceOf('app:instagram')).toBe('sns');
    expect(sourceOf('app:naver')).toBe('search');
    expect(sourceOf('utm:instagram')).toBe('sns');
    expect(sourceOf('utm:share')).toBe('sns');
    expect(referrerLabel('utm:share')).toBe('공유한 링크 (문자·메신저·복사)');
    expect(referrerLabel('app:instagram')).toBe('인스타그램 앱 안 브라우저');
    expect(referrerLabel('utm:instagram')).toBe('인스타그램 (프로필 링크)');
    expect(referrerLabel(null)).toBe('직접·출처 없음');
  });

  it('이름이 정해진 페이지는 주소 대신 이름으로 보임', () => {
    expect(pathLabel('/changes', new Map())).toBe('사건이 바꾼 것들');
  });
});


describe('유튜브·쇼츠 유입 구분', () => {
  it('쇼츠로 태그된 링크와 일반 유튜브 유입을 구분한다', () => {
    expect(socialChannelOf('utm:youtube_shorts')).toBe('youtubeShorts');
    expect(socialChannelOf('utm:youtube-shorts')).toBe('youtubeShorts');
    expect(socialChannelOf('utm:yt_shorts')).toBe('youtubeShorts');
    expect(socialChannelOf('utm:youtube')).toBe('youtube');
    expect(socialChannelOf('m.youtube.com')).toBe('youtube');
    expect(socialChannelOf('youtu.be')).toBe('youtube');
    expect(socialChannelOf(null)).toBeNull();
    expect(socialChannelOf('example.com')).toBeNull();
  });
  it('페이스북 태그, 앱과 참조 도메인을 한 채널로 분류한다', () => {
    for (const value of ['utm:fb', 'utm:facebook', 'app:facebook', 'l.facebook.com', 'm.facebook.com', 'fb.com', 'fb.me']) {
      expect(socialChannelOf(value)).toBe('facebook');
      expect(sourceOf(value)).toBe('sns');
    }
    expect(referrerLabel('utm:fb')).toBe('페이스북 (링크)');
    expect(socialChannelOf('notfacebook.com')).toBeNull();
  });
  it('스레드 태그와 참조 도메인을 스레드 유입으로 분류한다', () => {
    for (const value of ['utm:threads', 'threads.net', 'www.threads.net', 'threads.com']) {
      expect(socialChannelOf(value)).toBe('threads');
      expect(sourceOf(value)).toBe('sns');
    }
    expect(referrerLabel('threads.net')).toBe('스레드 (링크)');
    expect(socialChannelOf('notthreads.net')).toBeNull();
  });
  it('X 태그와 참조 도메인을 X 유입으로 분류한다', () => {
    for (const value of ['utm:x', 'utm:twitter', 't.co', 'x.com', 'www.twitter.com']) {
      expect(socialChannelOf(value)).toBe('x');
      expect(sourceOf(value)).toBe('sns');
    }
    expect(referrerLabel('utm:x')).toBe('X (링크)');
    expect(socialChannelOf('notx.com')).toBeNull();
  });
  it('인스타와 유튜브 경로가 SNS로 분류된다', () => {
    for (const value of ['utm:ig', 'app:instagram', 'l.instagram.com', 'utm:youtube_shorts', 'utm:youtube', 'youtu.be']) {
      expect(sourceOf(value)).toBe('sns');
    }
    expect(referrerLabel('utm:youtube_shorts')).toBe('유튜브 쇼츠 (태그된 링크)');
    expect(referrerLabel('youtu.be')).toBe('유튜브');
  });
});


describe('방문 통계 기간', () => {
  it('오늘을 포함한 한국 시간 날짜의 시작부터 집계한다', () => {
    const now = Date.parse('2026-11-29T14:59:00Z');
    expect(kstPeriodStart(7, now).toISOString()).toBe('2026-11-22T15:00:00.000Z');
    expect(kstPeriodStart(30, now).toISOString()).toBe('2026-10-30T15:00:00.000Z');
    expect(kstPeriodStart(7, Date.parse('2026-11-29T15:00:00Z')).toISOString()).toBe('2026-11-23T15:00:00.000Z');
  });
});
