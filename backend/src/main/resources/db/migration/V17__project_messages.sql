-- Moduł projektów: czat projektu (WF20).
-- Numer V17: V16 to statusy projektów (#135), V14 i V15 są dla #130 i #134.

CREATE SEQUENCE project_messages_message_id_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE project_messages (
    message_id INTEGER NOT NULL DEFAULT nextval('project_messages_message_id_seq'),
    project_id INTEGER NOT NULL,
    -- Autor może zostać usunięty - wiadomość zostaje bez autora.
    author_id INTEGER,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT project_messages_pkey PRIMARY KEY (message_id),
    -- Usunięcie projektu usuwa jego czat.
    CONSTRAINT project_messages_project_id_fkey
        FOREIGN KEY (project_id) REFERENCES projects (project_id) ON DELETE CASCADE,
    CONSTRAINT project_messages_author_id_fkey
        FOREIGN KEY (author_id) REFERENCES employees (employee_id) ON DELETE SET NULL
);

-- Wiadomości jednego projektu od najnowszej.
CREATE INDEX idx_project_messages_project_id ON project_messages (project_id, message_id);
CREATE INDEX idx_project_messages_author_id ON project_messages (author_id);
