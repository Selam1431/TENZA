# Stage 1: Build the Java application
FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /app

COPY pom.xml .
RUN mvn dependency:go-offline -B

COPY src ./src

# Tests run separately (they start their own PostgreSQL with Testcontainers): mvn test
RUN mvn clean package -DskipTests -B

# Stage 2: Run the Java application as a non-root user
FROM eclipse-temurin:21-jre

WORKDIR /app

RUN groupadd --system tenza && useradd --system --gid tenza --no-create-home tenza

COPY --from=build /app/target/*.jar app.jar

USER tenza

EXPOSE 8080

ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
