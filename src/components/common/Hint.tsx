'use client';

import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface Props {
  /** 말풍선 글 */
  label: ReactNode;
  /** 단축키 표기 (흐리게 괄호로), 예: 'Ctrl+S' · '⌘S' */
  shortcut?: string;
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
        {shortcut && <span className="ml-1 opacity-70">({shortcut})</span>}
        {ways && (
          <span className="mt-1 grid grid-cols-[auto_auto] gap-x-2.5 gap-y-0.5 text-left">
            {ways.map((w) => (
              <span key={w.how} className="contents">
                <span className="opacity-70">{w.how}</span>
                <span>
                  {w.keys.map((k, i) => (
                    <span key={i}>
                      {i > 0 && <span className="mx-1 opacity-60">+</span>}
                      <kbd className="inline-block min-w-[18px] rounded border border-white/30 border-b-2 bg-white/10 px-1 text-center font-sans text-[11px] leading-4">
                        {k}
                      </kbd>
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </span>
        )}
      </TooltipContent>
    </Tooltip>
  );
}
