-- Moduł pracowników: data końca umowy pracownika. NULL = umowa na czas nieokreślony
-- (dotyczy też pracowników dodanych przed wprowadzeniem tego pola).
ALTER TABLE employees ADD COLUMN contract_expire_date DATE;

ALTER TABLE employees ADD CONSTRAINT employees_contract_expire_date_check
    CHECK (contract_expire_date IS NULL OR contract_expire_date >= hire_date);
