#!/bin/sh
set -eu

: "${DB_JDBC_URL:?Set DB_JDBC_URL to the Neon JDBC URL with sslmode=require}"
: "${DB_USER:?Set DB_USER to the Neon database user}"
: "${DB_PASSWORD:?Set DB_PASSWORD to the Neon database password}"

exec /opt/jboss/wildfly/bin/standalone.sh -b 0.0.0.0