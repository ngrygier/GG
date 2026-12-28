-- Moduł "Zadania i ogłoszenia": zadanie może mieć wielu przypisanych pracowników zamiast jednego.
-- Status zostaje wspólny dla zadania (kolumna tasks.status bez zmian).

CREATE TABLE task_assignees (
    task_id INTEGER NOT NULL,
    employee_id INTEGER NOT NULL,
    CONSTRAINT task_assignees_pkey PRIMARY KEY (task_id, employee_id),
    -- Usunięcie zadania usuwa jego przypisania.
    CONSTRAINT task_assignees_task_id_fkey
        FOREIGN KEY (task_id) REFERENCES tasks (task_id) ON DELETE CASCADE,
    -- Usunięcie pracownika zdejmuje go z zadań; zadanie może zostać bez przypisanych.
    CONSTRAINT task_assignees_employee_id_fkey
        FOREIGN KEY (employee_id) REFERENCES employees (employee_id) ON DELETE CASCADE
);

-- Klucz główny zaczyna się od task_id; zadania pracownika (filtr employeeId, "Moje zadania") potrzebują
-- osobnego indeksu.
CREATE INDEX idx_task_assignees_employee_id ON task_assignees (employee_id);

-- Dotychczasowy jedyny przypisany staje się jednym z przypisanych. Zadania, których pracownika usunięto
-- (assigned_to = NULL po V3), zostają bez przypisanych.
INSERT INTO task_assignees (task_id, employee_id)
SELECT task_id, assigned_to
FROM tasks
WHERE assigned_to IS NOT NULL;

DROP INDEX IF EXISTS idx_tasks_assigned_to;
-- Usuwa też klucz obcy tasks_assigned_to_fkey (V3).
ALTER TABLE tasks DROP COLUMN assigned_to;
