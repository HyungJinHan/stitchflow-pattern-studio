import { MapPin } from 'lucide-react';
import { SHOP } from '@/lib/site';
import type { DayNight, ShopTexts } from '@/lib/shopSite';
import styles from './shop.module.css';

/** 낮 · 밤 문구 — 밤 문구가 따로 있으면 둘 다 그려 두고 화면 모드(data-shop)로 하나만 보인다 */
export function DayNightText({ v }: { v: DayNight }) {
  if (!v.night || v.night === v.day) return <>{v.day}</>;
  return (
    <>
      <span className={styles.dayOnly}>{v.day}</span>
      <span className={styles.nightOnly}>{v.night}</span>
    </>
  );
}

/** 만드는 것 — 공방이 뜨는 것 여섯 가지 (플리마켓 부스 사진 기준). 그림은 실타래와 같은 테라코타 선 그림. 글은 관리 페이지에서 고친다 */
const MAKES = [
  {
    key: 'bag',
    art: (
      <>
        <path d="M15 18 C 15 6, 33 6, 33 18" />
        <rect x="9" y="17" width="30" height="24" rx="5" />
        <path d="M9 25 h30 M9 33 h30 M17 17 v24 M24 17 v24 M31 17 v24" className={styles.makeThin} />
      </>
    ),
  },
  {
    key: 'blanket',
    art: (
      <>
        <rect x="7" y="9" width="34" height="30" rx="4" />
        <path d="M7 18 l5.7 -5 l5.7 5 l5.6 -5 l5.7 5 l5.6 -5 l5.7 5" className={styles.makeThin} />
        <path d="M7 27 l5.7 -5 l5.7 5 l5.6 -5 l5.7 5 l5.6 -5 l5.7 5" className={styles.makeThin} />
        <path d="M11 39 v4 M17 39 v4 M23 39 v4 M29 39 v4 M35 39 v4" className={styles.makeThin} />
      </>
    ),
  },
  {
    key: 'hat',
    art: (
      <>
        <path d="M15 29 L17 15 C 18 9, 30 9, 31 15 L33 29" />
        <path d="M6 33 C 12 26, 36 26, 42 33" />
        <path d="M16 24 h16" className={styles.makeThin} />
      </>
    ),
  },
  {
    key: 'doll',
    art: (
      <>
        <path d="M18 14 C 15 2, 21 2, 21 13 M30 14 C 33 2, 27 2, 27 13" />
        <circle cx="24" cy="24" r="11" />
        <circle cx="20" cy="23" r="1.2" className={styles.makeDot} />
        <circle cx="28" cy="23" r="1.2" className={styles.makeDot} />
        <path d="M22 28 q 2 1.6 4 0" />
        <path d="M17 33 C 14 44, 34 44, 31 33" />
      </>
    ),
  },
  {
    key: 'keyring',
    art: (
      <>
        <circle cx="24" cy="8" r="4.5" />
        <path d="M24 12.5 v8" className={styles.makeThin} />
        <circle cx="24.0" cy="25.0" r="4.2" />
        <circle cx="30.7" cy="29.8" r="4.2" />
        <circle cx="28.1" cy="37.7" r="4.2" />
        <circle cx="19.9" cy="37.7" r="4.2" />
        <circle cx="17.3" cy="29.8" r="4.2" />
        <circle cx="24" cy="32" r="2.6" className={styles.makeDot} />
      </>
    ),
  },
  {
    key: 'home',
    art: (
      <>
        <circle cx="24" cy="24" r="16" />
        <circle cx="24" cy="24" r="10.5" className={styles.makeDash} />
        <circle cx="24" cy="24" r="5" className={styles.makeDash} />
      </>
    ),
  },
];

export function ShopMake({ text }: { text: ShopTexts['make'] }) {
  return (
    <section className={styles.make} id="make">
      <div className={styles.inner}>
        <div className={styles.head}>
          <div>
            <div className={styles.kicker}>만드는 것</div>
            <h2>{text.title}</h2>
          </div>
        </div>
        <div className={styles.makeGrid}>
          {MAKES.map((m, i) => (
            <div key={m.key} className={styles.makeCard}>
              <svg className={styles.makeArt} viewBox="0 0 48 48" aria-hidden>
                {m.art}
              </svg>
              <b>{text.items[i].title}</b>
              {text.items[i].text && <p>{text.items[i].text}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** 클래스 — 정해 둔 시간표 없이 메시지로 날을 맞춘다 */
export function ShopClass({ text }: { text: ShopTexts['klass'] }) {
  return (
    <section className={styles.klass} id="class">
      <div className={styles.inner}>
        <div>
          <div className={styles.kicker}>코바늘 클래스</div>
          <h2>
            <DayNightText v={text.title} />
          </h2>
          <p className={styles.klassLead}>
            <DayNightText v={text.lead} />
          </p>
          <a className={`${styles.btn} ${styles.fill}`} href={SHOP.instagram} target="_blank" rel="noreferrer">
            인스타그램으로 수업 문의 ↗
          </a>
        </div>
        <ol className={styles.steps}>
          {text.steps.map((s, i) => (
            <li key={i}>
              <span className={styles.stepNo}>{i + 1}</span>
              <div>
                <b>{s.title}</b>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** 오시는 길 — 주소와 지도 앱 바로가기 (지도를 그려 넣지 않아 가볍다) */
export function ShopVisit({ text }: { text: ShopTexts['visit'] }) {
  const { region, locality, street, jibun, search } = SHOP.address;
  const q = encodeURIComponent(search);
  return (
    <section className={styles.visit} id="visit">
      <div className={styles.inner}>
        <div className={styles.kicker}>오시는 길</div>
        <h2>공방에 들르실 때</h2>
        <div className={styles.visitCard}>
          <MapPin className={styles.visitPin} aria-hidden />
          <div>
            <address className={styles.visitAddr}>
              {region} {locality} {street}
              <small>
                지번 {locality} {jibun}
              </small>
            </address>
            <p className={styles.visitNote}>
              <DayNightText v={text.note} />
            </p>
            <div className={styles.cta}>
              <a className={`${styles.btn} ${styles.line}`} href={`https://map.naver.com/p/search/${q}`} target="_blank" rel="noreferrer">
                네이버 지도 ↗
              </a>
              <a className={`${styles.btn} ${styles.line}`} href={`https://map.kakao.com/?q=${q}`} target="_blank" rel="noreferrer">
                카카오맵 ↗
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
