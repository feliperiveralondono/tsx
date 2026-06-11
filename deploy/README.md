# TSX Deployment Runbook

Guía completa para desplegar el backend, gateway y frontend de TSX en el entorno productivo AWS.

---

## Índice

1. [Prerrequisitos](#1-prerrequisitos)
2. [Inventario de infraestructura](#2-inventario-de-infraestructura)
3. [Arquitectura](#3-arquitectura)
4. [CloudFront Routing](#4-cloudfront-routing)
5. [Deploy paso a paso](#5-deploy-paso-a-paso)
   - [5.1 Backend (JAR)](#51-backend-jar)
   - [5.2 Gateway (JAR)](#52-gateway-jar)
   - [5.3 Frontend (Angular)](#53-frontend-angular)
   - [5.4 Subir JARs a EC2](#54-subir-jars-a-ec2)
   - [5.5 Reiniciar servicios (systemd)](#55-reiniciar-servicios-systemd)
   - [5.6 Sincronizar frontend a S3](#56-sincronizar-frontend-a-s3)
   - [5.7 Invalidar CloudFront](#57-invalidar-cloudfront)
   - [5.8 Verificar despliegue](#58-verificar-despliegue)
6. [Deploy automatizado](#6-deploy-automatizado)
7. [Rollback](#7-rollback)
8. [Troubleshooting](#8-troubleshooting)
9. [Referencia de servicios](#9-referencia-de-servicios)
10. [Apéndice: Config files](#10-apéndice-config-files)

---

## 1. Prerrequisitos

### Máquina local (build)

| Herramienta | Versión | Verificar |
|---|---|---|
| Java JDK | 21 (Corretto/Temurin) | `java -version` |
| Maven | 3.8+ | `mvn -version` |
| Node.js | 18+ | `node -v` |
| npm | 9+ | `npm -v` |
| AWS CLI | 2.x | `aws --version` |
| SSH client | - | `ssh -V` |

### Configurar AWS CLI

```bash
aws configure --profile tsxsoftlond
# AWS Access Key ID:     (credenciales IAM route53-tsxsoftlond)
# AWS Secret Access Key: (credenciales IAM route53-tsxsoftlond)
# Default region:        us-east-1
# Default output format: json

# Verificar
aws s3 ls --profile tsxsoftlond
```

### Acceso SSH

```bash
ssh-add ~/.ssh/tsx-key.pem 2>/dev/null || true
ssh agente@18.207.134.125 "echo OK"
```

### Estructura local

```
/path/to/tsx/
├── multitenant-backend/
├── multitenant-gateway/
├── multitenant-frontend/
└── deploy/
    ├── README.md
    ├── deploy.sh
    ├── backend/Dockerfile
    ├── gateway/Dockerfile
    ├── frontend/Dockerfile
    └── frontend/nginx.conf
```

---

## 2. Inventario de infraestructura

### EC2

| Item | Valor |
|---|---|
| **Host** | `18.207.134.125` |
| **Usuario** | `agente` |
| **OS** | Amazon Linux 2023 |
| **RAM** | 3.7 GiB |
| **Disco** | 30 GB |
| **Java** | Corretto 21 |
| **Maven** | 3.8.4 (runtime Java 17) |

### Servicios

| Servicio | Puerto | Ruta JAR | systemd |
|---|---|---|---|
| Backend | 8080 | `/home/agente/tsx/backend/multitenant-backend-0.0.1-SNAPSHOT.jar` | `tsx-backend` |
| Gateway | 8081 | `/home/agente/tsx/gateway/multitenant-gateway-0.0.1-SNAPSHOT.jar` | `tsx-gateway` |

### Contenedores Docker

| Contenedor | Imagen | Puerto |
|---|---|---|
| `tsx-postgres` | Postgres 16 | 5432 |
| `tsx-mongodb` | Mongo 7 | 27017 |
| `tsx-redis` | Redis 7 | 6379 |

Compose: `/home/agente/tsx/database/docker-compose.yml`

### Config files en EC2

| Archivo | Uso |
|---|---|
| `/home/agente/tsx/config/application-backend.yml` | Backend activo |
| `/home/agente/tsx/config/application-gateway.yml` | Gateway activo |
| `/home/agente/tsx/config/application-prod.yml` | Legacy (no usar) |

### S3 Buckets

| Bucket | Uso |
|---|---|
| `tsxsoftlond-frontend` | Frontend Angular (S3 website + CloudFront) |
| `tsxsoftlondprueb` | Archivos dev |
| `tsxsoftlondprod` | Archivos prod |
| `logos-softlond` | Logos plataforma |

### CloudFront

| Item | Valor |
|---|---|
| **Distribution ID** | `E336ZSB5IFFHR8` |
| **Domain** | `d2hxf1ftl5ryo2.cloudfront.net` |
| **Alias** | `*.tsxsoftlond.com` |
| **Origen S3** | `tsxsoftlond-frontend.s3-website-us-east-1.amazonaws.com` |
| **Origen EC2** | `ec2-18-207-134-125.compute-1.amazonaws.com` |
| **Error 403/404** | → `/index.html` (200) para SPA |

### DNS (Route53)

| Item | Valor |
|---|---|
| **Hosted Zone** | `tsxsoftlond.com` |
| **Wildcard** | `*.tsxsoftlond.com` → CloudFront alias |
| **Secundario** | `*.tsx.app` |

---

## 3. Arquitectura

```
                          ┌───────────────────┐
                          │  Route53           │
                          │  *.tsxsoftlond.com  │
                          └────────┬──────────┘
                                   │ A record (alias)
                          ┌────────┴──────────┐
                          │  CloudFront        │
                          │  E336ZSB5IFFHR8    │
                          └────┬──────────┬───┘
                               │          │
            S3 (default /*)    │          │ EC2 (/api/*, /admin/*, /auth/*, /ws/*)
    ┌──────────────────────────┘          └──────────────────────────────┐
    │ S3 tsxsoftlond-frontend               │ EC2 18.207.134.125          │
    │ (Angular SPA)                         │                             │
    │                                       │ ┌─ Gateway (:8081) ──────┐ │
    │ IndexDocument → index.html            │ │ Spring Cloud Gateway   │ │
    │ ErrorDocument  → index.html           │ └───────┬─────────────────┘ │
    └───────────────────────────────────────┘         │                   │
                                                      │ localhost:8080    │
                                              ┌───────┴─────────────────┐ │
                                              │ Backend (:8080)         │ │
                                              │ Spring WebFlux          │ │
                                              └─────────────────────────┘ │
                                              │                          │
                                              │ Docker:                  │
                                              │  ├ tsx-postgres (:5432)  │
                                              │  ├ tsx-mongodb (:27017)  │
                                              │  └ tsx-redis (:6379)     │
                                              └──────────────────────────┘
```

---

## 4. CloudFront Routing

| Path Pattern | Origin | Propósito |
|---|---|---|
| `/*` (default) | S3 `tsxsoftlond-frontend` | Angular SPA |
| `/api/*` | EC2 Gateway | REST API |
| `/admin/*` | EC2 Gateway | Admin API |
| `/auth/*` | EC2 Gateway | Autenticación |
| `/ws/*` | EC2 Gateway | WebSocket |
| `/logos/*` | EC2 Gateway | Logos |

---

## 5. Deploy paso a paso

### 5.1 Backend (JAR)

```bash
cd multitenant-backend

# Compilar (omite tests)
mvn clean package -DskipTests -DskipITs

# Verificar
ls -lh target/multitenant-backend-0.0.1-SNAPSHOT.jar
# ~80 MB
```

**Errores comunes de compilación:**
- `storageUsedBytes has private access` → usar `storageUsedBytes()` (método de record Java)

### 5.2 Gateway (JAR)

```bash
cd multitenant-gateway

mvn clean package -DskipTests -DskipITs

ls -lh target/multitenant-gateway-0.0.1-SNAPSHOT.jar
# ~48 MB
```

### 5.3 Frontend (Angular)

```bash
cd multitenant-frontend

npm run build -- --configuration=production

# Verificar
ls -lh dist/browser/index.html
```

Warnings de `NG8113` y `bundle initial exceeded maximum budget` son normales.

### 5.4 Subir JARs a EC2

```bash
scp multitenant-backend/target/multitenant-backend-0.0.1-SNAPSHOT.jar \
  agente@18.207.134.125:/home/agente/tsx/backend/

scp multitenant-gateway/target/multitenant-gateway-0.0.1-SNAPSHOT.jar \
  agente@18.207.134.125:/home/agente/tsx/gateway/
```

Backup opcional antes de sobrescribir:

```bash
ssh agente@18.207.134.125 '
  cp /home/agente/tsx/backend/multitenant-backend-0.0.1-SNAPSHOT.jar \
     /home/agente/tsx/backend/multitenant-backend-0.0.1-SNAPSHOT.jar.bak.$(date +%Y%m%d_%H%M%S)
  cp /home/agente/tsx/gateway/multitenant-gateway-0.0.1-SNAPSHOT.jar \
     /home/agente/tsx/gateway/multitenant-gateway-0.0.1-SNAPSHOT.jar.bak.$(date +%Y%m%d_%H%M%S)
'
```

### 5.5 Reiniciar servicios (systemd)

```bash
ssh agente@18.207.134.125 '
  sudo systemctl daemon-reload
  sudo systemctl restart tsx-backend tsx-gateway
  sleep 20
  sudo systemctl status tsx-backend --no-pager -l | grep "active (running)"
  sudo systemctl status tsx-gateway --no-pager -l | grep "active (running)"
'
```

> **Importante:** Los servicios están gestionados por systemd con `Restart=always`. **No** usar `kill` manual ni `nohup`.

Logs si algo falla:

```bash
ssh agente@18.207.134.125 '
  sudo journalctl -u tsx-backend -n 50 --no-pager
  sudo journalctl -u tsx-gateway -n 50 --no-pager
'
```

### 5.6 Sincronizar frontend a S3

Angular 17+ genera el build en `dist/browser/`. Se debe sincronizar **esa** carpeta a la raíz del bucket para que S3 sirva `index.html` en `/`:

```bash
cd multitenant-frontend

aws s3 sync dist/browser/ s3://tsxsoftlond-frontend --profile tsxsoftlond --delete
```

> **`--delete`**: Los chunks de Angular usan hashes (ej: `main-KUMDJ35H.js`). Con `--delete` se eliminan chunks viejos y se mantiene limpio el bucket.

### 5.7 Invalidar CloudFront

Siempre invalidar el caché de CloudFront para que los usuarios reciban los archivos nuevos inmediatamente:

```bash
aws cloudfront create-invalidation \
  --distribution-id E336ZSB5IFFHR8 \
  --paths "/*" \
  --profile tsxsoftlond
```

**Output esperado:**
```json
{
    "Invalidation": {
        "Id": "I1621YTJ52VDNCA5BFNY7FI7AV",
        "Status": "InProgress"
    }
}
```

La invalidación propaga los cambios a todos los edge locations en ~5 minutos.

### 5.8 Verificar despliegue

```bash
# Health checks locales en EC2
ssh agente@18.207.134.125 '
  echo "Backend: $(curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/actuator/health)"
  echo "Gateway: $(curl -s -o /dev/null -w "%{http_code}" http://localhost:8081/actuator/health)"
'

# Frontend via CloudFront
curl -s -o /dev/null -w "%{http_code}" https://app.tsxsoftlond.com/
# Esperado: 200

# Verificar hash del index.html
curl -s https://app.tsxsoftlond.com/index.html | grep -o 'main-[A-Z0-9]*\.js'

# S3
aws s3 ls s3://tsxsoftlond-frontend/index.html --profile tsxsoftlond

## 6. Deploy automatizado

Script en `deploy/deploy.sh` que ejecuta todos los pasos:

```bash
# Desde la raíz del proyecto
bash deploy/deploy.sh
```

### deploy.sh

```bash
#!/usr/bin/env bash
set -euo pipefail

EC2_HOST="agente@18.207.134.125"
BACKEND_JAR="multitenant-backend/target/multitenant-backend-0.0.1-SNAPSHOT.jar"
GATEWAY_JAR="multitenant-gateway/target/multitenant-gateway-0.0.1-SNAPSHOT.jar"
S3_BUCKET="tsxsoftlond-frontend"
CF_DISTRIBUTION="E336ZSB5IFFHR8"
AWS_PROFILE="tsxsoftlond"
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

log() { echo "[$(date +%H:%M:%S)] $*"; }
error() { log "ERROR: $*"; exit 1; }

log "===== TSX Deploy $TIMESTAMP ====="

cd "$PROJECT_ROOT"

# Step 1: Build Backend
log "Building backend..."
cd multitenant-backend
mvn clean package -DskipTests -DskipITs -q || error "Backend build failed"
log "Backend JAR: $(ls -lh target/*.jar | awk '{print $5, $9}')"

# Step 2: Build Gateway
log "Building gateway..."
cd "$PROJECT_ROOT/multitenant-gateway"
mvn clean package -DskipTests -DskipITs -q || error "Gateway build failed"
log "Gateway JAR: $(ls -lh target/*.jar | awk '{print $5, $9}')"

# Step 3: Build Frontend
log "Building frontend..."
cd "$PROJECT_ROOT/multitenant-frontend"
npm run build -- --configuration=production 2>&1 | tail -3 || error "Frontend build failed"
log "Frontend built"

# Step 4: Upload JARs
cd "$PROJECT_ROOT"
log "Uploading JARs to EC2..."
scp "$BACKEND_JAR" "$EC2_HOST:/home/agente/tsx/backend/" || error "Backend upload failed"
scp "$GATEWAY_JAR" "$EC2_HOST:/home/agente/tsx/gateway/" || error "Gateway upload failed"
log "JARs uploaded"

# Step 5: Restart services
log "Restarting services via systemd..."
ssh "$EC2_HOST" "
  cp /home/agente/tsx/backend/multitenant-backend-0.0.1-SNAPSHOT.jar \
     /home/agente/tsx/backend/multitenant-backend-0.0.1-SNAPSHOT.jar.\"$TIMESTAMP\" 2>/dev/null
  cp /home/agente/tsx/gateway/multitenant-gateway-0.0.1-SNAPSHOT.jar \
     /home/agente/tsx/gateway/multitenant-gateway-0.0.1-SNAPSHOT.jar.\"$TIMESTAMP\" 2>/dev/null
  sudo systemctl restart tsx-backend tsx-gateway
  sleep 20
" || error "Service restart failed"
log "Services restarted"

# Step 6: Sync frontend to S3
log "Syncing frontend to S3..."
cd "$PROJECT_ROOT/multitenant-frontend"
aws s3 sync dist/browser/ "s3://$S3_BUCKET" --profile "$AWS_PROFILE" || error "S3 sync failed"
log "Frontend synced to S3"

# Step 7: CloudFront invalidation
log "Invalidating CloudFront..."
aws cloudfront create-invalidation \
  --distribution-id "$CF_DISTRIBUTION" \
  --paths "/*" \
  --profile "$AWS_PROFILE" || error "CloudFront invalidation failed"
log "CloudFront invalidation created"

# Step 8: Verify
log "Verifying..."
sleep 5
ssh "$EC2_HOST" "
  echo 'Backend: \$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/actuator/health)'
  echo 'Gateway: \$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8081/actuator/health)'
" || log "Warning: health check failed"

log "===== Deploy $TIMESTAMP complete ====="
```

---

## 7. Rollback

### Backend / Gateway

```bash
ssh agente@18.207.134.125 '
  # Listar backups disponibles
  ls -la /home/agente/tsx/backend/*.jar*
  ls -la /home/agente/tsx/gateway/*.jar*

  # Restaurar (usando backup mas reciente como ejemplo)
  cp /home/agente/tsx/backend/multitenant-backend-0.0.1-SNAPSHOT.jar.20260604_170101 \
     /home/agente/tsx/backend/multitenant-backend-0.0.1-SNAPSHOT.jar
  cp /home/agente/tsx/gateway/multitenant-gateway-0.0.1-SNAPSHOT.jar.20260604_170101 \
     /home/agente/tsx/gateway/multitenant-gateway-0.0.1-SNAPSHOT.jar

  # Reiniciar
  sudo systemctl restart tsx-backend tsx-gateway
'
```

### Frontend

S3 **no tiene versioning** por defecto. Opciones:
- Subir manualmente un build anterior (si se conserva local)
- Habilitar versioning: `aws s3api put-bucket-versioning --bucket tsxsoftlond-frontend --versioning-configuration Status=Enabled --profile tsxsoftlond`

---

## 8. Troubleshooting

### `storageUsedBytes has private access in TenantRecord`
**Causa:** Acceso a campo de Java record sin paréntesis.
**Fix:** `t.storageUsedBytes` → `t.storageUsedBytes()`

### Puerto 8080/8081 ocupado
**Causa:** Proceso zombie o `nohup` manual además de systemd.
**Fix:**
```bash
ssh agente@18.207.134.125 '
  sudo kill $(ps aux | grep java | grep -v grep | awk "{print \$2}") 2>/dev/null
  sleep 2
  sudo systemctl restart tsx-backend tsx-gateway
'
```

### `AccessDenied` en CloudFront invalidation
**Causa:** IAM user sin permiso.
**Fix:** Agregar `cloudfront:CreateInvalidation` a la policy, o esperar TTL.

### Backend inicia pero gateway no
**Fix:**
```bash
ssh agente@18.207.134.125 'sudo journalctl -u tsx-gateway -n 100 --no-pager'
```
Causas: backend no listo, error en YAML, puerto ocupado.

### Frontend no carga en navegador
1. `curl -s -o /dev/null -w "%{http_code}" https://app.tsxsoftlond.com/`
2. Revisar consola del navegador (errores de chunks = falta invalidación)
3. Verificar S3: `aws s3 ls s3://tsxsoftlond-frontend/index.html --profile tsxsoftlond`

### S3 sync falla
```bash
aws sts get-caller-identity --profile tsxsoftlond
```

---

## 9. Referencia de servicios

### systemd

```bash
sudo systemctl status tsx-backend          # Estado backend
sudo systemctl status tsx-gateway          # Estado gateway
sudo systemctl restart tsx-backend         # Reiniciar backend
sudo systemctl restart tsx-gateway         # Reiniciar gateway
sudo journalctl -u tsx-backend -f          # Logs en tiempo real
sudo journalctl -u tsx-backend -n 100      # Últimos 100 logs
sudo systemctl cat tsx-backend             # Ver unit file
```

### Docker

```bash
docker ps
docker logs tsx-postgres -n 50
docker restart tsx-postgres
```

### AWS CLI

```bash
aws s3 ls s3://tsxsoftlond-frontend --profile tsxsoftlond
aws cloudfront list-distributions --profile tsxsoftlond
```

---

## 10. Apéndice: Config files

### systemd: Backend

```ini
[Unit]
Description=TSX Backend
After=docker.service network-online.target
Wants=docker.service

[Service]
Type=simple
User=agente
WorkingDirectory=/home/agente/tsx/backend
ExecStart=/usr/bin/java -jar /home/agente/tsx/backend/multitenant-backend-0.0.1-SNAPSHOT.jar --spring.config.additional-location=file:/home/agente/tsx/config/application-backend.yml
Restart=always
RestartSec=10
SuccessExitStatus=143

[Install]
WantedBy=multi-user.target
```

### systemd: Gateway

```ini
[Unit]
Description=TSX Gateway
After=docker.service network-online.target tsx-backend.service
Wants=docker.service

[Service]
Type=simple
User=agente
WorkingDirectory=/home/agente/tsx/gateway
ExecStart=/usr/bin/java -jar /home/agente/tsx/gateway/multitenant-gateway-0.0.1-SNAPSHOT.jar --spring.config.additional-location=file:/home/agente/tsx/config/application-gateway.yml
Restart=always
RestartSec=10
SuccessExitStatus=143

[Install]
WantedBy=multi-user.target
```

### docker-compose

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16
    container_name: tsx-postgres
    restart: always
    ports:
      - "5432:5432"
    environment:
      POSTGRES_DB: tsx_auth
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${PG_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data

  mongodb:
    image: mongo:7
    container_name: tsx-mongodb
    restart: always
    ports:
      - "27017:27017"
    environment:
      MONGO_INITDB_ROOT_USERNAME: root
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_PASSWORD}
    volumes:
      - mongodb_data:/data/db

  redis:
    image: redis:7-alpine
    container_name: tsx-redis
    restart: always
    ports:
      - "6379:6379"
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data

volumes:
  postgres_data:
  mongodb_data:
  redis_data:
```
