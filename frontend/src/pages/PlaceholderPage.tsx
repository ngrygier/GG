import { Card } from '@/components/ui/Card';
import { StateMessage } from '@/components/ui/StateMessage';
import styles from './Page.module.scss';

interface PlaceholderPageProps {
  title: string;
}

/** Tymczasowa strona modułów, które nie są jeszcze zaimplementowane. */
export function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <Card grow>
      <h1 className={styles.cardTitle}>{title}</h1>
      <StateMessage
        variant="empty"
        title="Moduł w przygotowaniu"
        description="Ta część systemu CRM będzie dostępna w kolejnych etapach."
      />
    </Card>
  );
}
