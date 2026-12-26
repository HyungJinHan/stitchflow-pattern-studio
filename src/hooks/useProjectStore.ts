'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError, type AppConfig, type ProjectSummary } from '@/lib/client/api';
import { defaultProjectData } from '@/lib/crochet/presets';
import { alignRingStarts, applyPartPatch } from '@/lib/crochet/ringStart';
import type { Part, Project, ProjectData } from '@/lib/crochet/types';
import { usedCustomSymbols } from '@/lib/crochet/custom';
import { reloadSymbols } from '@/hooks/useCustomSymbols';
import { oneAtATime } from '@/lib/client/oneAtATime';
import { hasChanges } from '@/lib/client/unsaved';
import { useTranslations } from 'next-intl';

/** offline: 저장을 눌렀지만 인터넷이 끊겨 미뤄 둔 상태 — 다시 연결되면 저장한다 */
export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error' | 'offline';

type Patch = { title?: string; data?: ProjectData };

/**
 * 편집 화면(/projects/[id])의 작품 상태 + 서버 저장.
 * 편집은 즉시 화면(로컬 상태)에만 반영하고, **«저장»(또는 Ctrl/⌘+S)을 눌러야 서버에 저장한다** (12-14 형진님).
 * 자동 저장은 하지 않는다 — 바꿔 본 내용을 «되돌리기»나 새로고침으로 버릴 수 있게.
 * 저장 안 된 내용이 있으면 dirty 가 true 이고, 화면을 떠날 때 묻는다 (Studio 쪽).
 */
