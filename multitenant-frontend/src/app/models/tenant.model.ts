export interface Tenant {
  id: number;
  tenantId: string;
  schema: string;
  status: 'ACTIVE' | 'INACTIVE' | 'PROVISIONING_FAILED';
  healthCheckUrl: string | null;
  slug?: string;
  nombre?: string;
  pais?: string;
  idioma?: string;
  moneda?: string;
  zonaHoraria?: string;
  logoUrl?: string;
  tipoDocumento?: string;
  numeroDocumento?: string;
}

export interface CreateTenantRequest {
  tenantId: string;
  schema: string;
  healthCheckUrl?: string;
  slug?: string;
  nombre?: string;
  pais?: string;
  idioma?: string;
  moneda?: string;
  zonaHoraria?: string;
  tipoDocumento?: string;
  numeroDocumento?: string;
}

export interface TenantRegistrationRequest {
  nombre: string;
  slug: string;
  logoUrl: string;
  pais: string;
  moneda: string;
  zonaHoraria: string;
}

export interface SuperAdminTenant {
  id: number;
  tenantId: string;
  schema: string;
  status: string;
  slug?: string;
  nombre?: string;
  pais?: string;
  moneda?: string;
  logoUrl?: string;
  uptime: number;
  lastChecked: string;
}

export interface TenantUpdateRequest {
  nombre?: string;
  pais?: string;
  moneda?: string;
  zonaHoraria?: string;
  logoUrl?: string;
}

export interface CountryInfo {
  code: string;
  name: string;
  currency: string;
  timezone: string;
  language: string;
}

export interface DocumentTypeInfo {
  code: string;
  description: string;
}

export interface UserRecord {
  id: number;
  username: string;
  email: string;
  roles: string;
  enabled: boolean;
  createdAt: string;
}

export interface InviteUserRequest {
  email: string;
  nombre: string;
  rol: string;
}

export interface InviteResult {
  userId: number;
  email: string;
  activationLink: string;
}

export interface UpdateUserRequest {
  username: string;
  email: string;
  roles: string;
}
