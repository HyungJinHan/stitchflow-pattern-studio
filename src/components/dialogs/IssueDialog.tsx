'use client';

import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { api, type IssueSummary } from '@/lib/client/api';
import { hasNewReply, INQUIRY_FILTERS, isInquiryFilter, matchesFilter, type InquiryFilter } from '@/lib/issues';
import { readInquirySeen, shareInquiryList, writeInquirySeen } from '@/lib/client/inquirySeen';
import type { IssueInput } from '@/lib/schemas';
import { Dialog } from './Dialog';
import { IssueThreadView } from './IssueThreadView';
import { InquiryEmpty } from './InquiryEmpty';
import { MarkdownEditor } from './MarkdownEditor';
import { Segmented } from '@/components/common/Segmented';
import { StitchLoader } from '@/components/feedback/StitchLoader';
import styles from './Dialog.module.css';
import s from './Inquiry.module.css';
import { useLocale, useTranslations } from 'next-intl';
import { readStored, writeStored } from '@/lib/client/storage';

interface Props {
  open: boolean;
  onClose: () => void;
  /** "현재 도안 첨부" 시 본문에 들어갈 내용 */
  patternContext: string;
  onDone: (msg: string) => void;
}

const KINDS: IssueInput['kind'][] = ['question', 'bug', 'feature', 'pattern'];

type View = { mode: 'list' } | { mode: 'new' } | { mode: 'thread'; number: number };
type List = { repo: string | null; api: boolean; issues: IssueSummary[]; error: string | null };

/** 고른 거르기는 문의 창을 닫았다 열어도 유지한다 */
const FILTER_KEY = 'stitchflow:inquiryFilter';
function readFilter(): InquiryFilter {
  const v = readStored(FILTER_KEY);
  return isInquiryFilter(v) ? v : 'active';
}

export const shortDate = (iso: string, locale = 'ko') => new Date(iso).toLocaleDateString(locale, { month: 'long', day: 'numeric' });

/**
 * 문의 창 (12-15 형진님 목업)
 *  - «문의 목록 | 새 문의 쓰기» 탭
 *  - 목록: 상태(답변 대기 · 답변 있음 · 해결됨) + 새 답변 점, 누르면 앱 안에서 대화로 열림
 *  - 상세: 대화처럼 보고 아래에서 바로 답글 (GitHub 계정 없이)
 */
