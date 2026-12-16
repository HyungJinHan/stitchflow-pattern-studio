'use client';

import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { STITCHES } from '@/lib/crochet/stitches';
import type { StitchId } from '@/lib/crochet/types';
import styles from './Studio.module.css';

interface Props {
  useYarn: boolean;
  onUseYarn: (v: boolean) => void;
  yarn: string;
  onYarn: (v: string) => void;
  hasColors: boolean;
  onClearColors: () => void;
  showSlip: boolean;
  onShowSlip: (v: boolean) => void;
  zoom: number;
  onZoom: (fn: (z: number) => number) => void;
  tool: StitchId | null;
  onClearTool: () => void;
}

/** 도안 위 도구 줄: 실 색상 · 빼뜨기 표시 · 확대 (보기 설정) */
export function ChartToolbar(p: Props) {
  return (
    <div className={styles.toolbar}>
      <div className={styles.group}>
        <label className={styles.yarn} data-tip="켜면 칠하기 모드가 돼요. 코를 누르면 기호는 그대로 두고 색만 칠해요">
          <Checkbox checked={p.useYarn} onCheckedChange={(v) => p.onUseYarn(v === true)} />
          실 색상
          <input type="color" value={p.yarn} onChange={(e) => p.onYarn(e.target.value)} />
        </label>
        <Button variant="outline" size="sm" onClick={p.onClearColors} disabled={!p.hasColors}>
          색 지우기
        </Button>
        <label className={styles.yarn} data-tip="단 끝 빼뜨기(●)를 도안에 그릴지 정해요. 저장 · 출력에도 똑같이 적용돼요">
          <Checkbox checked={p.showSlip} onCheckedChange={(v) => p.onShowSlip(v === true)} />
          빼뜨기 표시
        </label>
        <span className={styles.sep} />
        <span className={styles.zoomGroup}>
          <Button variant="outline" size="sm" onClick={() => p.onZoom((z) => Math.max(0.5, +(z - 0.2).toFixed(1)))} aria-label="축소">
            −
          </Button>
          <span className={styles.zoom}>{Math.round(p.zoom * 100)}%</span>
          <Button variant="outline" size="sm" onClick={() => p.onZoom((z) => Math.min(4, +(z + 0.2).toFixed(1)))} aria-label="확대">
            +
          </Button>
        </span>
      </div>
      <div className={styles.help}>
        {p.tool ? (
          <>
            <b>{STITCHES[p.tool].name}</b> 선택됨: 코를 누르면 교체, <b>+</b> 는 끼워넣기, 점선은 새 단{' '}
            <Button variant="ghost" size="sm" onClick={p.onClearTool}>
              선택 해제
            </Button>
          </>
        ) : p.useYarn ? (
          <>
            <b>🖌 칠하기</b>: 코를 누르거나 끌면 색칠 · 단 번호: 그 단 전체 · <kbd>Alt</kbd>(⌥)+클릭: 같은 기호 모두 · <kbd>Shift</kbd>+클릭: 앞에 누른 코부터 여기까지 · 같은 색을 다시 누르면 지우기
          </>
        ) : (
          <>기호를 끌어다 코 위(교체)·코 사이 +(끼워넣기)·바깥 점선(새 단)에 놓기 · 클릭: 기호 순환 · 우클릭: 삭제</>
        )}
      </div>
    </div>
  );
}
