'use client';

import { useRef, useState } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import styles from './Panel.module.css';

/**
 * 서술형 도안 제목 줄의 시작 방법 (예: «원형뜨기 시작 (빼뜨기 마무리)»).
 * 칸이 좁으면 «…» 로 줄이고, 마우스를 올리거나(데스크톱) 누르면(터치) 말풍선으로 전체를 보여 준다.
 * 다 보일 때는 말풍선을 띄우지 않는다.
 */
export function StartBadge({ label }: { label: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);
  const isCut = () => {
    const el = ref.current;
    const c = !!el && el.scrollWidth > el.clientWidth + 1;
    setCut(c);
    return c;
  };

  return (
    <Tooltip open={open} onOpenChange={(o) => setOpen(o && isCut())}>
      <TooltipTrigger asChild>
        <button
          ref={ref}
          type="button"
          className={styles.startBadge}
          data-cut={cut}
          onPointerEnter={isCut}
          onClick={() => setOpen((o) => !o && isCut())}
          aria-label={label}
        >
          {label}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}
