'use client';

import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { api, type IssueSummary } from '@/lib/client/api';
import type { IssueInput } from '@/lib/schemas';
import { Dialog } from './Dialog';
import { StitchLoader } from '@/components/feedback/StitchLoader';
import styles from './Dialog.module.css';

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

export function IssueDialog({ open, onClose, patternContext, onDone }: Props) {
  const [kind, setKind] = useState<IssueInput['kind']>('question');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [attach, setAttach] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [list, setList] = useState<{ repo: string | null; api: boolean; issues: IssueSummary[]; error: string | null } | null>(null);

  const [loading, setLoading] = useState(false);
  const reload = () => {
    setLoading(true);
    api
      .listIssues()
      .then(setList)
      .catch((e) => setErr(String(e.message ?? e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!open) return;
    setErr(null);
    reload();
  }, [open]);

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
        onDone(`이슈 #${res.issue.number} 이 등록되었습니다.`);
        setList((l) => (l ? { ...l, issues: [res.issue, ...l.issues] } : l));
      }
      setTitle('');
      setBody('');
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="GitHub 문의 · 이슈 게시판" wide>
      {!list?.repo && list && (
        <p className={styles.notice}>
          GITHUB_REPO 환경변수가 없습니다. <code>.env.local</code> 에 <code>GITHUB_REPO=owner/repo</code> 를 넣어 주세요.
        </p>
      )}
      {list?.repo && !list.api && (
        <p className={styles.notice}>
          GITHUB_TOKEN 이 없어서 GitHub 새 이슈 페이지를 열어 드리는 방식으로 동작합니다.
        </p>
      )}
      <div className={styles.split}>
        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <div className={styles.segment}>
            {KINDS.map((k) => (
              <button
                key={k.value}
                type="button"
                className={kind === k.value ? styles.segOn : ''}
                onClick={() => setKind(k.value)}
              >
                {k.label}
              </button>
            ))}
          </div>
          <Input className="bg-secondary" placeholder="제목" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={200} />
          <Textarea className="field-sizing-fixed min-h-[170px] resize-y bg-secondary" placeholder="내용 (마크다운 지원)" rows={8} value={body} onChange={(e) => setBody(e.target.value)} />
          {patternContext && (
            <label className={styles.check}>
              <Checkbox checked={attach} onCheckedChange={(v) => setAttach(v === true)} /> 현재 파츠 도안 첨부
            </label>
          )}
          {err && <p className={styles.error}>{err}</p>}
          <div className={styles.actions}>
            <Button variant="outline" type="button" onClick={onClose}>
              닫기
            </Button>
            <Button type="submit" disabled={busy || !list?.repo || title.trim().length < 2}>
              {busy ? '등록 중…' : '이슈 등록'}
            </Button>
          </div>
        </form>

        <div className={styles.issueList}>
          <div className={styles.listHead}>
            최근 이슈
            <span className={styles.listTools}>
              <Button variant="ghost" size="sm" type="button" onClick={reload} disabled={loading} title="GitHub 에서 다시 불러오기">
                {loading ? '불러오는 중…' : '↻ 새로고침'}
              </Button>
              {list?.repo && (
                <a href={`https://github.com/${list.repo}/issues`} target="_blank" rel="noreferrer">
                  전체 보기 ↗
                </a>
              )}
            </span>
          </div>
          {!list && (
            <div className={styles.listLoading}>
              <StitchLoader size={56} label="이슈를 불러오는 중…" />
            </div>
          )}
          {list?.error && <p className={styles.error}>{list.error}</p>}
          {list && !list.error && list.issues.length === 0 && <p className={styles.dim}>아직 이슈가 없습니다.</p>}
          <ul>
            {list?.issues.map((i) => (
              <li key={i.number}>
                <a href={i.url} target="_blank" rel="noreferrer">
                  <span className={i.state === 'open' ? styles.open : styles.closed}>{i.state === 'open' ? '열림' : '닫힘'}</span>
                  #{i.number} {i.title}
                </a>
                <small>
                  {new Date(i.createdAt).toLocaleDateString('ko-KR')} · 댓글 {i.comments}
                </small>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Dialog>
  );
}
