import { getInitials } from '@/utils/initials';
import styles from './Avatar.module.scss';

interface AvatarProps {
  /** Tekst, z którego powstają inicjały. */
  name: string;
}

export function Avatar({ name }: AvatarProps) {
  return (
    <span className={styles.avatar} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}
