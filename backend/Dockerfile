FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /workspace
COPY pom.xml .
COPY src ./src
RUN mvn -B -DskipTests package dependency:copy-dependencies \
    -DincludeArtifactIds=postgresql \
    -DincludeScope=provided \
    -DoutputDirectory=target/postgresql-driver

FROM quay.io/wildfly/wildfly:41.0.1.Final-1-jdk21

USER root
RUN mkdir -p /opt/jboss/wildfly/modules/org/postgresql/main
COPY --from=build /workspace/target/postgresql-driver/postgresql-42.7.7.jar \
    /opt/jboss/wildfly/modules/org/postgresql/main/postgresql.jar
COPY config/postgresql-module.xml /opt/jboss/wildfly/modules/org/postgresql/main/module.xml
RUN chown -R jboss:root /opt/jboss/wildfly/modules/org/postgresql

USER jboss
COPY config/configure-datasource.cli /tmp/configure-datasource.cli
RUN DB_JDBC_URL=jdbc:postgresql://localhost:5432/switchboard \
    DB_USER=build DB_PASSWORD=build \
    /opt/jboss/wildfly/bin/jboss-cli.sh --file=/tmp/configure-datasource.cli

COPY --from=build --chown=jboss:root /workspace/target/switchboard.war \
    /opt/jboss/wildfly/standalone/deployments/switchboard.war
COPY docker-entrypoint.sh /opt/jboss/wildfly/docker-entrypoint.sh

EXPOSE 8080
CMD ["/bin/sh", "/opt/jboss/wildfly/docker-entrypoint.sh"]
