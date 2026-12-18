package com.switchboard.config;

import org.flywaydb.core.Flyway;

public final class DatabaseMigrator {
    private DatabaseMigrator() {
    }

    public static void main(String[] args) {
        String host = requiredEnvironmentVariable("DB_HOST");
        String port = System.getenv().getOrDefault("DB_PORT", "5432");
        String database = requiredEnvironmentVariable("DB_NAME");
        String username = requiredEnvironmentVariable("DB_USER");
        String password = requiredEnvironmentVariable("DB_PASSWORD");
        String sslMode = System.getenv().getOrDefault("DB_SSL_MODE", "require");
        boolean baselineExistingSchema = Boolean.parseBoolean(
                System.getenv().getOrDefault("FLYWAY_BASELINE_ON_MIGRATE", "false"));

        String jdbcUrl = "jdbc:postgresql://%s:%s/%s?sslmode=%s".formatted(host, port, database, sslMode);
        Flyway.configure()
                .dataSource(jdbcUrl, username, password)
                .locations("classpath:db/migration")
                .baselineOnMigrate(baselineExistingSchema)
                .baselineVersion("1")
                .load()
                .migrate();
    }

    private static String requiredEnvironmentVariable(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("Required environment variable is not set: " + name);
        }
        return value;
    }
}
