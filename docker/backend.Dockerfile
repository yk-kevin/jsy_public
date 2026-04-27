FROM maven:3.9-eclipse-temurin-21 AS build

ARG SERVICE_MODULE
WORKDIR /workspace
COPY . .
RUN mvn -q -pl services/${SERVICE_MODULE} -am -Dmaven.test.skip=true package

FROM eclipse-temurin:21-jre

WORKDIR /app
ARG SERVICE_MODULE
COPY --from=build /workspace/services/${SERVICE_MODULE}/target/*.jar /app/app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]

