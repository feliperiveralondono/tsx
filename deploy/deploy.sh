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

# ── Step 1: Build Backend ──
log "Building backend..."
cd multitenant-backend
mvn clean package -DskipTests -DskipITs -q || error "Backend build failed"
log "Backend JAR: $(ls -lh target/*.jar | awk '{print $5, $9}')"

# ── Step 2: Build Gateway ──
log "Building gateway..."
cd "$PROJECT_ROOT/multitenant-gateway"
mvn clean package -DskipTests -DskipITs -q || error "Gateway build failed"
log "Gateway JAR: $(ls -lh target/*.jar | awk '{print $5, $9}')"

# ── Step 3: Build Frontend ──
log "Building frontend..."
cd "$PROJECT_ROOT/multitenant-frontend"
npm run build -- --configuration=production 2>&1 | tail -3 || error "Frontend build failed"
log "Frontend built at dist/"

# ── Step 4: Upload JARs to EC2 ──
cd "$PROJECT_ROOT"
log "Uploading JARs to EC2..."
scp "$BACKEND_JAR" "$EC2_HOST:/home/agente/tsx/backend/" || error "Backend upload failed"
scp "$GATEWAY_JAR" "$EC2_HOST:/home/agente/tsx/gateway/" || error "Gateway upload failed"
log "JARs uploaded"

# ── Step 5: Restart services via systemd ──
log "Restarting services on EC2..."
ssh "$EC2_HOST" "
  cp /home/agente/tsx/backend/multitenant-backend-0.0.1-SNAPSHOT.jar \
     /home/agente/tsx/backend/multitenant-backend-0.0.1-SNAPSHOT.jar.\"$TIMESTAMP\" 2>/dev/null
  cp /home/agente/tsx/gateway/multitenant-gateway-0.0.1-SNAPSHOT.jar \
     /home/agente/tsx/gateway/multitenant-gateway-0.0.1-SNAPSHOT.jar.\"$TIMESTAMP\" 2>/dev/null
  sudo systemctl daemon-reload
  sudo systemctl restart tsx-backend tsx-gateway
  sleep 20
" || error "Service restart failed"
log "Services restarted"

# ── Step 6: Sync frontend to S3 ──
log "Syncing frontend to S3..."
cd "$PROJECT_ROOT/multitenant-frontend"
aws s3 sync dist/browser/ "s3://$S3_BUCKET" --profile "$AWS_PROFILE" || error "S3 sync failed"
log "Frontend synced to S3"

# ── Step 7: CloudFront invalidation ──
log "Invalidating CloudFront..."
aws cloudfront create-invalidation \
  --distribution-id "$CF_DISTRIBUTION" \
  --paths "/*" \
  --profile "$AWS_PROFILE" || error "CloudFront invalidation failed"
log "CloudFront invalidation created"

# ── Step 8: Verify ──
log "Verifying deployment..."
sleep 5
HEALTHY=true
ssh "$EC2_HOST" "
  BE=\$(curl -s -o /dev/null -w '%{http_code}' http://localhost:8080/actuator/health 2>/dev/null || echo '000')
  GE=\$(curl -s -o /dev/null -w '%{http_code}' http://localhost:8081/actuator/health 2>/dev/null || echo '000')
  echo \"Backend: \$BE\"
  echo \"Gateway: \$GE\"
  if [ \"\$BE\" != \"200\" ] || [ \"\$GE\" != \"200\" ]; then
    echo 'WARNING: unhealthy'
    sudo systemctl status tsx-backend --no-pager -l 2>&1 | tail -3
    sudo systemctl status tsx-gateway --no-pager -l 2>&1 | tail -3
  fi
" || HEALTHY=false

if [ "$HEALTHY" = true ]; then
  log "All services healthy"
fi

# ── Post-deploy: Email Configuration ──
# After deploying, configure the global SMTP service:
#   1. Login as Super Admin at https://*.tsxsoftlond.com
#   2. Go to Config → Correo  (/admin/email-settings)
#   3. Select "AWS SES" as provider
#   4. Fill in:
#      - Access Key ID:     (generate from IAM or AWS SES SMTP)
#      - Secret Access Key: (generate from IAM or AWS SES SMTP)
#      - AWS Region:        us-east-1
#      - Sender email:      notificaciones@tudominio.com
#      - Sender name:       TSX Notificaciones
#   5. Check "Activar este proveedor" and click Guardar
#   6. Optionally send a test email to verify
# Server: email-smtp.us-east-1.amazonaws.com :587
#
# The active config survives redeploys (stored in DB, not code).
# Run `bash deploy/deploy.sh` from the project root to build + deploy.

log "===== Deploy $TIMESTAMP complete ====="
