import styles from './Skeleton.module.css';

interface Props {
  w?: number | string;
  h?: number;
  round?: boolean;
  className?: string;
}

/** 스켈레톤 막대 하나 */
export function Bone({ w = '100%', h = 12, round, className }: Props) {
  return <span className={`${styles.bone} ${round ? styles.round : ''} ${className ?? ''}`} style={{ width: w, height: h }} aria-hidden />;
}
