import { MapPin } from 'lucide-react';
import { SHOP } from '@/lib/site';
import styles from './shop.module.css';

/** 만드는 것 — 공방이 뜨는 것 세 가지. 그림은 실타래와 같은 테라코타 선 그림 */
const MAKES = [
  {
    key: 'doll',
    title: '인형 · 키링',
    text: '손바닥만 한 인형과 가방에 다는 키링을 떠요. 선물로도 좋아요.',
    art: (
      <>
        <circle cx="16" cy="15" r="6" />
        <circle cx="32" cy="15" r="6" />
        <circle cx="24" cy="26" r="13" />
        <circle cx="19.5" cy="25" r="1.2" className={styles.makeDot} />
        <circle cx="28.5" cy="25" r="1.2" className={styles.makeDot} />
        <path d="M21 31 q 3 2.4 6 0" />
      </>
    ),
  },
  {
    key: 'bag',
    title: '가방',
    text: '장보기 · 산책에 가볍게 드는 손뜨개 가방이에요.',
    art: (
      <>
        <path d="M15 18 C 15 6, 33 6, 33 18" />
        <rect x="9" y="17" width="30" height="24" rx="5" />
        <path d="M15 25 l4 4 M19 25 l-4 4 M22 25 l4 4 M26 25 l-4 4 M29 25 l4 4 M33 25 l-4 4" className={styles.makeThin} />
        <path d="M15 32 l4 4 M19 32 l-4 4 M22 32 l4 4 M26 32 l-4 4 M29 32 l4 4 M33 32 l-4 4" className={styles.makeThin} />
      </>
    ),
  },
  {
    key: 'home',
    title: '생활 소품',
    text: '컵받침, 파우치처럼 집에서 자주 쓰는 작은 것들이에요.',
    art: (
      <>
        <circle cx="24" cy="24" r="16" />
        <circle cx="24" cy="24" r="10.5" className={styles.makeDash} />
        <circle cx="24" cy="24" r="5" className={styles.makeDash} />
      </>
    ),
  },
];

export function ShopMake() {
  return (
    <section className={styles.make} id="make">
      <div className={styles.inner}>
        <div className={styles.head}>
          <div>
            <div className={styles.kicker}>만드는 것</div>
            <h2>매일 손이 가는 것들을 떠요</h2>
          </div>
        </div>
        <div className={styles.makeGrid}>
          {MAKES.map((m) => (
            <div key={m.key} className={styles.makeCard}>
              <svg className={styles.makeArt} viewBox="0 0 48 48" aria-hidden>
                {m.art}
              </svg>
              <b>{m.title}</b>
              <p>{m.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** 클래스 — 정해 둔 시간표 없이 메시지로 날을 맞춘다 */
const STEPS = [
  { title: '메시지로 문의', text: '인스타그램 메시지로 뜨고 싶은 것과 편한 날을 알려 주세요.' },
  { title: '날짜 맞추기', text: '공방 일정과 맞춰 수업 날을 정해요.' },
  { title: '공방에서 함께 뜨기', text: '처음 코바늘을 잡는 분도 괜찮아요. 한 코씩 천천히 알려 드려요.' },
];

export function ShopClass() {
  return (
    <section className={styles.klass} id="class">
      <div className={styles.inner}>
        <div>
          <div className={styles.kicker}>코바늘 클래스</div>
          <h2>
            <span className={styles.dayOnly}>편한 날, 함께 떠요</span>
            <span className={styles.nightOnly}>내일, 함께 떠요</span>
          </h2>
          <p className={styles.klassLead}>
            <span className={styles.dayOnly}>수업은 시간을 정해 두지 않아요. 메시지로 편한 날을 맞춰서 공방에서 함께 떠요.</span>
            <span className={styles.nightOnly}>늦은 밤에 남긴 메시지도 괜찮아요. 아침에 확인하고 편한 날을 맞춰 드릴게요.</span>
          </p>
          <a className={`${styles.btn} ${styles.fill}`} href={SHOP.instagram} target="_blank" rel="noreferrer">
            인스타그램으로 수업 문의 ↗
          </a>
        </div>
        <ol className={styles.steps}>
          {STEPS.map((s, i) => (
            <li key={s.title}>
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
export function ShopVisit() {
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
              <span className={styles.dayOnly}>자리를 비울 때가 있어요. 들르시기 전에 인스타그램 메시지로 먼저 알려 주세요.</span>
              <span className={styles.nightOnly}>공방 불은 꺼졌지만 메시지는 늘 열려 있어요. 아침에 확인하고 답장할게요.</span>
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
