import { Minus, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface Props {
  value: number;
  min: number;
  max: number;
  onStep: (next: number) => void;
  decLabel: string;
  incLabel: string;
  /** 가운데 (숫자 또는 입력칸) */
  children: ReactNode;
}

/**
 * [−] 값 [+] — 숫자를 하나씩 올리고 내리는 버튼 묶음.
 * − + 는 글자 대신 아이콘이라 글꼴이 바뀌어도 버튼 가운데에 맞는다 (12-18 형진님, 확대 · 축소 버튼과 같은 이유)
 */
export function Stepper({ value, min, max, onStep, decLabel, incLabel, children }: Props) {
  return (
    <>
      <Button type="button" variant="outline" size="icon-sm" aria-label={decLabel} disabled={value <= min} onClick={() => onStep(value - 1)}>
        <Minus />
      </Button>
      {children}
      <Button type="button" variant="outline" size="icon-sm" aria-label={incLabel} disabled={value >= max} onClick={() => onStep(value + 1)}>
        <Plus />
      </Button>
    </>
  );
}
