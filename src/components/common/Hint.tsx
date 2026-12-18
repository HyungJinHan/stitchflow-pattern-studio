'use client';

import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Keys } from './Keys';

interface Props {
  /** 말풍선 글 */
  label: ReactNode;
  /** 단축키, 예: ['Ctrl', 'S'] — 글 뒤에 키 상자로 */
  shortcut?: string[];
  /**
   * 단축키가 여러 가지일 때: 이름 아래 줄마다 «키보드 [Ctrl] + [+]» 처럼.
   * 키는 단축키 창처럼 상자에 넣어 이음표 + 와 키 + 가 헷갈리지 않게 한다 (12-18 형진님)
   */
  ways?: { how: string; keys: string[] }[];
  /** 꺼진(disabled) 버튼은 마우스 이벤트를 받지 않아 span 으로 감싸서 띄운다 */
  wrap?: boolean;
  /**
   * 메뉴 버튼용: 메뉴가 열려 있는 동안은 숨기고, 닫히며 포커스가 버튼으로 돌아올 때
   * 말풍선이 다시 튀어나오지 않게 잠깐 막는다.
   */
  suppress?: boolean;
  side?: 'top' | 'bottom' | 'left' | 'right';
  children: ReactElement;
}

/** 헤더 버튼 공통 호버 말풍선 (브라우저 기본 title 대신) */
export function Hint({ label, shortcut, ways, wrap, suppress = false, side = 'bottom', children }: Props) {
  const [open, setOpen] = useState(false);
  const closedAt = useRef(0);

  useEffect(() => {
    if (suppress) setOpen(false);
    else closedAt.current = Date.now();
  }, [suppress]);

  return (
    <Tooltip
      open={open && !suppress}
      onOpenChange={(o) => {
        if (o && (suppress || Date.now() - closedAt.current < 400)) return;
        setOpen(o);
      }}
    >
      <TooltipTrigger asChild>{wrap ? <span className="inline-flex">{children}</span> : children}</TooltipTrigger>
      <TooltipContent side={side}>
        {label}
        {shortcut && shortcut.length > 0 && <Keys keys={shortcut} tone="dark" className="ml-2" />}
        {ways && (
          <span className="mt-1 grid grid-cols-[auto_auto] gap-x-2.5 gap-y-0.5 text-left">
            {ways.map((w) => (
              <span key={w.how} className="contents">
                <span className="opacity-70">{w.how}</span>
                <Keys keys={w.keys} tone="dark" />
              </span>
            ))}
          </span>
        )}
      </TooltipContent>
    </Tooltip>
  );
}
