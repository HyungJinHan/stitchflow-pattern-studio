import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Check, PenLine, Target } from 'lucide-react';
import { Copyright } from '@/components/common/Copyright';
import { Button } from '@/components/ui/button';
import { FeatureTour } from './FeatureTour';
import { BrandMark } from '@/components/common/BrandMark';
import { FloatingStitches, type FloatItem } from '@/components/common/FloatingStitches';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { TryEditor } from './TryEditor';
import { SHOT } from './shot';
import styles from './Landing.module.css';

const FLOW = [
  { key: 'write', icon: PenLine },
  { key: 'check', icon: Check },
  { key: 'chart', icon: Target },
] as const;

/**
 * 소개(랜딩) — 12-18 형진님 목업 9.
 * 첫 화면(무엇을 하는 앱인지 · 체험 버튼) → 뜨개노트는(세 단계) → 작업 화면 둘러보기(스크롤 투어) → 직접 고쳐 보세요(페이지 안 미니 편집기).
 * 회원가입이 없어 큰 버튼은 «체험해 보기 ↓» 하나(맨 아래 체험 칸으로 내려간다). 로그인한 분에게는 «뜨개노트로 이동» 으로 바꾼다.
 */
/** 첫 화면 배경 기호 [기호, 가로 %, 세로 %] — 가장자리 위주로, 글 · 그림 한가운데는 비운다 */
const HERO_FLOAT: FloatItem[] = [
  ['sc', 3, 10], ['inc', 14, 4], ['ch', 30, 6], ['dec', 46, 3], ['hdc', 60, 8], ['sc', 76, 4], ['dc', 92, 9],
  ['ch', 2, 46], ['dec', 97, 40], ['inc', 4, 82], ['hdc', 20, 92], ['sc', 44, 94], ['ch', 70, 93], ['inc', 95, 84],
];

export async function Landing({ loggedIn }: { loggedIn: boolean }) {
  const t = await getTranslations('landing');
  const main = loggedIn ? { href: '/', label: t('go') } : { href: '#try', label: t('try') };
  return (
    <div className={styles.page}>
      <header className={styles.nav}>
        <span className={styles.logo}>
          <BrandMark size={26} />
          {t('brand')}
        </span>
        <div className={styles.navEnd}>
          <ThemeToggle />
          {loggedIn ? (
            <Button asChild size="sm" className="no-underline">
              <Link href="/">{t('go')}</Link>
            </Button>
          ) : (
            <Button asChild variant="outline" size="sm" className="text-foreground no-underline">
              <Link href="/login">{t('login')}</Link>
            </Button>
          )}
        </div>
      </header>

      <main>
        {/* 첫 화면 뒤에만 흐린 기호 (로그인 화면과 같은 분위기) — 아래 투어 · 체험은 깔끔하게 */}
        <div className={styles.heroWrap}>
          <FloatingStitches items={HERO_FLOAT} />
          <section className={styles.hero}>
            <div className={styles.heroText}>
              <h1>
                {t('heroTitle1')}
                <br />
                {t('heroTitle2')}
              </h1>
              <p>{t('heroBody')}</p>
              <Button asChild size="lg" className={styles.big}>
                <Link href={main.href}>{main.label}</Link>
              </Button>
              {!loggedIn && (
                <p className={styles.small}>
                  {t('haveAccount')} <Link href="/login">{t('heroLogin')}</Link>
                </p>
              )}
            </div>
            {/* 그림을 눌러도 같은 곳으로 (버튼이 이미 있어 키보드 · 읽기 프로그램에는 한 번만) */}
            <Link href={main.href} className={styles.heroShot} tabIndex={-1} aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SHOT.src} alt="" width={SHOT.w} height={SHOT.h} />
            </Link>
          </section>
        </div>

        <section className={styles.sect}>
          <div className={styles.inner}>
            <div className={styles.kicker}>{t('introKicker')}</div>
            <h2>{t('introTitle')}</h2>
            <p className={styles.lead}>{t('introBody')}</p>
            <ol className={styles.flow}>
              {FLOW.map(({ key, icon: Icon }) => (
                <li key={key} className={styles.reveal}>
                  <span className={styles.icon}>
                    <Icon className="size-5" />
                  </span>
                  <b>{t(`flow.${key}.title`)}</b>
                  <span>{t(`flow.${key}.body`)}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={`${styles.sect} ${styles.alt}`}>
          <div className={styles.inner}>
            <div className={styles.kicker}>{t('tourKicker')}</div>
            <h2>{t('tourTitle')}</h2>
            <p className={styles.lead}>{t('tourBody')}</p>
            <FeatureTour />
          </div>
        </section>

        <section id="try" className={`${styles.sect} ${styles.cta}`}>
          <div className={styles.inner}>
            <h2>{t('ctaTitle')}</h2>
            <p className={styles.lead}>{t('ctaBody')}</p>
          </div>
          <TryEditor />
          <div className={styles.inner}>
            {loggedIn ? (
              <Button asChild size="lg" className={styles.big}>
                <Link href="/">{t('go')}</Link>
              </Button>
            ) : (
              <p className={styles.small}>
                {t('invite')} <Link href="/login">{t('login')}</Link>
              </p>
            )}
          </div>
        </section>
      </main>
      <Copyright />
    </div>
  );
}
