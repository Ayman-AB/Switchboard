package com.switchboard.config;

import jakarta.annotation.sql.DataSourceDefinition;
import jakarta.ejb.Singleton;
import jakarta.ejb.Startup;

@DataSourceDefinition(
        name = "java:app/jdbc/featureflags",
        className = "org.postgresql.ds.PGSimpleDataSource",
        serverName = "localhost",
        portNumber = 5432,
        databaseName = "switchboard",
        user = "ayman",
        password = "ayman")
@Singleton
@Startup
public class DatabaseConfig {
}