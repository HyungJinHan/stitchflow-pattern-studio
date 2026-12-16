'use client';

import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm';
import { PRESETS, SHAPE_LABEL } from '@/lib/crochet/presets';
import type { JoinMode, Part, Shape } from '@/lib/crochet/types';
import styles from './Panel.module.css';

interface Props {
  parts: Part[];
  activeId: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
  onChange: (id: string, patch: Partial<Part>) => void;
  onPreset: (key: string) => void;
}

export function PartsPanel({ parts, activeId, onSelect, onAdd, onRemove, onChange, onPreset }: Props) {
  const confirm = useConfirm();
  const part = parts.find((p) => p.id === activeId) ?? parts[0];

  return (
    <>
      <section className={styles.section}>
        <div className={styles.sectionTitle}>
          <span>작품 파츠</span>
          <Button variant="outline" size="sm" type="button" onClick={onAdd}>
            + 파츠
          </Button>
        </div>
        <PartTabs parts={parts} activeId={part.id} onSelect={onSelect} />
        <div className={styles.row}>
          <Input
            className="h-7 flex-1 bg-secondary text-xs"
            value={part.name}
            placeholder="파츠 이름"
            maxLength={60}
            onChange={(e) => onChange(part.id, { name: e.target.value })}
          />
          <label className={styles.qty}>
            수량
            <Input
              className="h-7 w-[52px] bg-secondary px-1 text-center text-xs"
              type="number"
              min={1}
              max={99}
              value={part.qty}
              onChange={(e) => onChange(part.id, { qty: Math.max(1, Math.min(99, Number(e.target.value) || 1)) })}
            />
          </label>
          {/* 꺼진 버튼은 마우스 이벤트를 받지 않아 감싼 span 에 말풍선을 단다 */}
          <span className="inline-flex" data-tip={parts.length <= 1 ? '파츠가 하나뿐이라 지울 수 없어요' : '파츠 삭제'}>
          <Button variant="ghost" size="sm"
            type="button"
            disabled={parts.length <= 1}
            onClick={async () => {
              const ok = await confirm({
                title: `'${part.name}' 파츠를 삭제할까요?`,
                description: '이 파츠의 도안이 지워집니다. 저장하기 전이면 «되돌리기»로 되살릴 수 있어요.',
                action: '삭제',
                destructive: true,
              });
              if (ok) onRemove(part.id);
            }}
          >
            삭제
          </Button>
          </span>
        </div>
        <div className={styles.row}>
          <label className={styles.field}>
            모양
            <Select value={part.shape} onValueChange={(v) => onChange(part.id, { shape: v as Shape })}>
              <SelectTrigger size="sm" className="w-full bg-secondary text-xs text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(SHAPE_LABEL) as Shape[]).map((s) => (
                  <SelectItem key={s} value={s}>
                    {SHAPE_LABEL[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className={styles.field}>
            단 마무리
            <Select
              value={part.join}
              disabled={part.shape === 'flat'}
              onValueChange={(v) => onChange(part.id, { join: v as JoinMode })}
            >
              <SelectTrigger size="sm" className="w-full bg-secondary text-xs text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="joined">빼뜨기로 닫기</SelectItem>
                <SelectItem value="spiral">나선뜨기</SelectItem>
              </SelectContent>
            </Select>
          </label>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionTitle}>
          <span>빠른 시작 프리셋</span>
        </div>
        <div className={styles.presets}>
          {Object.entries(PRESETS).map(([key, p]) => (
            <button key={key} type="button" className={styles.preset} onClick={() => onPreset(key)}>
              {p.label}
            </button>
          ))}
        </div>
      </section>
    </>
  );
}

/** 파츠 탭 — 작품 파츠 칸과 «크게 쓰기» 화면에서 같이 쓴다 */
export function PartTabs({ parts, activeId, onSelect, label }: { parts: Part[]; activeId: string; onSelect: (id: string) => void; label?: string }) {
  return (
    <div className={styles.tabs} role="group" aria-label={label ?? '파츠 고르기'}>
      {parts.map((p) => (
        <button
          key={p.id}
          type="button"
          className={`${styles.tab} ${p.id === activeId ? styles.tabActive : ''}`}
          aria-pressed={p.id === activeId}
          onClick={() => onSelect(p.id)}
        >
          {p.name || '이름 없음'} <small>×{p.qty}</small>
        </button>
      ))}
    </div>
  );
}
