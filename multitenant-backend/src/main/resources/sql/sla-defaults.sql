CREATE TABLE IF NOT EXISTS public.sla_defaults (
    id BIGSERIAL PRIMARY KEY,
    priority VARCHAR(50) NOT NULL,
    response_time_minutes INT NOT NULL,
    resolution_time_minutes INT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(priority)
);

INSERT INTO public.sla_defaults (priority, response_time_minutes, resolution_time_minutes)
VALUES ('CRITICAL', 30, 240),
       ('HIGH', 60, 480),
       ('MEDIUM', 120, 1440),
       ('LOW', 240, 2880)
ON CONFLICT (priority) DO NOTHING;
