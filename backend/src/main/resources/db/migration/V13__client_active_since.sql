-- Moduł klientów: od kiedy klient jest aktywny = moment przypisania mu pierwszego projektu.
-- Utrzymuje ją aplikacja (ClientActivityService): ustawiana przy pierwszym projekcie, nie nadpisywana przy kolejnych,
-- zerowana, gdy klient straci ostatni projekt. Klient bez projektów ma NULL.
ALTER TABLE clients ADD COLUMN active_since TIMESTAMP WITH TIME ZONE;

-- Dane historyczne: projekty nie mają daty utworzenia, więc dla klientów, którzy już mają projekty, przyjmujemy
-- najwcześniejszą znaną datę rozmów - datę oferty powiązanej z projektem albo datę startu projektu (początek dnia
-- w Europe/Warsaw). Gdy żaden projekt klienta nie ma tych dat - data dodania klienta.
UPDATE clients c
SET active_since = COALESCE(
        (SELECT MIN(LEAST(o.offer_date, p.start_date))
         FROM projects p
                  LEFT JOIN offers o ON o.offer_id = p.offer_id
         WHERE p.client_id = c.client_id)::timestamp AT TIME ZONE 'Europe/Warsaw',
        c.created_at)
WHERE EXISTS (SELECT 1 FROM projects p WHERE p.client_id = c.client_id);

-- Klucz obcy projects.client_id nie miał indeksu: korzystają z niego sprawdzenie "czy klient ma projekty"
-- (data aktywności, blokada usunięcia klienta) i filtr clientId listy projektów.
CREATE INDEX IF NOT EXISTS idx_projects_client_id ON projects (client_id);
