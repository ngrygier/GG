import { Link } from 'react-router';
import { paths } from '@/app/paths';
import { Card } from '@/components/ui/Card';
import { StateMessage } from '@/components/ui/StateMessage';

export function NotFoundPage() {
  return (
    <Card grow>
      <StateMessage
        variant="empty"
        title="Nie znaleziono strony"
        description="Strona o podanym adresie nie istnieje."
        action={<Link to={paths.home}>Wróć do strony głównej</Link>}
      />
    </Card>
  );
}
