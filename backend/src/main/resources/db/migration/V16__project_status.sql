-- Moduł projektów: stała lista statusów (enum ProjectStatus) zamiast dowolnego tekstu.
-- Numer V16: V14 i V15 są dla otwartych PR-ów #130 (task_assignees) i #134 (employee_contract_expire_date).

-- Dotychczasowe wartości -> nowe statusy; nierozpoznane startują jako PENDING.
UPDATE projects
SET status = CASE UPPER(TRIM(status))
                 WHEN 'TO_MEASURE' THEN 'TO_MEASURE'
                 WHEN 'IN_PRODUCTION' THEN 'IN_PRODUCTION'
                 WHEN 'IN_PROGRESS' THEN 'IN_PRODUCTION'
                 WHEN 'TO_PAY' THEN 'TO_PAY'
                 WHEN 'COMPLETED' THEN 'COMPLETED'
                 WHEN 'DONE' THEN 'COMPLETED'
                 ELSE 'PENDING'
    END;

ALTER TABLE projects ADD CONSTRAINT projects_status_check
    CHECK (status IN ('PENDING', 'TO_MEASURE', 'IN_PRODUCTION', 'TO_PAY', 'COMPLETED'));
