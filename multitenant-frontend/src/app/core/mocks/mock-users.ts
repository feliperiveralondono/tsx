import type { AuthUser } from '../types/domain.types';

export const MOCK_USERS_BY_ROLE: Record<string, AuthUser> = {
  // ── SUPER_ADMIN (platform-level, no specific tenant) ──
  SUPER_ADMIN: {
    userId: 'user-sa',
    email: 'sara@tsxtechnologies.com',
    fullName: 'Sara Admin',
    tenantId: 'tenant-tsx',
    globalRole: 'SUPER_ADMIN',
    avatarUrl: undefined,
  },
  // ── TSX Technologies (tenant-tsx) ──
  ADMIN_EMPRESA: {
    userId: 'user-ae',
    email: 'marcos@miempresa.com',
    fullName: 'Marcos García',
    tenantId: 'tenant-tsx',
    globalRole: 'ADMIN_EMPRESA',
    avatarUrl: undefined,
  },
  AGENTE_PM: {
    userId: 'user-pm',
    email: 'pedro@miempresa.com',
    fullName: 'Pedro Manager',
    tenantId: 'tenant-tsx',
    globalRole: 'AGENTE',
    avatarUrl: undefined,
  },
  AGENTE_PO: {
    userId: 'user-po',
    email: 'sofia@miempresa.com',
    fullName: 'Sofía Torres',
    tenantId: 'tenant-tsx',
    globalRole: 'AGENTE',
    avatarUrl: undefined,
  },
  AGENTE_DEV: {
    userId: 'user-dev',
    email: 'diego@miempresa.com',
    fullName: 'Diego Navarro',
    tenantId: 'tenant-tsx',
    globalRole: 'AGENTE',
    avatarUrl: undefined,
  },
  AGENTE: {
    userId: 'user-ag',
    email: 'luis@miempresa.com',
    fullName: 'Luis Fernández',
    tenantId: 'tenant-tsx',
    globalRole: 'AGENTE',
    avatarUrl: undefined,
  },
  USUARIO_FINAL: {
    userId: 'user-uf',
    email: 'ana@cliente.com',
    fullName: 'Ana López',
    tenantId: 'tenant-tsx',
    globalRole: 'USUARIO_FINAL',
    avatarUrl: undefined,
  },
  // ── Softlond (tenant-softlond) ──
  SOFTLOND_ADMIN: {
    userId: 'user-sl-admin',
    email: 'felipe.rivera@softlond.co',
    fullName: 'Felipe Rivera',
    tenantId: 'tenant-softlond',
    globalRole: 'ADMIN_EMPRESA',
    avatarUrl: undefined,
  },
  SOFTLOND_AGENTE_1: {
    userId: 'user-sl-ag1',
    email: 'carlos@softlond.co',
    fullName: 'Carlos Mendoza',
    tenantId: 'tenant-softlond',
    globalRole: 'AGENTE',
    avatarUrl: undefined,
  },
  SOFTLOND_AGENTE_2: {
    userId: 'user-sl-ag2',
    email: 'maria@softlond.co',
    fullName: 'María González',
    tenantId: 'tenant-softlond',
    globalRole: 'AGENTE',
    avatarUrl: undefined,
  },
  SOFTLOND_USER: {
    userId: 'user-sl-uf',
    email: 'juan@softlond.co',
    fullName: 'Juan Pérez',
    tenantId: 'tenant-softlond',
    globalRole: 'USUARIO_FINAL',
    avatarUrl: undefined,
  },
  // ── Thurni (tenant-thurni) ──
  THURNI_ADMIN: {
    userId: 'user-th-admin',
    email: 'admin@thurni.co',
    fullName: 'Admin Thurni',
    tenantId: 'tenant-thurni',
    globalRole: 'ADMIN_EMPRESA',
    avatarUrl: undefined,
  },
  THURNI_AGENTE: {
    userId: 'user-th-ag1',
    email: 'agente@thurni.co',
    fullName: 'Agente Thurni',
    tenantId: 'tenant-thurni',
    globalRole: 'AGENTE',
    avatarUrl: undefined,
  },
  THURNI_USER: {
    userId: 'user-th-uf',
    email: 'usuario@thurni.co',
    fullName: 'Usuario Thurni',
    tenantId: 'tenant-thurni',
    globalRole: 'USUARIO_FINAL',
    avatarUrl: undefined,
  },
};

export const MOCK_USERS_LIST: AuthUser[] = Object.values(MOCK_USERS_BY_ROLE);

export const MOCK_USERS_BY_TENANT: Record<string, AuthUser[]> = {
  'tenant-tsx': [
    MOCK_USERS_BY_ROLE['SUPER_ADMIN'],
    MOCK_USERS_BY_ROLE['ADMIN_EMPRESA'],
    MOCK_USERS_BY_ROLE['AGENTE_PM'],
    MOCK_USERS_BY_ROLE['AGENTE_PO'],
    MOCK_USERS_BY_ROLE['AGENTE_DEV'],
    MOCK_USERS_BY_ROLE['AGENTE'],
    MOCK_USERS_BY_ROLE['USUARIO_FINAL'],
  ],
  'tenant-softlond': [
    MOCK_USERS_BY_ROLE['SOFTLOND_ADMIN'],
    MOCK_USERS_BY_ROLE['SOFTLOND_AGENTE_1'],
    MOCK_USERS_BY_ROLE['SOFTLOND_AGENTE_2'],
    MOCK_USERS_BY_ROLE['SOFTLOND_USER'],
  ],
  'tenant-thurni': [
    MOCK_USERS_BY_ROLE['THURNI_ADMIN'],
    MOCK_USERS_BY_ROLE['THURNI_AGENTE'],
    MOCK_USERS_BY_ROLE['THURNI_USER'],
  ],
};
