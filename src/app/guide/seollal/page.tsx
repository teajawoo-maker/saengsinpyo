import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/pageMeta';
import Link from 'next/link';
import AdSlot from '@/components/AdSlot';
import GuideJsonLd from '@/components/GuideJsonLd';
import { AD_SLOTS } from '@/lib/adsense';
import { getGanji } from '@/lib/ganji';
import { getSolarForYears } from '@/lib/lunarConverter';

/**
 * 하루에 한 번 페이지를 다시 만든다.
 * 설날이 지나면 이듬해 설날로 넘어가야 한다.
 */
export const revalidate = 86400;

const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

interface Seollal {
  year: number;
  /** 전날·당일·다음날 */
  holiday: Date[];
  /** 대체공휴일. 없으면 null */
  substitute: Date | null;
}

/**
 * 그해 설날과 연휴.
 *
 * 설·추석 연휴는 일요일과 겹칠 때만 대체공휴일이 붙는다. 토요일은 해당하지
 * 않는다. 연휴 사흘이 이어져 있으니 바로 다음 날이 대체공휴일이 된다.
 */
function getSeollal(year: number): Seollal | null {
  const [day] = getSolarForYears(
    { month: 1, day: 1, leapStatus: 'regular', shortMonthFallback: 'last', leapFallback: 'regular' },
    [year]
  );
  if (!day) return null;
  const at = (offset: number) => new Date(day.year, day.month - 1, day.day + offset);
  const holiday = [at(-1), at(0), at(1)];
  return {
    year,
    holiday,
    substitute: holiday.some(d => d.getDay() === 0) ? at(2) : null,
  };
}

/** 연휴가 끝나지 않은 가장 가까운 설날의 연도 */
function upcomingYear(): number {
  const now = new Date();
  const thisYear = getSeollal(now.getFullYear());
  const passed = thisYear !== null && now.getTime() > thisYear.holiday[2].getTime() + 86400000;
  return passed ? now.getFullYear() + 1 : now.getFullYear();
}

const md = (d: Date) => `${d.getMonth() + 1}월 ${d.getDate()}일`;
const short = (d: Date) => `${md(d)}(${DAYS[d.getDay()]})`;

export function generateMetadata(): Metadata {
  const year = upcomingYear();
  const seollal = getSeollal(year);
  const when = seollal ? short(seollal.holiday[1]) : '';
  const until = seollal ? short(seollal.substitute ?? seollal.holiday[2]) : '';
  const { zodiacLabel } = getGanji(year);
  return pageMetadata({
    title: `${year}년 설날 언제? 연휴·대체공휴일·띠 | 우리집 생신표`,
    description: `${year}년 설날은 ${when}, 연휴는 ${until}까지입니다. 대체공휴일 여부, 설날에 바뀌는 띠(${zodiacLabel}), 떡국 나이와 차례 시간까지 정리했어요.`,
    keywords: [`${year} 설날`, '설날 언제', '설 연휴', '설날 대체공휴일', '구정', '설날 띠', '까치설날', '차례 시간'],
    path: '/guide/seollal',
    image: 'guide-seollal.png',
    imageAlt: '설날, 언제이고 무엇이 바뀌나요?',
  });
}

