'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError, type AppConfig, type ProjectSummary } from '@/lib/client/api';
import { defaultProjectData } from '@/lib/crochet/presets';
import type { Part, Project, ProjectData } from '@/lib/crochet/types';

/** offline: 인터넷이 끊겨 저장을 미뤄 둔 상태 — 다시 연결되면 저장한다 */
export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error' | 'offline';

const AUTOSAVE_MS = 800;

/**
 * 편집 화면(/projects/[id])의 작품 상태 + 서버 자동 저장.
 * 편집은 즉시 로컬 상태에 반영하고, 800ms 동안 입력이 없으면 서버에 저장한다.
 * 다른 작품으로 옮길 때는 flush() 후 주소를 바꾼다 (페이지가 작품마다 새로 마운트됨).
 */
export function useProjectStore(projectIdParam: string) {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [error, setError] = useState<string | null>(null);
  /** 처음 불러오기에서 작품이 없었는지 (404) */
  const [notFound, setNotFound] = useState(false);
  /** 처음 불러오기 다시 시도 횟수 — 바뀌면 다시 불러온다 */
  const [attempt, setAttempt] = useState(0);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<{ title?: string; data?: ProjectData } | null>(null);
  const projectId = useRef<string | null>(null);

  const refreshList = useCallback(async () => setProjects(await api.listProjects()), []);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const id = projectId.current;
    const patch = pending.current;
    if (!id || !patch) return;
    pending.current = null;
    setSaveState('saving');
    try {
      const saved = await api.updateProject(id, patch);
      setSaveState(pending.current ? 'dirty' : 'saved');
      setProjects((list) =>
        list.map((p) => (p.id === id ? { ...p, title: saved.title, updatedAt: saved.updatedAt } : p)),
      );
    } catch (e) {
      pending.current = { ...patch, ...(pending.current ?? {}) };
      if (!navigator.onLine) {
        // 끊긴 동안은 오류가 아니라 «연결되면 저장» — 화면 위 띠가 안내한다
        setSaveState('offline');
        return;
      }
      setSaveState('error');
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  const schedule = useCallback(
    (patch: { title?: string; data?: ProjectData }) => {
      pending.current = { ...pending.current, ...patch };
      setSaveState('dirty');
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, AUTOSAVE_MS);
    },
    [flush],
  );

  /** 새 작품을 만들고 돌려준다 — 호출한 쪽이 그 주소로 이동한다 */
  const create = useCallback(
    async (title = '새 작품') => {
      await flush();
      return api.createProject(title, defaultProjectData());
    },
    [flush],
  );

  /** 작품 삭제 — 지금 보고 있는 작품이면 호출한 쪽이 목록으로 이동한다 */
  const remove = useCallback(
    async (id: string) => {
      if (id === projectId.current) {
        if (timer.current) clearTimeout(timer.current);
        pending.current = null;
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
        setProject(p);
        setProjects(list);
      } catch (e) {
        const missing = e instanceof ApiError && e.status === 404;
        setNotFound(missing);
        setError(missing ? '작품을 찾을 수 없습니다. 삭제되었을 수 있습니다.' : e instanceof Error ? e.message : String(e));
      }
    })();
  }, [projectIdParam, attempt]);

  // 다시 연결되면 미뤄 둔 저장을 한다
  useEffect(() => {
    const onOnline = () => {
      if (pending.current) void flush();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [flush]);

  // 탭을 닫기 전 저장
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flush();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [flush]);

  const setTitle = useCallback(
    (title: string) => {
      setProject((p) => (p ? { ...p, title } : p));
      if (title.trim()) schedule({ title: title.trim() });
    },
    [schedule],
  );

  const setData = useCallback(
    (fn: (d: ProjectData) => ProjectData) => {
      setProject((p) => {
        if (!p) return p;
        const data = fn(p.data);
        schedule({ data });
        return { ...p, data };
      });
    },
    [schedule],
  );

  const updatePart = useCallback(
    (id: string, patch: Partial<Part>) =>
      setData((d) => ({ ...d, parts: d.parts.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
    [setData],
  );

  return {
    config,
    projects,
    project,
    saveState,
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
    flush,
    setTitle,
    setData,
    updatePart,
  };
}
