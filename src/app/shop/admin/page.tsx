/* eslint-disable @next/next/no-img-element */
// 목업 전용 화면 (가짜 데이터 · 저장 안 됨)
import { ArrowDown, ArrowUp, ChevronDown, ChevronLeft, ChevronRight, Crop, ExternalLink, GripVertical, ImagePlus, LogOut, Moon, Sun, X } from 'lucide-react';
import { FocusDialog } from './FocusDialog';
import { SHOP } from '@/lib/site';
import styles from './admin.module.css';

const TABS = [
  { key: 'photos', label: '공방 사진' },
  { key: 'works', label: '공개 작품' },
  { key: 'text', label: '공방 글' },
] as const;

const PHOTOS = [1, 2, 3, 4, 5].map((n) => ({ src: `/mock/g${n}.jpg`, caption: ['공방 창가 자리', '', '실 선반', '', '플리마켓 부스'][n - 1] }));
const WORKS = [
  { src: '/mock/w1.jpg', title: '꽈배기 가방', year: '2026', intro: '두툼한 꽈배기무늬로 뜬 숄더백', on: true },
  { src: '/mock/w3.jpg', title: '인형 친구들', year: '2026', intro: '', on: true },
  { src: '/mock/w2.jpg', title: '거북이 키링', year: '2026', intro: '가방에 다는 작은 거북이', on: true },
  { src: '', title: '토끼 키링', year: '2025', intro: '', on: false },
];

function Field({ label, value, rows, hint }: { label: string; value: string; rows?: number; hint?: string }) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      {rows ? <textarea defaultValue={value} rows={rows} /> : <input defaultValue={value} />}
      {hint && <small>{hint}</small>}
    </label>
  );
}

function DayNight({ label, day, night, rows }: { label: string; day: string; night: string; rows?: number }) {
  return (
    <div className={styles.pair}>
      <div className={styles.pairHead}>{label}</div>
      <label className={styles.field}>
        <span><Sun aria-hidden /> 낮</span>
        {rows ? <textarea defaultValue={day} rows={rows} /> : <input defaultValue={day} />}
      </label>
      <label className={styles.field}>
        <span><Moon aria-hidden /> 밤</span>
        {rows ? <textarea defaultValue={night} rows={rows} /> : <input defaultValue={night} />}
      </label>
    </div>
  );
}

