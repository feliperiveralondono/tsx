CREATE TABLE IF NOT EXISTS public.tenant_modules (
    id         BIGSERIAL PRIMARY KEY,
    tenant_id  VARCHAR(255) NOT NULL,
    module     VARCHAR(100) NOT NULL,
    enabled    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, module)
);

-- Enable projects module for existing tenants by default
INSERT INTO public.tenant_modules (tenant_id, module, enabled)
SELECT slug, 'projects', FALSE
FROM public.tenants
ON CONFLICT (tenant_id, module) DO NOTHING;
