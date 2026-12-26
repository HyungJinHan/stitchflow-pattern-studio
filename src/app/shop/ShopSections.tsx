import { MapPin } from 'lucide-react';
import { SHOP } from '@/lib/site';
import type { DayNight, ShopTexts } from '@/lib/shopSite';
import { ShopIcon } from './ShopIcon';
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

/** 만드는 것 — 공방이 뜨는 것 여섯 가지. 글과 그림은 관리 페이지에서 고친다 */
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
          {text.items.map((m, i) => (
            <div key={i} className={styles.makeCard}>
              <ShopIcon icon={m.icon} className={styles.makeArt} />
              <b>{m.title}</b>
              {m.text && <p>{m.text}</p>}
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
