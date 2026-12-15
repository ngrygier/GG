type ClassValue = string | false | null | undefined;

/**
 * Składa nazwy klas CSS, pomijając wartości puste, np. `cx(styles.link, isActive && styles.active)`.
 * Klasy z *.module.scss mają typ `string | undefined` (noUncheckedIndexedAccess), więc są tu akceptowane.
 */
export function cx(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(' ');
}
