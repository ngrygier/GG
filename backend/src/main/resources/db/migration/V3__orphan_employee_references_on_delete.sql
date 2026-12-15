-- Deleting an employee must not delete their work.
-- Tasks and offers keep existing with no assignee / creator (NULL),
-- project assignment rows are removed together with the employee.

-- tasks.assigned_to -> nullable, SET NULL on employee delete
ALTER TABLE tasks ALTER COLUMN assigned_to DROP NOT NULL;
ALTER TABLE tasks DROP CONSTRAINT tasks_assigned_to_fkey;
ALTER TABLE tasks
    ADD CONSTRAINT tasks_assigned_to_fkey
        FOREIGN KEY (assigned_to) REFERENCES employees (employee_id) ON DELETE SET NULL;

-- offers.created_by -> nullable, SET NULL on employee delete
ALTER TABLE offers ALTER COLUMN created_by DROP NOT NULL;
ALTER TABLE offers DROP CONSTRAINT offers_created_by_fkey;
ALTER TABLE offers
    ADD CONSTRAINT offers_created_by_fkey
        FOREIGN KEY (created_by) REFERENCES employees (employee_id) ON DELETE SET NULL;

-- project_employees.employee_id -> CASCADE (a link row without an employee is meaningless)
ALTER TABLE project_employees DROP CONSTRAINT project_employees_employee_id_fkey;
ALTER TABLE project_employees
    ADD CONSTRAINT project_employees_employee_id_fkey
        FOREIGN KEY (employee_id) REFERENCES employees (employee_id) ON DELETE CASCADE;
