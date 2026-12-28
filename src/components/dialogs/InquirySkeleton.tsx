import { Bone } from '@/components/feedback/Bone';
import sk from '@/components/feedback/Skeleton.module.css';
import { useTranslations } from 'next-intl';
import s from './Inquiry.module.css';

/** 문의 목록을 불러오는 동안 — 거르기 알약과 문의 줄 자리 */
export function InquiryListSkeleton() {
  const t = useTranslations('inquiry');
  return (
    <div className={sk.fadeIn} role="status" aria-label={t('loading')}>
      <div className={s.filters}>
        {[74, 74, 58].map((w, i) => (
          <Bone key={i} w={w} h={28} round />
        ))}
      </div>
      <ul className={s.list}>
        {[62, 48, 70, 54].map((w) => (
          <li key={w}>
            <div className={s.item} style={{ cursor: 'default', background: 'none' }}>
              <Bone w={52} h={20} round />
              <span className={s.itemMain} style={{ gap: 7 }}>
                <Bone w={`${w}%`} h={15} />
                <Bone w="34%" h={11} />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 문의 대화를 불러오는 동안 — 말풍선 자리 */
export function InquiryThreadSkeleton() {
  const t = useTranslations('inquiry');
  return (
    <div className={`${sk.stack} ${sk.fadeIn}`} style={{ gap: 12, minHeight: 220 }} role="status" aria-label={t('loading')}>
      <div className={s.bubbleBone} data-me>
        <Bone w="90%" />
        <Bone w="70%" />
        <Bone w="45%" />
      </div>
      <div className={s.bubbleBone}>
        <Bone w="80%" />
        <Bone w="55%" />
      </div>
    </div>
  );
}
