-- Agrega columna start_date a project_tasks para registrar la fecha de inicio de la tarea
ALTER TABLE project_tasks ADD COLUMN IF NOT EXISTS start_date DATE;
COMMENT ON COLUMN project_tasks.start_date IS 'Fecha de inicio real de la tarea';
