-- Moduł "Zadania i ogłoszenia".
-- Numer V6: V5 zajmuje branch "rejestracja", który ma trafić do main wcześniej.

-- ---------------------------------------------------------------------------------------------------------------------
-- tasks: status jako boolean, termin z godziną, generator id
-- ---------------------------------------------------------------------------------------------------------------------

-- Tabela nie miała generatora id (wzór jak w V2).
CREATE SEQUENCE IF NOT EXISTS tasks_task_id_seq START WITH 1 INCREMENT BY 1;
SELECT setval('tasks_task_id_seq', COALESCE((SELECT MAX(task_id) FROM tasks), 1), EXISTS (SELECT 1 FROM tasks));
ALTER TABLE tasks ALTER COLUMN task_id SET DEFAULT nextval('tasks_task_id_seq');

ALTER TABLE tasks RENAME COLUMN title TO name;

-- Dwa statusy (TODO / DONE) zamiast dowolnego tekstu.
ALTER TABLE tasks ADD COLUMN completed BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE tasks SET completed = TRUE WHERE completed_at IS NOT NULL OR UPPER(status) IN ('DONE', 'COMPLETED');
UPDATE tasks SET completed_at = CURRENT_TIMESTAMP WHERE completed AND completed_at IS NULL;
-- completed_at jest ustawione dokładnie wtedy, gdy zadanie jest zakończone.
ALTER TABLE tasks ADD CONSTRAINT tasks_completed_at_check CHECK (completed = (completed_at IS NOT NULL));

-- Termin z godziną. Dotychczasowa data oznaczała cały dzień, więc przenosimy ją jako koniec dnia w Polsce.
ALTER TABLE tasks ADD COLUMN deadline TIMESTAMP WITH TIME ZONE;
UPDATE tasks SET deadline = (due_date + TIME '23:59') AT TIME ZONE 'Europe/Warsaw' WHERE due_date IS NOT NULL;

-- Opis jest wymagany.
UPDATE tasks SET description = '' WHERE description IS NULL;
ALTER TABLE tasks ALTER COLUMN description SET NOT NULL;

ALTER TABLE tasks DROP COLUMN status;
ALTER TABLE tasks DROP COLUMN priority;
ALTER TABLE tasks DROP COLUMN due_date;

-- assigned_to zostaje nullable z ON DELETE SET NULL (V3); project_id zostaje bez kaskady -
-- projektu z zadaniami nie da się usunąć.
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks (assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks (project_id);

-- ---------------------------------------------------------------------------------------------------------------------
-- announcements
-- ---------------------------------------------------------------------------------------------------------------------

CREATE SEQUENCE IF NOT EXISTS announcements_announcement_id_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE announcements (
    announcement_id INTEGER NOT NULL DEFAULT nextval('announcements_announcement_id_seq'),
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    published_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE,
    -- Autor może zostać usunięty - ogłoszenie zostaje bez autora.
    author_id INTEGER,
    CONSTRAINT announcements_pkey PRIMARY KEY (announcement_id),
    CONSTRAINT announcements_author_id_fkey
        FOREIGN KEY (author_id) REFERENCES employees (employee_id) ON DELETE SET NULL,
    CONSTRAINT announcements_expires_after_published CHECK (expires_at IS NULL OR expires_at > published_at)
);

CREATE INDEX idx_announcements_published_at ON announcements (published_at);
CREATE INDEX idx_announcements_author_id ON announcements (author_id);
