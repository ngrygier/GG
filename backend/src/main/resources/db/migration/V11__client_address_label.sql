-- Moduł klientów: własna nazwa adresu klienta, np. "Siedziba główna", "Biuro", "Magazyn".
-- Kolumna opcjonalna - istniejące adresy zostają bez nazwy (NULL).
ALTER TABLE client_addresses ADD COLUMN label VARCHAR(50);