export default function SeollalPage() {
  const year = upcomingYear();
  const seollal = getSeollal(year);
  const upcoming = [0, 1, 2, 3, 4]
    .map(i => getSeollal(year + i))
    .filter((s): s is Seollal => s !== null);
  const ganji = getGanji(year);
  const prevGanji = getGanji(year - 1);

  return (
    <>
      <GuideJsonLd slug="seollal" />
      <main className="pb-24" style={{ background: 'var(--bg)', minHeight: '100dvh' }}>
        <article className="max-w-md mx-auto px-4 py-10">
          <Link href="/guide" className="inline-flex items-center gap-1 text-sm mb-8" style={{ color: 'var(--text-muted)' }}>
            ← 가이드 목록
          </Link>

          <header className="mb-8">
            <p className="text-sm mb-2" style={{ color: 'var(--accent)' }}>음력 생일 가이드</p>
            <h1 className="text-2xl font-black mb-3" style={{ color: 'var(--text-primary)' }}>
              {year}년 설날은 언제인가요?
            </h1>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              설날은 음력 1월 1일이라 양력 날짜가 해마다 달라집니다.
              연휴와 대체공휴일, 설날에 바뀌는 띠까지 정리했어요.
            </p>
          </header>

          {seollal && (
            <div className="rounded-2xl p-5 mb-6 text-center" style={{ background: 'var(--accent-light)', border: '1px solid var(--border-light)' }}>
              <p className="text-sm mb-1" style={{ color: 'var(--text-secondary)' }}>{year}년 설날</p>
              <p className="text-2xl font-black mb-2" style={{ color: 'var(--accent-strong)' }}>
                {md(seollal.holiday[1])} {DAYS[seollal.holiday[1].getDay()]}요일
              </p>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                연휴 {seollal.holiday.map(short).join(' · ')}
              </p>
              {seollal.substitute && (
                <p className="text-sm mt-1 font-bold" style={{ color: 'var(--text-primary)' }}>
                  대체공휴일 {short(seollal.substitute)}
                </p>
              )}
            </div>
          )}

          <div className="space-y-6">
            <Section title="대체공휴일은 언제 생기나요?">
              <p>
                설 연휴는 설날과 그 앞뒤 하루씩 사흘입니다. 이 가운데 하루라도
                <strong> 일요일</strong>과 겹치면 연휴 다음 날이 대체공휴일이 됩니다.
              </p>
              <p className="mt-2">
                <strong>토요일과 겹치는 것은 해당하지 않습니다.</strong> 어린이날이나 광복절은 토요일도
                쳐 주지만, 설날과 추석은 일요일만 봅니다.
              </p>
            </Section>

            <Section title="앞으로 5년 설날 날짜">
              <div className="overflow-x-auto -mx-1" tabIndex={0} role="region" aria-label="연도별 설날 날짜 표">
                <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1.5px solid var(--border)' }}>
                      {['연도', '설날', '대체공휴일', '띠'].map(h => (
                        <th key={h} className="text-left py-2 px-1 font-semibold whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {upcoming.map(s => (
                      <tr key={s.year} style={{ borderBottom: '1px solid var(--border-light)' }}>
                        <td className="py-2 px-1 whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{s.year}년</td>
                        <td className="py-2 px-1 whitespace-nowrap font-semibold" style={{ color: 'var(--accent)' }}>{short(s.holiday[1])}</td>
                        <td className="py-2 px-1 whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{s.substitute ? short(s.substitute) : '없음'}</td>
                        <td className="py-2 px-1 whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{getGanji(s.year).zodiacLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                ※ 한국천문연구원(KASI) 음양력 데이터와 현재 공휴일 규정으로 계산했습니다.
                임시공휴일은 그해 정부 발표를 확인하세요.
              </p>
            </Section>

            <Section title="중국 춘절과 하루 다를 때가 있습니다">
              <p>
                음력 초하루는 달이 새로 시작하는 순간이 든 날입니다. 한국은 중국보다 1시간
                빨라서, 그 순간이 자정 무렵이면 날짜가 갈립니다.
              </p>
              <p className="mt-2">
                2027년이 그렇습니다. 중국 춘절은 2월 6일이지만 <strong>한국 설날은 2월 7일</strong>입니다.
                외국 달력이나 앱에 2월 6일로 나와 있다면 중국 기준입니다.
              </p>
            </Section>

            <Section title="띠는 설날에 바뀝니다">
              <p>
                {year}년은 <strong>{ganji.yearName} {ganji.zodiacLabel}</strong> 해입니다.
                띠를 음력으로 따지면 양력 1월 1일이 아니라 설날부터 바뀝니다.
              </p>
              {seollal && (
                <p className="mt-2">
                  그래서 {year}년 1월 1일부터 {md(seollal.holiday[0])} 사이에 태어난 아기는 아직
                  <strong> {prevGanji.zodiacLabel}</strong>이고, {md(seollal.holiday[1])}부터 <strong>{ganji.zodiacLabel}</strong>입니다.
                </p>
              )}
              <p className="mt-2">
                1~2월생이 헷갈리는 이유는
                <Link href="/guide/tti-ganji" style={{ color: 'var(--accent)', fontWeight: 600 }}> 띠와 간지</Link>에서,
                가족 나이는
                <Link href="/guide/tti-naiipyo" style={{ color: 'var(--accent)', fontWeight: 600 }}> 띠별 나이표</Link>에서 볼 수 있어요.
              </p>
            </Section>

            <Section title="떡국을 먹으면 한 살 더 먹나요?">
              <p>
                예부터 떡국 한 그릇에 한 살을 더한다고 했습니다. 하지만 <strong>세는나이</strong>는
                보통 양력 1월 1일에 한 살을 더하고, 법에서 쓰는 <strong>만 나이</strong>는 생일에 오릅니다.
                설날에 바뀌는 것은 나이가 아니라 띠입니다.
              </p>
            </Section>

            <Section title="차례는 언제 지내나요?">
              <p>
                설날 <strong>아침</strong>에 지냅니다. 설에는 밥 대신 떡국을 올리는 집이 많아 떡국 차례라고도
                합니다. 차례를 마치고 어른께 세배를 드리는데, 세배를 먼저 하는 집도 있으니 집안 순서를 따르세요.
              </p>
              <p className="mt-2">
                설 전날은 <strong>까치설날</strong>, 곧 섣달그믐입니다.
              </p>
            </Section>

            <Section title="세배드리며 여쭤보세요">
              <p>
                부모님 생신이 <strong>음력 몇 월 며칠인지, 평달인지 윤달인지</strong> 두 가지만 여쭤보면
                해마다 양력 날짜를 알 수 있습니다. 섣달(음력 12월)이 생신인 분은 양력으로 이듬해 1~2월이
                되는 경우가 많아 설 무렵에 놓치기 쉽습니다.
              </p>
            </Section>
          </div>

          {/* 글을 다 읽은 자리. 본문 중간을 끊지 않는다 */}
          <AdSlot slot={AD_SLOTS.articleEnd} className="mt-8" />

          <div className="mt-8 p-5 rounded-2xl text-center" style={{ background: 'var(--accent-light)', border: '1px solid var(--border-light)' }}>
            <p className="text-sm mb-3" style={{ color: 'var(--text-secondary)' }}>
              여쭤본 음력 생신, 잊어버리기 전에 저장해 두세요
            </p>
            <Link href="/" className="inline-block py-3 px-6 rounded-xl text-sm font-bold"
              style={{ background: 'var(--accent)', color: '#fff' }}>
              🎂 계산기로 이동
            </Link>
          </div>
        </article>
      </main>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)' }}>
      <h2 className="text-base font-bold mb-3" style={{ color: 'var(--text-primary)' }}>{title}</h2>
      <div className="text-sm leading-relaxed space-y-1" style={{ color: 'var(--text-secondary)' }}>
        {children}
      </div>
    </section>
  );
}