export default async function AdminMock({ searchParams }: { searchParams: Promise<{ tab?: string; drag?: string; focus?: string }> }) {
  const q = await searchParams;
  const tab = q.tab ?? 'photos';
  const dragging = q.drag === '1';
  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <div className={styles.inner}>
          <a className={styles.logo} href="/shop">
            <img src="/brand/monic.png" alt="" />
            {SHOP.name}
            <em>관리</em>
          </a>
          <a className={styles.ghost} href="/shop" target="_blank">
            사이트 보기 <ExternalLink aria-hidden />
          </a>
          <button className={styles.ghost} type="button">
            <LogOut aria-hidden /> <span className={styles.hideSm}>로그아웃</span>
          </button>
        </div>
        <nav className={`${styles.inner} ${styles.tabs}`}>
          {TABS.map((t) => (
            <a key={t.key} href={`?tab=${t.key}`} className={t.key === tab ? styles.on : ''}>
              {t.label}
            </a>
          ))}
        </nav>
      </header>

      <main className={styles.inner}>
        {tab === 'photos' && (
          <>
            <div className={styles.lead}>
              <h1>공방 사진</h1>
              <p>공방 첫 화면 «공방 풍경»에 이 순서대로 나와요. 사진을 끌어서 순서를 바꿔요(휴대폰은 길게 누른 뒤 끌기). 6장까지 올릴 수 있어요. 사진 속 촬영 위치 같은 정보는 지우고 올려요.</p>
            </div>
            <div className={`${styles.photoGrid} ${dragging ? styles.isDragging : ''}`}>
              {(dragging ? [PHOTOS[0], PHOTOS[2], null, PHOTOS[3], PHOTOS[4]] : PHOTOS).map((p, i) =>
                p === null ? (
                  <div key="slot" className={styles.slot}>여기에 놓기</div>
                ) : (
                  <div key={p.src} className={styles.photoCard}>
                    <div className={styles.thumb}>
                      <img src={p.src} alt="" />
                      <span className={styles.no}>{i + 1}</span>
                      <span className={styles.grip} title="끌어서 순서 바꾸기"><GripVertical aria-hidden /></span>
                    </div>
                    <input className={styles.caption} defaultValue={p.caption} placeholder="사진 설명 (선택)" />
                    <div className={styles.row}>
                      <button type="button" aria-label="앞으로" disabled={i === 0}><ChevronLeft aria-hidden /></button>
                      <button type="button" aria-label="뒤로" disabled={i === PHOTOS.length - 1}><ChevronRight aria-hidden /></button>
                      <button type="button" aria-label="보일 부분 정하기"><Crop aria-hidden /><span className={styles.hideSm}>보일 부분</span></button>
                      <button type="button" className={styles.danger} aria-label="빼기"><X aria-hidden /></button>
                    </div>
                  </div>
                ),
              )}
              {dragging && (
                <div className={`${styles.photoCard} ${styles.lifted}`}>
                  <div className={styles.thumb}>
                    <img src={PHOTOS[1].src} alt="" />
                    <span className={styles.grip}><GripVertical aria-hidden /></span>
                  </div>
                </div>
              )}
              <button type="button" className={styles.add}>
                <ImagePlus aria-hidden />
                사진 올리기
                <small>1장 더 올릴 수 있어요</small>
              </button>
            </div>
          </>
        )}

        {tab === 'works' && (
          <>
            <div className={styles.lead}>
              <h1>공개 작품</h1>
              <p>완성 사진이 있는 작품만 보여요. 켠 작품이 이 순서대로 «최근에 뜬 작품»에 나와요. 도안은 나가지 않아요.</p>
            </div>
            <ul className={styles.works}>
              {WORKS.map((w, i) => (
                <li key={w.title} className={w.on ? '' : styles.off}>
                  <div className={styles.wthumb}>{w.src ? <img src={w.src} alt="" /> : null}</div>
                  <div className={styles.wbody}>
                    <b>{w.title}</b>
                    <small>{w.year} · <a href="#">뜨개노트에서 열기 <ExternalLink aria-hidden /></a></small>
                    <label className={styles.intro}>
                      <input defaultValue={w.intro} placeholder="짧은 소개 (선택)" maxLength={40} />
                      <span>{w.intro.length}/40</span>
                    </label>
                  </div>
                  <div className={styles.wside}>
                    <span className={`${styles.switch} ${w.on ? styles.switchOn : ''}`} role="switch" aria-checked={w.on}>
                      <i />
                    </span>
                    <small>{w.on ? '보이는 중' : '숨김'}</small>
                    <div className={styles.row}>
                      <button type="button" aria-label="위로" disabled={i === 0}><ArrowUp aria-hidden /></button>
                      <button type="button" aria-label="아래로" disabled={i === WORKS.length - 1}><ArrowDown aria-hidden /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        {tab === 'text' && (
          <>
            <div className={styles.lead}>
              <h1>공방 글</h1>
              <p>공방 사이트에 나오는 글을 고쳐요. 낮 화면과 밤 화면 문구가 다른 곳은 둘 다 적어 주세요.</p>
            </div>
            <section className={styles.group}>
              <h2>첫 화면 <ChevronDown aria-hidden /></h2>
              <Field label="작은 제목" value="코바늘 손뜨개 공방" />
              <Field label="큰 제목" value={'한 코씩 떠서\n오래 쓰는 물건을\n만들어요'} rows={3} hint="줄을 바꾸면 화면에서도 줄이 바뀌어요" />
              <Field label="소개" value="가방, 담요, 인형처럼 오래 곁에 두는 것들을 코바늘로 떠요. 새로 뜬 작품은 인스타그램에서 가장 먼저 보여 드려요." rows={2} />
            </section>
            <section className={styles.group}>
              <h2>공방 이야기 <ChevronDown aria-hidden /></h2>
              <DayNight label="제목" day="실 한 타래에서 시작해요" night="불을 켜고, 한 단 더" />
              <DayNight label="글" day="모닉손뜨개는 코바늘로 생활 소품을 뜨는 작은 공방이에요. 실을 고르고, 도안을 정리하고, 한 단씩 떠 올리는 과정을 좋아해요." night="(낮 글에 이어서) 하루를 마치면 스탠드를 켜고 한 단씩 더 이어 떠요." rows={3} />
            </section>
            {['만드는 것 (6칸)', '코바늘 클래스', '오시는 길'].map((t) => (
              <section key={t} className={`${styles.group} ${styles.closed}`}>
                <h2>{t} <ChevronDown aria-hidden /></h2>
              </section>
            ))}
          </>
        )}
      </main>

      {q.focus && <FocusDialog src="/mock/g1.jpg" initial={q.focus === 'c' ? { x: 50, y: 50, z: 1.4 } : { x: 57, y: 61, z: 1.4 }} />}

      <div className={styles.savebar}>
        <div className={styles.inner}>
          <span>바꾼 곳 2군데</span>
          <button type="button" className={styles.ghost}>되돌리기</button>
          <button type="button" className={styles.primary}>저장하고&nbsp;<span className={styles.hideSm}>사이트에&nbsp;</span>올리기</button>
        </div>
      </div>
    </div>
  );
}
