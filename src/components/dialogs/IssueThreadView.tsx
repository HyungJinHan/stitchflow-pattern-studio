'use client';

import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { StitchLoader } from '@/components/feedback/StitchLoader';
import { api, type IssueSummary, type IssueThread, type ThreadPost } from '@/lib/client/api';
import { STATUS_LABEL } from '@/lib/issues';
import styles from './Dialog.module.css';
import s from './Inquiry.module.css';

interface Props {
  number: number;
  /** 목록에서 이미 아는 요약 (불러오는 동안 제목 · 상태를 먼저 보여 준다) */
  initial?: IssueSummary;
  /** GITHUB_TOKEN 이 있어야 앱에서 답글을 달 수 있다 */
  canReply: boolean;
  onBack: () => void;
  /** 이 시각까지의 개발자 답변을 봤다 */
  onSeen: (n: number, at: string) => void;
  /** 최신 상태를 목록에 반영 */
  onIssue: (issue: IssueSummary) => void;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

/**
 * 글은 GitHub 처럼 마크다운으로 보여 준다 (표 · 체크박스 · 줄바꿈 그대로).
 * HTML 태그는 그리지 않는다(react-markdown 기본) — «현재 도안» 같은 <details> 첨부는 따로 꺼내 보여 준다.
 */
function Markdown({ text }: { text: string }) {
  return (
    <div className={s.md}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={{ a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noreferrer" /> }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

function Post({ post, first }: { post: ThreadPost; first?: boolean }) {
  const mine = post.fromApp;
  return (
    <div className={`${s.msg} ${mine ? s.me : s.dev}`}>
      <div className={s.who}>
        {mine ? '나' : <b>개발자 답변</b>} · {when(post.createdAt)}
        {first && <span className={s.tag}>처음 문의</span>}
      </div>
      <div className={s.bubble}>
        {post.text && <Markdown text={post.text} />}
        {post.attachments.map((a, i) => (
          <details key={i} className={s.attach}>
            <summary>{a.summary}</summary>
            <pre>{a.code}</pre>
          </details>
        ))}
      </div>
    </div>
  );
}

/** 문의 하나를 대화처럼 — 아래에서 바로 답글 (12-15 형진님 목업) */
export function IssueThreadView({ number, initial, canReply, onBack, onSeen, onIssue }: Props) {
  const [thread, setThread] = useState<IssueThread | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    api
      .getIssue(number)
      .then((t) => {
        if (!alive) return;
        setThread(t);
        onIssue(t.issue);
        onSeen(number, t.issue.lastReplyAt ?? t.issue.createdAt);
      })
      .catch((e) => alive && setErr(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
  }, [number]); // 번호가 바뀔 때만 다시 불러온다

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [thread?.comments.length]);

  const send = async () => {
    const body = text.trim();
    if (!body || busy || !thread) return;
    setBusy(true);
    setErr(null);
    try {
      const post = await api.addComment(number, body);
      const issue: IssueSummary = { ...thread.issue, status: 'waiting', comments: thread.issue.comments + 1 };
      setThread({ ...thread, issue, comments: [...thread.comments, post] });
      onIssue(issue);
      setText('');
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const issue = thread?.issue ?? initial;
  const closed = issue?.state === 'closed';

  return (
    <div className={s.threadBox}>
      <div className={s.threadHead}>
        <button type="button" className={s.back} onClick={onBack}>
          ‹ 목록
        </button>
        <span className={s.threadTitle}>{issue?.title ?? `문의 #${number}`}</span>
        {issue && <span className={`${s.badge} ${s[issue.status]}`}>{STATUS_LABEL[issue.status]}</span>}
      </div>

      <div className={s.thread}>
        {!thread && !err && (
          <div className={s.loading}>
            <StitchLoader size={56} label="문의를 불러오는 중…" />
          </div>
        )}
        {thread && (
          <>
            <Post post={thread.first} first />
            {thread.comments.map((c) => (
              <Post key={c.id} post={c} />
            ))}
            {thread.comments.length === 0 && <p className={s.waitNote}>아직 답변이 없어요. 답변이 달리면 목록에 «답변 있음»으로 보여요.</p>}
          </>
        )}
        <div ref={endRef} />
      </div>

      {err && <p className={styles.error}>{err}</p>}

      {thread &&
        (closed ? (
          <p className={s.closedNote}>✓ 해결된 문의예요 · 더 궁금하면 새 문의를 남겨 주세요</p>
        ) : canReply ? (
          <form
            className={s.compose}
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <Textarea
              className="field-sizing-content max-h-40 min-h-10 resize-none bg-secondary"
              placeholder="답글을 적어 주세요…"
              rows={1}
              value={text}
              maxLength={10_000}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <Button type="submit" disabled={busy || !text.trim()}>
              {busy ? '보내는 중…' : '보내기'}
            </Button>
          </form>
        ) : null)}

      <div className={s.foot}>
        <span>{!closed && canReply ? 'Ctrl + Enter 로 보내기' : ''}</span>
        {issue?.url && (
          <a href={issue.url} target="_blank" rel="noreferrer">
            GitHub 에서 보기 ↗
          </a>
        )}
      </div>
    </div>
  );
}
