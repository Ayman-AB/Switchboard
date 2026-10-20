# Setup local

- JDK 21 (Temurin)
- WildFly 41
- PostgreSQL 17, base switchboard, user ayman
- Deploy: .\mvnw clean package wildfly:deploy (dans backend)
- Frontend: npm run dev, avec NEXT_PUBLIC_API_URL=http://localhost:8080/switchboard/api