export function useProjectStore(projectIdParam: string) {
  const t = useTranslations('studio');
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [error, setError] = useState<string | null>(null);
  /** 처음 불러오기에서 작품이 없었는지 (404) */
  const [notFound, setNotFound] = useState(false);
  /** 처음 불러오기 다시 시도 횟수 — 바뀌면 다시 불러온다 */
  const [attempt, setAttempt] = useState(0);

  /** 저장 안 된 바뀐 부분 */
  const pending = useRef<Patch | null>(null);
  /** 서버에 마지막으로 저장된 제목 · 도안 («되돌리기» 기준) */
  const saved = useRef<{ title: string; data: ProjectData } | null>(null);
  /** 저장을 눌렀지만 끊겨서 미뤄 둔 상태 — 다시 연결되면 저장 */
  const waitOnline = useRef(false);
  const projectId = useRef<string | null>(null);
  /** 저장 안 된 내용이 있는가 */
  const [dirty, setDirty] = useState(false);

  const refreshList = useCallback(async () => setProjects(await api.listProjects()), []);

  /** 저장 안 된 내용을 서버에 저장한다. 저장했거나 저장할 것이 없으면 true */
  const saveNow = useCallback(async (): Promise<boolean> => {
    const id = projectId.current;
    const patch = pending.current;
    if (!id || !patch) return true;
    pending.current = null;
    setSaveState('saving');
    try {
      // 이 작품에 쓴 내 기호를 함께 저장한다 (목록에서 지워도 도식이 깨지지 않게)
      const symbols = patch.data ? usedCustomSymbols(patch.data) : [];
      const send = patch.data ? { ...patch, data: { ...patch.data, symbols: symbols.length ? symbols : undefined } } : patch;
      const res = await api.updateProject(id, send);
      if (patch.data) void reloadSymbols();
      waitOnline.current = false;
      if (saved.current) saved.current = { title: res.title, data: patch.data ?? saved.current.data };
      // 열어 둔 사이 공방 관리에서 이름을 고쳤으면 새 이름으로 맞춘다
      const typing = pending.current as Patch | null;
      if (patch.title === undefined && typing?.title === undefined) setProject((p) => (p && p.title !== res.title ? { ...p, title: res.title } : p));
      const more = pending.current !== null;
      setSaveState(more ? 'dirty' : 'saved');
      setDirty(more);
      setProjects((list) => list.map((p) => (p.id === id ? { ...p, title: res.title, updatedAt: res.updatedAt } : p)));
      return true;
    } catch (e) {
      pending.current = { ...patch, ...(pending.current ?? {}) };
      if (!navigator.onLine) {
        // 끊긴 동안은 오류가 아니라 «연결되면 저장» — 화면 위 띠가 안내한다
        waitOnline.current = true;
        setSaveState('offline');
        return false;
      }
      setSaveState('error');
      setError(e instanceof Error ? e.message : String(e));
      return false;
    }
  }, []);
  /** 저장 요청은 한 번에 하나씩 — 저장 중에 또 누르면 앞의 저장이 끝난 뒤 남은 바뀐 부분만 이어서 저장한다 */
  const save = useMemo(() => oneAtATime(saveNow), [saveNow]);

  /** 바뀐 내용을 저장 대기로 표시만 한다 (서버에는 «저장» 때) */
  const markDirty = useCallback((patch: Patch) => {
    const next = { ...pending.current, ...patch };
    if (saved.current && !hasChanges(saved.current, next)) {
      // 보기만 바꿨거나(파츠 고르기) 원래대로 돌려놓았다 → 저장할 것 없음
      pending.current = null;
      waitOnline.current = false;
      setSaveState((s) => (s === 'dirty' || s === 'offline' || s === 'error' ? 'idle' : s));
      setDirty(false);
      return;
    }
    pending.current = next;
    setSaveState('dirty');
    setDirty(true);
  }, []);

  /** 마지막으로 저장한 제목 · 도안으로 되돌린다 (완성 사진은 그대로) */
  const revert = useCallback(() => {
    const s0 = saved.current;
    if (!s0) return;
    pending.current = null;
    waitOnline.current = false;
    setProject((p) => (p ? { ...p, title: s0.title, data: s0.data } : p));
    setSaveState('idle');
    setDirty(false);
  }, []);

  /** 새 작품을 만들고 돌려준다 — 호출한 쪽이 그 주소로 이동한다 */
  const create = useCallback(async (title = t('newProject')) => api.createProject(title, defaultProjectData()), [t]);

  /** 작품 삭제 — 지금 보고 있는 작품이면 호출한 쪽이 목록으로 이동한다 */
  const remove = useCallback(
    async (id: string) => {
      if (id === projectId.current) {
        pending.current = null;
        setDirty(false);
      }
      await api.deleteProject(id);
      await refreshList();
    },
    [refreshList],
  );

  // 최초 로드
  useEffect(() => {
    (async () => {
      try {
        const [cfg, p, list] = await Promise.all([api.config(), api.getProject(projectIdParam), api.listProjects()]);
        setConfig(cfg);
        projectId.current = p.id;
        // 예전 작품: 매직링인데 빼뜨기로 닫던 원형은 «시작: 원형뜨기» 로 맞춰 둔다 (모양은 그대로, 문의 #39)
        const data = alignRingStarts(p.data);
        saved.current = { title: p.title, data };
        setProject(data === p.data ? p : { ...p, data });
        setProjects(list);
      } catch (e) {
        const missing = e instanceof ApiError && e.status === 404;
        setNotFound(missing);
        setError(missing ? t('projectMissing') : e instanceof Error ? e.message : String(e));
      }
    })();
  }, [projectIdParam, attempt]);

  // 저장을 눌렀는데 끊겨 있었다면, 다시 연결될 때 저장한다
  useEffect(() => {
    const onOnline = () => {
      if (waitOnline.current && pending.current) void save();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [save]);

  // 저장 안 된 채로 새로고침 · 창 닫기 → 브라우저가 «나가시겠어요?» 를 묻는다
  // (state 가 아니라 ref 를 본다 — «저장하지 않고 이동» 직후 바로 떠날 때 다시 묻지 않게)
  useEffect(() => {
    const onBefore = (e: BeforeUnloadEvent) => {
      if (!pending.current) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBefore);
    return () => window.removeEventListener('beforeunload', onBefore);
  }, []);

  const setTitle = useCallback(
    (title: string) => {
      setProject((p) => (p ? { ...p, title } : p));
      if (title.trim()) markDirty({ title: title.trim() });
    },
    [markDirty],
  );

  const setData = useCallback(
    (fn: (d: ProjectData) => ProjectData) => {
      setProject((p) => {
        if (!p) return p;
        const data = fn(p.data);
        markDirty({ data });
        return { ...p, data };
      });
    },
    [markDirty],
  );

  const updatePart = useCallback(
    (id: string, patch: Partial<Part>) =>
      setData((d) => ({ ...d, parts: d.parts.map((p) => (p.id === id ? applyPartPatch(p, patch) : p)) })),
    [setData],
  );

  return {
    config,
    projects,
    project,
    saveState,
    /** 저장 안 된 내용이 있는가 (화면 표시용) */
    dirty,
    /** 저장 안 된 내용이 있는가 (지금 이 순간 — 이동 직전 판단용) */
    isDirty: () => pending.current !== null,
    error,
    notFound,
    /** 처음 불러오기를 다시 시도 */
    retryLoad: () => {
      setError(null);
      setNotFound(false);
      setAttempt((n) => n + 1);
    },
    clearError: () => setError(null),
    setProject,
    create,
    remove,
    save,
    revert,
    setTitle,
    setData,
    updatePart,
  };
}
