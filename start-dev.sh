#!/bin/bash
# TSX Dev Startup Script
# Start: ./start-dev.sh
# Stop:  ./start-dev.sh stop

JAVA_HOME=/Library/Java/JavaVirtualMachines/temurin-21.jdk/Contents/Home
BACKEND_JAR=multitenant-backend/target/multitenant-backend-0.0.1-SNAPSHOT.jar
GATEWAY_JAR=multitenant-gateway/target/multitenant-gateway-0.0.1-SNAPSHOT.jar
FRONTEND_DIR=multitenant-frontend
TSX_DIR=/Users/imac/Desktop/opencode/tsx

stop() {
  echo "Stopping all services..."
  screen -S tsx-backend -X quit 2>/dev/null
  screen -S tsx-gateway -X quit 2>/dev/null
  screen -S tsx-frontend -X quit 2>/dev/null
  echo "All services stopped"
  exit 0
}

if [ "$1" = "stop" ]; then
  stop
fi

echo "=== TSX Dev Environment ==="

# Check databases
echo "[1/4] Checking databases..."
pg_isready -q 2>/dev/null && echo "  ✓ PostgreSQL" || echo "  ✗ PostgreSQL not running"
mongosh --quiet --eval "db.runCommand({ping:1}).ok" 2>/dev/null | grep -q 1 && echo "  ✓ MongoDB" || echo "  ✗ MongoDB not running"
redis-cli ping 2>/dev/null | grep -q PONG && echo "  ✓ Redis" || echo "  ✗ Redis not running"

# Build if needed
if [ ! -f "$TSX_DIR/$BACKEND_JAR" ]; then
  echo "[2/4] Building backend..."
  cd "$TSX_DIR" && $JAVA_HOME/bin/java -version 2>&1 | head -1
  cd "$TSX_DIR/multitenant-backend" && mvn clean package -DskipTests -q
fi

if [ ! -f "$TSX_DIR/$GATEWAY_JAR" ]; then
  echo "[3/4] Building gateway..."
  cd "$TSX_DIR/multitenant-gateway" && mvn clean package -DskipTests -q
fi

# Start services
echo "[4/4] Starting services..."
cd "$TSX_DIR"

screen -dmS tsx-backend $JAVA_HOME/bin/java -jar $BACKEND_JAR
echo "  ✓ Backend (port 8080)"

screen -dmS tsx-gateway $JAVA_HOME/bin/java -jar $GATEWAY_JAR
echo "  ✓ Gateway (port 8081)"

screen -dmS tsx-frontend bash -c "cd $FRONTEND_DIR && npx ng serve --host 0.0.0.0 --port 4200 --proxy-config proxy.conf.json"
echo "  ✓ Frontend (port 4200)"

echo ""
echo "=== Ready ==="
echo "  Frontend : http://localhost:4200"
echo "  Gateway  : http://localhost:8081"
echo "  Backend  : http://localhost:8080"
echo ""
echo "  Credentials: admin / Admin123!"
echo "  Tenants: default, demo"
echo ""
echo "  To stop: ./start-dev.sh stop"