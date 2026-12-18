FROM maven:3.9.9-eclipse-temurin-21 AS build

WORKDIR /workspace
COPY pom.xml .
COPY src ./src
RUN mvn -B clean verify dependency:copy-dependencies \
    -DincludeArtifactIds=postgresql \
    -DincludeScope=runtime \
    -DoutputDirectory=target/postgres-driver \
    && mkdir -p target/exploded \
    && cd target/exploded \
    && jar -xf ../switchboard.war

FROM quay.io/wildfly/wildfly:41.0.0.Final-jdk21

USER root
RUN mkdir -p /opt/jboss/wildfly/modules/org/postgresql/main /opt/switchboard/WEB-INF
COPY --from=build /workspace/target/postgres-driver/postgresql-42.7.7.jar /opt/jboss/wildfly/modules/org/postgresql/main/
COPY config/postgresql-module.xml /opt/jboss/wildfly/modules/org/postgresql/main/module.xml
COPY config/configure-datasource.cli /opt/switchboard/configure-datasource.cli
RUN /opt/jboss/wildfly/bin/jboss-cli.sh --file=/opt/switchboard/configure-datasource.cli \
    && rm /opt/switchboard/configure-datasource.cli

COPY --from=build /workspace/target/switchboard.war /opt/jboss/wildfly/standalone/deployments/
COPY --from=build /workspace/target/exploded/WEB-INF/classes /opt/switchboard/WEB-INF/classes
COPY --from=build /workspace/target/exploded/WEB-INF/lib /opt/switchboard/WEB-INF/lib
COPY docker-entrypoint.sh /opt/switchboard/docker-entrypoint.sh
RUN chmod 755 /opt/switchboard/docker-entrypoint.sh \
    && chown -R jboss:root /opt/switchboard

USER jboss
EXPOSE 8080
ENTRYPOINT ["/opt/switchboard/docker-entrypoint.sh"]