export function IssueDialog({ open, onClose, patternContext, onDone }: Props) {
  const t = useTranslations('inquiry');
  const tc = useTranslations('common');
  const locale = useLocale();
  const [view, setView] = useState<View>({ mode: 'list' });
  const [kind, setKind] = useState<IssueInput['kind']>('question');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [attach, setAttach] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [list, setList] = useState<List | null>(null);
  const [seen, setSeen] = useState<Record<string, string>>({});
  const [filter, setFilterState] = useState<InquiryFilter>('active');
  const setFilter = (f: InquiryFilter) => {
    setFilterState(f);
    writeStored(FILTER_KEY, f);
  };

  const [loading, setLoading] = useState(false);
  const reload = () => {
    setLoading(true);
    api
      .listIssues()
      .then((l) => {
        setList(l);
        shareInquiryList(l.issues);
      })
      .catch((e) => setErr(String(e.message ?? e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!open) return;
    setErr(null);
    setView({ mode: 'list' });
    setSeen(readInquirySeen());
    setFilterState(readFilter());
    reload();
  }, [open]);

  // 저장 · 알림(도움말 배지)은 상태 갱신 함수 밖에서 — 렌더 중에 다른 컴포넌트를 바꾸지 않게
  const markSeen = (n: number, at: string) => {
    const base = readInquirySeen(); // 비동기로 불려도 최신 기록 위에 더한다
    if (base[n] && base[n] >= at) return;
    const next = { ...base, [n]: at };
    setSeen(next);
    writeInquirySeen(next);
  };

  /** 상세에서 받은 최신 상태를 목록에도 반영 */
  const patchIssue = (issue: IssueSummary) =>
    setList((l) => (l ? { ...l, issues: l.issues.map((i) => (i.number === issue.number ? issue : i)) } : l));

  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      const full = attach && patternContext ? `${body}\n\n<details><summary>현재 도안</summary>\n\n\`\`\`\n${patternContext}\n\`\`\`\n</details>` : body;
      const res = await api.createIssue({ kind, title, body: full });
      if (res.mode === 'prefill') {
        window.open(res.url, '_blank', 'noopener');
        onDone(t('prefillOpened'));
      } else {
        onDone(t('created', { number: res.issue.number }));
        setList((l) => (l ? { ...l, issues: [res.issue, ...l.issues] } : l));
        setView({ mode: 'thread', number: res.issue.number });
      }
      setTitle('');
      setBody('');
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const issues = list?.issues ?? [];
  const shown = issues.filter((i) => matchesFilter(i, filter));
  const current = view.mode === 'thread' ? list?.issues.find((i) => i.number === view.number) : undefined;

  return (
    <Dialog open={open} onClose={onClose} title={t('title')} medium>
      {!list?.repo && list && (
        <p className={styles.notice}>
          {t.rich('noRepo', { code: (c) => <code>{c}</code> })}
        </p>
      )}
      {list?.repo && !list.api && (
        <p className={styles.notice}>
          {t('noApi')}
        </p>
      )}

      {view.mode === 'thread' ? (
        <IssueThreadView
          key={view.number}
          number={view.number}
          initial={current}
          canReply={!!list?.api}
          onBack={() => setView({ mode: 'list' })}
          onSeen={markSeen}
          onIssue={patchIssue}
        />
      ) : (
        <>
          <div className={s.tabs} role="tablist">
            <button type="button" role="tab" aria-selected={view.mode === 'list'} onClick={() => setView({ mode: 'list' })}>
              {t('tabList')}
            </button>
            <button type="button" role="tab" aria-selected={view.mode === 'new'} onClick={() => setView({ mode: 'new' })}>
              {t('tabNew')}
            </button>
          </div>

          {view.mode === 'new' ? (
            <form
              className={styles.form}
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <Segmented fill label={t('kindLabel')} value={kind} onChange={setKind} options={KINDS.map((k) => ({ value: k, label: t(`kind.${k}`) }))} />
              <Input className="bg-secondary" placeholder={t('subject')} value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={200} />
              <MarkdownEditor placeholder={t('bodyPlaceholder')} value={body} onChange={setBody} />
              {patternContext && (
                <label className={styles.check}>
                  <Checkbox checked={attach} onCheckedChange={(v) => setAttach(v === true)} /> {t('attach')}
                </label>
              )}
              {err && <p className={styles.error}>{err}</p>}
              <div className={styles.actions}>
                <Button variant="outline" type="button" onClick={() => setView({ mode: 'list' })}>
                  {tc('cancel')}
                </Button>
                <Button type="submit" disabled={busy || !list?.repo || title.trim().length < 2}>
                  {busy ? t('submitting') : t('submit')}
                </Button>
              </div>
            </form>
          ) : (
            <div className={s.listBox}>
              {!list && (
                <div className={s.loading}>
                  <StitchLoader size={56} label={t('loading')} />
                </div>
              )}
              {(list?.error || (err && view.mode === 'list')) && <p className={styles.error}>{list?.error ?? err}</p>}
              {list && !list.error && issues.length > 0 && (
                // GitHub 이슈 목록처럼 «진행 중 · 해결됨 · 전체» 거르기 (12-15 형진님)
                <div className={s.filters} role="group" aria-label={t('filterLabel')}>
                  {INQUIRY_FILTERS.map((f) => {
                    const inGroup = issues.filter((i) => matchesFilter(i, f.value));
                    // 새 답변 점은 문의마다 한 번만 — 지금 목록에 보이는 문의는 그 줄에, 안 보이는 문의만 그 거르기에.
                    // «전체» 는 다른 두 거르기를 합친 것이라 점을 달지 않는다
                    const hasNew = f.value !== 'all' && inGroup.some((i) => hasNewReply(i, seen[i.number]) && !matchesFilter(i, filter));
                    return (
                      <button key={f.value} type="button" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}>
                        {t(`filter.${f.value}`)} <span className={s.filterCount}>{inGroup.length}</span>
                        {hasNew && <span className={s.dot} aria-label={t('newReplyIn')} />}
                      </button>
                    );
                  })}
                </div>
              )}
              {list && !list.error && shown.length === 0 && (
                <InquiryEmpty
                  counts={issues.length ? { active: issues.filter((i) => matchesFilter(i, 'active')).length, closed: issues.filter((i) => matchesFilter(i, 'closed')).length } : null}
                  filter={filter}
                  kinds={KINDS}
                  canAttach={!!patternContext}
                  onKind={(k) => {
                    setKind(k);
                    if (k === 'pattern') setAttach(true);
                    setView({ mode: 'new' });
                  }}
                  onFilter={setFilter}
                />
              )}
              <ul className={s.list}>
                {shown.map((i) => (
                  <li key={i.number}>
                    <button type="button" className={s.item} onClick={() => setView({ mode: 'thread', number: i.number })}>
                      <span className={`${s.badge} ${s[i.status]}`}>{t(`status.${i.status}`)}</span>
                      <span className={s.itemMain}>
                        <span className={s.itemTitle}>
                          <span className={s.itemTitleText}>{i.title}</span>
                          {hasNewReply(i, seen[i.number]) && <span className={s.dot} aria-label={t('newReply')} />}
                        </span>
                        <small>
                          {t('itemMeta', { number: i.number, date: shortDate(i.createdAt, locale), comments: i.comments })}
                        </small>
                      </span>
                      <span className={s.chev} aria-hidden>
                        ›
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className={s.foot}>
                <span className={s.legend}>
                  <span className={s.dot} aria-hidden /> {t('newReply')}
                </span>
                <span className={s.footTools}>
                  <Button variant="ghost" size="sm" type="button" onClick={reload} disabled={loading} data-tip={t('reloadTip')}>
                    {loading ? t('reloading') : t('reload')}
                  </Button>
                  {list?.repo && (
                    <a href={`https://github.com/${list.repo}/issues`} target="_blank" rel="noreferrer">
                      {t('viewAll')}
                    </a>
                  )}
                </span>
              </div>
            </div>
          )}
        </>
      )}
    </Dialog>
  );
}
