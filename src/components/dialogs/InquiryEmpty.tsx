import { Bug, CircleCheck, Inbox, Lightbulb, MessageCircleQuestionMark, ScrollText } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { InquiryFilter } from '@/lib/issues';
import type { IssueInput } from '@/lib/schemas';
import s from './Inquiry.module.css';

type Kind = IssueInput['kind'];
const KIND_ICON = { question: MessageCircleQuestionMark, bug: Bug, feature: Lightbulb, pattern: ScrollText } as const;

interface Props {
  /** 문의가 하나라도 있으면 거르기별 수 (없으면 null) */
  counts: Record<'active' | 'closed', number> | null;
  filter: InquiryFilter;
  kinds: readonly Kind[];
  /** 도안 칸에 «지금 파츠 도안을 붙여 보내요» 를 덧붙일지 */
  canAttach: boolean;
  onKind: (kind: Kind) => void;
  onFilter: (f: InquiryFilter) => void;
}

/**
 * 문의 목록이 비었을 때 (12-18 형진님 목업 8)
 *  - 문의가 하나도 없으면: 안내 + 종류 네 칸 (누르면 그 종류로 새 문의 쓰기)
 *  - 진행 중만 비었으면: 모두 해결됨 + 해결됨 보기 + 종류 네 칸
 *  - 해결됨만 비었으면: 여기에 모인다는 안내 + 진행 중 보기
 */
export function InquiryEmpty({ counts, filter, kinds, canAttach, onKind, onFilter }: Props) {
  const t = useTranslations('inquiry.empty');
  const tk = useTranslations('inquiry');

  const cards = (
    <>
      <div className={s.emptyPick}>{t('pick')}</div>
      <div className={s.kindCards}>
        {kinds.map((k) => {
          const Icon = KIND_ICON[k];
          return (
            <button key={k} type="button" className={s.kindCard} onClick={() => onKind(k)}>
              <span className={s.kindIcon} aria-hidden>
                <Icon size={18} strokeWidth={1.8} />
              </span>
              <span>
                <b>{tk(`kind.${k}`)}</b>
                <small>{k === 'pattern' && canAttach ? t('kindAttach', { desc: t(`kindDesc.${k}`) }) : t(`kindDesc.${k}`)}</small>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );

  if (!counts) {
    return (
      <div className={s.empty}>
        <div className={s.emptyHead}>
          <span className={s.emptyIcon} aria-hidden>
            <Inbox size={24} strokeWidth={1.8} />
          </span>
          <b className={s.emptyTitle}>{t('title')}</b>
          <p className={s.emptyBody}>
            {t('body')}
            <br />
            {t('bodyReply')}
          </p>
        </div>
        {cards}
      </div>
    );
  }

  // 진행 중이 비었으면(모두 해결) 새로 남길 수 있게 종류 칸도 · 해결됨이 비었으면 진행 중으로만 안내
  const allDone = filter === 'active';
  const other: InquiryFilter = allDone ? 'closed' : 'active';
  return (
    <div className={s.empty}>
      <div className={s.emptyHead}>
        <span className={`${s.emptyIcon} ${allDone ? s.emptyDone : ''}`} aria-hidden>
          <CircleCheck size={22} strokeWidth={1.8} />
        </span>
        <b className={s.emptyTitle}>{t(allDone ? 'activeTitle' : 'closedTitle')}</b>
        <p className={s.emptyBody}>{t(allDone ? 'activeBody' : 'closedBody')}</p>
        <button type="button" className={s.emptyBtn} onClick={() => onFilter(other)}>
          {t('show', { name: tk(`filter.${other}`), n: counts[other] })}
        </button>
      </div>
      {allDone && cards}
    </div>
  );
}
