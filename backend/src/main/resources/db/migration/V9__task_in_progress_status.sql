-- Trzy statusy zadań (TO_DO / IN_PROGRESS / DONE) zamiast boolean completed z V6.

ALTER TABLE tasks ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'TO_DO';
ALTER TABLE tasks ADD CONSTRAINT tasks_status_check CHECK (status IN ('TO_DO', 'IN_PROGRESS', 'DONE'));

-- Zakończone zadania zostają zakończone; pozostałe startują jako TO_DO (stan "w trakcie" wcześniej nie istniał).
UPDATE tasks SET status = 'DONE' WHERE completed;

-- completed_at jest ustawione dokładnie wtedy, gdy zadanie ma status DONE.
ALTER TABLE tasks DROP CONSTRAINT tasks_completed_at_check;
ALTER TABLE tasks ADD CONSTRAINT tasks_completed_at_check CHECK ((status = 'DONE') = (completed_at IS NOT NULL));

ALTER TABLE tasks DROP COLUMN completed;
