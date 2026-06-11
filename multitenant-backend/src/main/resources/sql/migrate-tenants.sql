ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS nombre VARCHAR(255);
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS pais VARCHAR(100);
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS idioma VARCHAR(10);
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS moneda VARCHAR(10);
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS zona_horaria VARCHAR(50);
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS logo_url VARCHAR(500);

UPDATE public.tenants SET nombre = tenant_id WHERE nombre IS NULL;
UPDATE public.tenants SET pais = 'MX' WHERE pais IS NULL;
UPDATE public.tenants SET idioma = 'ES' WHERE idioma IS NULL;
UPDATE public.tenants SET zona_horaria =
    CASE pais
        WHEN 'MX' THEN 'America/Mexico_City'
        WHEN 'GT' THEN 'America/Guatemala'
        WHEN 'BZ' THEN 'America/Belize'
        WHEN 'SV' THEN 'America/El_Salvador'
        WHEN 'HN' THEN 'America/Tegucigalpa'
        WHEN 'NI' THEN 'America/Managua'
        WHEN 'CR' THEN 'America/Costa_Rica'
        WHEN 'PA' THEN 'America/Panama'
        WHEN 'CO' THEN 'America/Bogota'
        WHEN 'VE' THEN 'America/Caracas'
        WHEN 'EC' THEN 'America/Guayaquil'
        WHEN 'PE' THEN 'America/Lima'
        WHEN 'BO' THEN 'America/La_Paz'
        WHEN 'BR' THEN 'America/Sao_Paulo'
        WHEN 'PY' THEN 'America/Asuncion'
        WHEN 'CL' THEN 'America/Santiago'
        WHEN 'AR' THEN 'America/Argentina/Buenos_Aires'
        WHEN 'UY' THEN 'America/Montevideo'
        WHEN 'GY' THEN 'America/Guyana'
        WHEN 'SR' THEN 'America/Paramaribo'
        WHEN 'DO' THEN 'America/Santo_Domingo'
        WHEN 'CU' THEN 'America/Havana'
        WHEN 'HT' THEN 'America/Port-au-Prince'
        WHEN 'JM' THEN 'America/Jamaica'
        WHEN 'TT' THEN 'America/Port_of_Spain'
        WHEN 'BS' THEN 'America/Nassau'
        WHEN 'BB' THEN 'America/Barbados'
        WHEN 'PR' THEN 'America/Puerto_Rico'
        ELSE 'America/Mexico_City'
    END
WHERE zona_horaria IS NULL;

UPDATE public.tenants SET moneda =
    CASE pais
        WHEN 'MX' THEN 'MXN'
        WHEN 'GT' THEN 'GTQ'
        WHEN 'BZ' THEN 'BZD'
        WHEN 'SV' THEN 'USD'
        WHEN 'HN' THEN 'HNL'
        WHEN 'NI' THEN 'NIO'
        WHEN 'CR' THEN 'CRC'
        WHEN 'PA' THEN 'USD'
        WHEN 'CO' THEN 'COP'
        WHEN 'VE' THEN 'VES'
        WHEN 'EC' THEN 'USD'
        WHEN 'PE' THEN 'PEN'
        WHEN 'BO' THEN 'BOB'
        WHEN 'BR' THEN 'BRL'
        WHEN 'PY' THEN 'PYG'
        WHEN 'CL' THEN 'CLP'
        WHEN 'AR' THEN 'ARS'
        WHEN 'UY' THEN 'UYU'
        WHEN 'GY' THEN 'GYD'
        WHEN 'SR' THEN 'SRD'
        WHEN 'DO' THEN 'DOP'
        WHEN 'CU' THEN 'CUP'
        WHEN 'HT' THEN 'HTG'
        WHEN 'JM' THEN 'JMD'
        WHEN 'TT' THEN 'TTD'
        WHEN 'BS' THEN 'BSD'
        WHEN 'BB' THEN 'BBD'
        WHEN 'PR' THEN 'USD'
        ELSE 'MXN'
    END
WHERE moneda IS NULL;
