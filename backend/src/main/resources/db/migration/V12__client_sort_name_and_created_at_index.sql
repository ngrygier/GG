-- Moduł klientów: klucz sortowania alfabetycznego (sort=sortName) i indeks dla domyślnego sortowania / filtra dat.
--
-- sort_name to nazwa firmy, a dla osoby prywatnej "nazwisko imię" - firmy i osoby tworzą jedną listę A-Z.
-- Kolumna generowana przez bazę: zawsze zgodna z danymi klienta, aplikacja jej nie zapisuje.
-- Wyrażenie używa tylko funkcji IMMUTABLE (concat_ws jest STABLE, dlatego || i coalesce).
-- Polska kolejność liter (Ł po L, Ś po S): kolacja ICU, jeśli serwer ją ma (oficjalny obraz postgres:17 ma ICU);
-- inaczej zostaje domyślna kolacja bazy.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_collation WHERE collname = 'pl-PL-x-icu') THEN
        ALTER TABLE clients ADD COLUMN sort_name VARCHAR(150) COLLATE "pl-PL-x-icu"
            GENERATED ALWAYS AS (lower(coalesce(nullif(btrim(company_name), ''),
                btrim(coalesce(last_name, '') || ' ' || coalesce(first_name, ''))))) STORED;
    ELSE
        ALTER TABLE clients ADD COLUMN sort_name VARCHAR(150)
            GENERATED ALWAYS AS (lower(coalesce(nullif(btrim(company_name), ''),
                btrim(coalesce(last_name, '') || ' ' || coalesce(first_name, ''))))) STORED;
    END IF;
END
$$;

CREATE INDEX idx_clients_sort_name ON clients (sort_name);

-- Domyślna kolejność listy (najnowsi) i filtr createdFrom / createdTo.
CREATE INDEX idx_clients_created_at ON clients (created_at);
