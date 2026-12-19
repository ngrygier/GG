-- Projektant może być firmą: nazwa firmy albo imię i nazwisko (mogą być oba), plus opcjonalna notatka.

ALTER TABLE designers ADD COLUMN company_name VARCHAR(150);
ALTER TABLE designers ADD COLUMN note TEXT;

ALTER TABLE designers ALTER COLUMN first_name DROP NOT NULL;
ALTER TABLE designers ALTER COLUMN last_name DROP NOT NULL;

ALTER TABLE designers ADD CONSTRAINT designers_name_check
    CHECK (company_name IS NOT NULL OR (first_name IS NOT NULL AND last_name IS NOT NULL));
