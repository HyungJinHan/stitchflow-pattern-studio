'use client';

import { useEffect, useRef, useState } from 'react';
import { api, type IssueSummary } from '@/lib/client/api';
import { onInquiryList, onInquirySeen, readInquirySeen, type SeenMap } from '@/lib/client/inquirySeen';
import { newReplyCount } from '@/lib/issues';

/** 다른 탭에서 돌아왔을 때 다시 확인하는 최소 간격 */
const RECHECK_MS = 5 * 60 * 1000;

/**
 * 도움말 메뉴의 «새 답변» 수 (12-15 형진님 목업).
 * 화면을 열 때 한 번, 다른 탭에서 돌아왔을 때 5분이 지났으면 한 번 문의 목록을 확인한다.
 * 계속 묻지는 않는다 — 몇 분 늦게 보여도 괜찮다.
 * enabled 가 false 면(체험) 묻지 않는다.
 */
export function useInquiryBadge(enabled = true): number {
  const [issues, setIssues] = useState<IssueSummary[]>([]);
  const [seen, setSeen] = useState<SeenMap>({});
  const last = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    setSeen(readInquirySeen());
    const check = () => {
      last.current = Date.now();
      api
        .listIssues()
        .then((r) => setIssues(r.issues))
        .catch(() => {
          /* 확인 못 하면 배지만 안 보인다 */
        });
    };
    check();
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - last.current >= RECHECK_MS) check();
    };
    document.addEventListener('visibilitychange', onVisible);
    const offSeen = onInquirySeen(setSeen);
    const offList = onInquiryList((list) => {
      last.current = Date.now();
      setIssues(list);
    });
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      offSeen();
      offList();
    };
  }, [enabled]);

  return newReplyCount(issues, seen);
}
