'use client';

import { useConfirm } from '@/components/ui/confirm';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { useOnline } from '@/hooks/useOnline';
import { projectFromTemplate, type ProjectTemplate } from '@/lib/crochet/templates';
import { api, type AppConfig, type Me, type ProjectSummary } from '@/lib/client/api';

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** 작품 목록 화면의 데이터: 목록 · 설정 · 로그인 정보, 새 작품 · 삭제 */
export function useGallery() {
  const router = useRouter();
  const t = useTranslations('gallery');
  const tc = useTranslations('common');
  const confirm = useConfirm();
  const online = useOnline();
  const [items, setItems] = useState<ProjectSummary[] | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  /** 새 작품 · 삭제 같은 동작의 오류 (목록 위 한 줄) */
  const [error, setError] = useState<string | null>(null);
  /** 목록 자체를 못 불러온 오류 (목록 자리에 오류 화면) */
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadList = useCallback(() => {
    setLoadError(null);
    api.listProjects().then(setItems, (e) => setLoadError(message(e)));
  }, []);

  useEffect(() => {
    loadList();
    api.config().then(setConfig, () => undefined);
    api.me().then(setMe, () => undefined);
  }, [loadList]);

  // 인터넷이 끊겨 못 불러왔다면, 다시 연결될 때 저절로 다시 불러온다
  useEffect(() => {
    if (online && loadError && !items) loadList();
  }, [online]);

  /** 새 작품 — 고른 첫 도안 바탕(파츠 묶음)으로 만든다 */
  const create = async (template: ProjectTemplate['key'] = 'doll') => {
    setBusy(true);
    try {
      const p = await api.createProject(t('newTitle'), projectFromTemplate(template));
      router.push(`/projects/${p.id}`);
    } catch (e) {
      setError(message(e));
      setBusy(false);
    }
  };

  const remove = async (p: ProjectSummary) => {
    const ok = await confirm({
      title: t('deleteTitle', { title: p.title }),
      description: t('deleteDesc'),
      action: tc('delete'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.deleteProject(p.id);
      setItems((list) => list?.filter((x) => x.id !== p.id) ?? null);
    } catch (e) {
      setError(message(e));
    }
  };

  return { items, config, me, online, error, loadError, busy, loadList, create, remove };
}
