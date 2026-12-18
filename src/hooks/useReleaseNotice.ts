'use client';

import { useCallback, useEffect, useState } from 'react';
import { noticeFor, SEEN_KEY, shouldToast, TOASTED_KEY, type Notice } from '@/lib/client/releaseNotice';
import { LATEST_RELEASE } from '@/lib/releases';
import { readStored, writeStored } from '@/lib/client/storage';

// 시크릿 창 등 저장이 막히면 다음에도 다시 알려 줄 뿐
const readSeen = () => readStored(SEEN_KEY);
const markSeen = () => writeStored(SEEN_KEY, LATEST_RELEASE.version);

/**
 * «새 소식» 창 열림 + 업데이트 후 첫 접속 공지.
 * 기능 버전이면 처음 들어왔을 때 창을 띄우고, 수정 버전이면 도움말 버튼에 점(unseen) + 위 가운데 토스트 한 번(toast).
 * 창을 열면(자동이든 메뉴든 토스트의 «자세히»든) 본 것으로 남긴다.
 */
export function useReleaseNotice() {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<Notice>('none');
  const [toast, setToast] = useState(false);

  useEffect(() => {
    const n = noticeFor(readSeen(), LATEST_RELEASE.version);
    if (n === 'dialog') {
      markSeen();
      setOpen(true);
      return;
    }
    setNotice(n);
    if (shouldToast(n, readStored(TOASTED_KEY), LATEST_RELEASE.version)) {
      writeStored(TOASTED_KEY, LATEST_RELEASE.version);
      setToast(true);
    }
  }, []);

  const show = useCallback(() => {
    markSeen();
    setNotice('none');
    setToast(false);
    setOpen(true);
  }, []);
  const close = useCallback(() => setOpen(false), []);
  const dismissToast = useCallback(() => setToast(false), []);

  return { open, show, close, unseen: notice === 'dot', toast, dismissToast };
}
