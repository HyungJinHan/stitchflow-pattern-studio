'use client';

import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface Props {
  /** 말풍선 글 */
  label: ReactNode;
  /** 단축키 표기 (흐리게 괄호로), 예: 'Ctrl+S' · '⌘S' */
  shortcut?: string;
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
export function Hint({ label, shortcut, wrap, suppress = false, side = 'bottom', children }: Props) {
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
        {shortcut && <span className="ml-1 opacity-70">({shortcut})</span>}
      </TooltipContent>
    </Tooltip>
  );
}
