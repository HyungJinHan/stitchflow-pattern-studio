'use client';

import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { api, type IssueSummary } from '@/lib/client/api';
import { hasNewReply, INQUIRY_FILTERS, isInquiryFilter, matchesFilter, STATUS_LABEL, type InquiryFilter } from '@/lib/issues';
import { readInquirySeen, shareInquiryList, writeInquirySeen } from '@/lib/client/inquirySeen';
import type { IssueInput } from '@/lib/schemas';
import { Dialog } from './Dialog';
import { IssueThreadView } from './IssueThreadView';
import { MarkdownEditor } from './MarkdownEditor';
import { StitchLoader } from '@/components/feedback/StitchLoader';
import styles from './Dialog.module.css';
import s from './Inquiry.module.css';

interface Props {
  open: boolean;
  onClose: () => void;
  /** "현재 도안 첨부" 시 본문에 들어갈 내용 */
  patternContext: string;
  onDone: (msg: string) => void;
}

const KINDS: { value: IssueInput['kind']; label: string }[] = [
  { value: 'question', label: '문의' },
  { value: 'bug', label: '버그' },
  { value: 'feature', label: '기능 요청' },
  { value: 'pattern', label: '도안' },
];

type View = { mode: 'list' } | { mode: 'new' } | { mode: 'thread'; number: number };
type List = { repo: string | null; api: boolean; issues: IssueSummary[]; error: string | null };

/** 고른 거르기는 문의 창을 닫았다 열어도 유지한다 */
const FILTER_KEY = 'stitchflow:inquiryFilter';
function readFilter(): InquiryFilter {
  try {
    const v = localStorage.getItem(FILTER_KEY);
    return isInquiryFilter(v) ? v : 'active';
  } catch {
    return 'active';
  }
}

export const shortDate = (iso: string) => new Date(iso).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });

/**
 * 문의 창 (12-15 형진님 목업)
 *  - «문의 목록 | 새 문의 쓰기» 탭
 *  - 목록: 상태(답변 대기 · 답변 있음 · 해결됨) + 새 답변 점, 누르면 앱 안에서 대화로 열림
 *  - 상세: 대화처럼 보고 아래에서 바로 답글 (GitHub 계정 없이)
 */
export function IssueDialog({ open, onClose, patternContext, onDone }: Props) {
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
    try {
      localStorage.setItem(FILTER_KEY, f);
    } catch {
      /* 저장 못 해도 이번 창에서는 동작 */
    }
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
        onDone('GitHub 새 이슈 페이지를 열었습니다. 내용 확인 후 Submit 을 눌러 주세요.');
      } else {
        onDone(`문의 #${res.issue.number} 이 등록되었습니다.`);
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
    <Dialog open={open} onClose={onClose} title="문의" medium>
      {!list?.repo && list && (
        <p className={styles.notice}>
          GITHUB_REPO 환경변수가 없습니다. <code>.env.local</code> 에 <code>GITHUB_REPO=owner/repo</code> 를 넣어 주세요.
        </p>
      )}
      {list?.repo && !list.api && (
        <p className={styles.notice}>
          GITHUB_TOKEN 이 없어서 GitHub 새 이슈 페이지를 열어 드리는 방식으로 동작합니다. 앱에서 답글은 달 수 없어요.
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
              문의 목록
            </button>
            <button type="button" role="tab" aria-selected={view.mode === 'new'} onClick={() => setView({ mode: 'new' })}>
              새 문의 쓰기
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
              <div className={styles.segment}>
                {KINDS.map((k) => (
                  <button key={k.value} type="button" className={kind === k.value ? styles.segOn : ''} onClick={() => setKind(k.value)}>
                    {k.label}
                  </button>
                ))}
              </div>
              <Input className="bg-secondary" placeholder="제목" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={200} />
              <MarkdownEditor placeholder="내용을 적어 주세요 (마크다운 지원)" value={body} onChange={setBody} />
              {patternContext && (
                <label className={styles.check}>
                  <Checkbox checked={attach} onCheckedChange={(v) => setAttach(v === true)} /> 현재 파츠 도안 첨부
                </label>
              )}
              {err && <p className={styles.error}>{err}</p>}
              <div className={styles.actions}>
                <Button variant="outline" type="button" onClick={() => setView({ mode: 'list' })}>
                  취소
                </Button>
                <Button type="submit" disabled={busy || !list?.repo || title.trim().length < 2}>
                  {busy ? '등록 중…' : '문의 등록'}
                </Button>
              </div>
            </form>
          ) : (
            <div className={s.listBox}>
              {!list && (
                <div className={s.loading}>
                  <StitchLoader size={56} label="문의를 불러오는 중…" />
                </div>
              )}
              {(list?.error || (err && view.mode === 'list')) && <p className={styles.error}>{list?.error ?? err}</p>}
              {list && !list.error && issues.length > 0 && (
                // GitHub 이슈 목록처럼 «진행 중 · 해결됨 · 전체» 거르기 (12-15 형진님)
                <div className={s.filters} role="group" aria-label="문의 거르기">
                  {INQUIRY_FILTERS.map((f) => {
                    const inGroup = issues.filter((i) => matchesFilter(i, f.value));
                    // 새 답변 점은 문의마다 한 번만 — 지금 목록에 보이는 문의는 그 줄에, 안 보이는 문의만 그 거르기에.
                    // «전체» 는 다른 두 거르기를 합친 것이라 점을 달지 않는다
                    const hasNew = f.value !== 'all' && inGroup.some((i) => hasNewReply(i, seen[i.number]) && !matchesFilter(i, filter));
                    return (
                      <button key={f.value} type="button" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}>
                        {f.label} <span className={s.filterCount}>{inGroup.length}</span>
                        {hasNew && <span className={s.dot} aria-label="새 답변 있음" />}
                      </button>
                    );
                  })}
                </div>
              )}
              {list && !list.error && shown.length === 0 && (
                <p className={styles.dim}>{INQUIRY_FILTERS.find((f) => f.value === (issues.length ? filter : 'all'))?.empty}</p>
              )}
              <ul className={s.list}>
                {shown.map((i) => (
                  <li key={i.number}>
                    <button type="button" className={s.item} onClick={() => setView({ mode: 'thread', number: i.number })}>
                      <span className={`${s.badge} ${s[i.status]}`}>{STATUS_LABEL[i.status]}</span>
                      <span className={s.itemMain}>
                        <span className={s.itemTitle}>
                          <span className={s.itemTitleText}>{i.title}</span>
                          {hasNewReply(i, seen[i.number]) && <span className={s.dot} aria-label="새 답변" />}
                        </span>
                        <small>
                          #{i.number} · {shortDate(i.createdAt)} · 댓글 {i.comments}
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
                  <span className={s.dot} aria-hidden /> 새 답변
                </span>
                <span className={s.footTools}>
                  <Button variant="ghost" size="sm" type="button" onClick={reload} disabled={loading} data-tip="GitHub 에서 다시 불러오기">
                    {loading ? '불러오는 중…' : '↻ 새로고침'}
                  </Button>
                  {list?.repo && (
                    <a href={`https://github.com/${list.repo}/issues`} target="_blank" rel="noreferrer">
                      GitHub 에서 전체 보기 ↗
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
