import { cn } from '@/lib/utils';
import styles from './Keys.module.css';

interface Props {
  /** 누르는 키, 예: ['Ctrl', 'S'] · ['⌘', '+'] · ['Ctrl', '휠 ↑'] */
  keys: string[];
  /** 바탕: 밝은 곳(메뉴 · 단축키 창) · 어두운 곳(말풍선) */
  tone?: 'light' | 'dark';
  /** 단축키 창처럼 큰 상자 */
  large?: boolean;
  className?: string;
}

/**
 * 키 상자 [Ctrl] + [S] — 단축키를 보여 주는 곳(말풍선 · 메뉴 · 단축키 창)은 모두 이것을 쓴다.
 * 키는 상자에, 이음표 + 는 흐리게 두어 «Ctrl + +» 의 이음표와 + 키가 헷갈리지 않게 한다 (12-18 형진님)
 */
export function Keys({ keys, tone = 'light', large, className }: Props) {
  return (
    <span className={cn(styles.keys, tone === 'dark' && styles.dark, large && styles.large, className)}>
      {keys.map((k, i) => (
        <span key={i} className={styles.one}>
          {i > 0 && (
            <span className={styles.plus} aria-hidden>
              +
            </span>
          )}
          <kbd>{k}</kbd>
        </span>
      ))}
    </span>
  );
}
