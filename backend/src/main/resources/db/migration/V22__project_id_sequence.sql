-- Moduł projektów: projects.project_id nie miało sekwencji, więc nie dało się utworzyć projektu (WF12).
-- Numer V22: V21 to załączniki umów (#152). Sekwencja zaczyna się za istniejącymi id, jak w V2 i V5.
CREATE SEQUENCE IF NOT EXISTS projects_project_id_seq START WITH 1 INCREMENT BY 1;
SELECT setval('projects_project_id_seq', COALESCE((SELECT MAX(project_id) FROM projects), 1), EXISTS (SELECT 1 FROM projects));
ALTER TABLE projects ALTER COLUMN project_id SET DEFAULT nextval('projects_project_id_seq');
ALTER SEQUENCE projects_project_id_seq OWNED BY projects.project_id;
