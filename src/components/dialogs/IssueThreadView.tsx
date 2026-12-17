'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { StitchLoader } from '@/components/feedback/StitchLoader';
import { api, type IssueSummary, type IssueThread, type ThreadPost } from '@/lib/client/api';
import { useLocale, useTranslations } from 'next-intl';
import styles from './Dialog.module.css';
import s from './Inquiry.module.css';
import { CopyPre } from './CopyPre';
import { MarkdownEditor } from './MarkdownEditor';
import { MarkdownText } from './MarkdownText';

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

const when = (iso: string, locale: string) =>
  new Date(iso).toLocaleString(locale, { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

function Post({ post, first }: { post: ThreadPost; first?: boolean }) {
  const mine = post.fromApp;
  const t = useTranslations('inquiry');
  const locale = useLocale();
  return (
    <div className={`${s.msg} ${mine ? s.me : s.dev}`}>
      <div className={s.who}>
        {mine ? t('me') : <b>{t('dev')}</b>} · {when(post.createdAt, locale)}
        {first && <span className={s.tag}>{t('firstTag')}</span>}
      </div>
      <div className={s.bubble}>
        {post.text && <MarkdownText text={post.text} />}
        {post.attachments.map((a, i) => (
          <details key={i} className={s.attach}>
            <summary>{a.summary}</summary>
            <CopyPre text={a.code} />
          </details>
        ))}
      </div>
    </div>
  );
}

/** 문의 하나를 대화처럼 — 아래에서 바로 답글 (12-15 형진님 목업) */
export function IssueThreadView({ number, initial, canReply, onBack, onSeen, onIssue }: Props) {
  const t = useTranslations('inquiry');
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
          {t('back')}
        </button>
        <span className={s.threadTitle}>{issue?.title ?? t('fallbackTitle', { number })}</span>
        {issue && <span className={`${s.badge} ${s[issue.status]}`}>{t(`status.${issue.status}`)}</span>}
      </div>

      <div className={s.thread}>
        {!thread && !err && (
          <div className={s.loading}>
            <StitchLoader size={56} label={t('loading')} />
          </div>
        )}
        {thread && (
          <>
            <Post post={thread.first} first />
            {thread.comments.map((c) => (
              <Post key={c.id} post={c} />
            ))}
            {thread.comments.length === 0 && <p className={s.waitNote}>{t('noReplyYet')}</p>}
          </>
        )}
        <div ref={endRef} />
      </div>

      {err && <p className={styles.error}>{err}</p>}

      {thread &&
        (closed ? (
          <p className={s.closedNote}>{t('closedNote')}</p>
        ) : canReply ? (
          <form
            className={s.compose}
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <MarkdownEditor
              compact
              placeholder={t('replyPlaceholder')}
              value={text}
              maxLength={10_000}
              onChange={setText}
              onSubmit={() => void send()}
            />
            <Button type="submit" disabled={busy || !text.trim()}>
              {busy ? t('sending') : t('send')}
            </Button>
          </form>
        ) : null)}

      <div className={s.foot}>
        <span>{!closed && canReply ? t('sendHint') : ''}</span>
        {issue?.url && (
          <a href={issue.url} target="_blank" rel="noreferrer">
            {t('viewOnGithub')}
          </a>
        )}
      </div>
    </div>
  );
}
