'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type AppConfig, type ProjectSummary } from '@/lib/client/api';
import { defaultProjectData } from '@/lib/crochet/presets';
import type { Part, Project, ProjectData } from '@/lib/crochet/types';

export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

const LAST_KEY = 'stitchflow:lastProject';
const AUTOSAVE_MS = 800;

/**
 * 작품(프로젝트) 상태 + 서버 자동 저장.
 * 편집은 즉시 로컬 상태에 반영하고, 800ms 동안 입력이 없으면 서버에 저장한다.
 */
export function useProjectStore() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [error, setError] = useState<string | null>(null);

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

  const open = useCallback(
    async (id: string) => {
      await flush();
      const p = await api.getProject(id);
      projectId.current = p.id;
      setProject(p);
      setSaveState('idle');
      localStorage.setItem(LAST_KEY, p.id);
    },
    [flush],
  );

  const create = useCallback(
    async (title = '새 작품') => {
      await flush();
      const p = await api.createProject(title, defaultProjectData());
      projectId.current = p.id;
      setProject(p);
      localStorage.setItem(LAST_KEY, p.id);
      await refreshList();
      return p;
    },
    [flush, refreshList],
  );

  const remove = useCallback(
    async (id: string) => {
      await api.deleteProject(id);
      const list = await api.listProjects();
      setProjects(list);
      if (projectId.current === id) {
        if (list[0]) await open(list[0].id);
        else await create();
      }
    },
    [open, create],
  );

  // 최초 로드
  useEffect(() => {
    (async () => {
      try {
        setConfig(await api.config());
        const list = await api.listProjects();
        setProjects(list);
        const last = localStorage.getItem(LAST_KEY);
        const target = list.find((p) => p.id === last) ?? list[0];
        if (target) await open(target.id);
        else await create('아기 곰돌이 인형');
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    clearError: () => setError(null),
    setProject,
    open,
    create,
    remove,
    flush,
    setTitle,
    setData,
    updatePart,
  };
}
