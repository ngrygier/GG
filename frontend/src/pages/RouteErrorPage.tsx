import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { paths } from '@/app/paths';
import { cx } from '@/utils/cx';
import styles from './Page.module.scss';

/**
 * Ekran nieobsłużonego błędu renderowania lub routingu (errorElement trasy głównej).
 * Błędy zapytań do API obsługujemy w komponentach - tu trafiają tylko błędy nieprzewidziane.
 */
export function RouteErrorPage() {
  const error = useRouteError();
  const description = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : 'Wystąpił nieoczekiwany błąd aplikacji.';

  if (import.meta.env.DEV) {
    console.error(error);
  }

  return (
    <section className={cx(styles.page, styles.standalone)}>
      <h1 className={styles.title}>Coś poszło nie tak</h1>
      <p className={styles.muted}>{description}</p>
      <Link to={paths.home}>Wróć do strony startowej</Link>
    </section>
  );
}
