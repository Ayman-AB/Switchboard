#!/bin/sh
set -eu

: "${DB_HOST:?Set DB_HOST to the PostgreSQL host}"
: "${DB_NAME:?Set DB_NAME to the PostgreSQL database name}"
: "${DB_USER:?Set DB_USER to the PostgreSQL username}"
: "${DB_PASSWORD:?Set DB_PASSWORD to the PostgreSQL password}"
: "${CORS_ALLOWED_ORIGINS:?Set CORS_ALLOWED_ORIGINS to the frontend origin}"

java -cp "/opt/switchboard/WEB-INF/classes:/opt/switchboard/WEB-INF/lib/*" \
    com.switchboard.config.DatabaseMigrator

exec /opt/jboss/wildfly/bin/standalone.sh \
    -b 0.0.0.0 \
    -bmanagement 127.0.0.1 \
    -Djboss.http.port="${PORT:-8080}"
