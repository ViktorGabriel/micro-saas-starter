#!/bin/sh
set -e

# Aplica migrações pendentes antes de subir o servidor (idempotente).
echo "[entrypoint] Aplicando migrações em ${DATABASE_URL}..."
(cd /app/migrate && node node_modules/prisma/build/index.js migrate deploy)

exec "$@"
