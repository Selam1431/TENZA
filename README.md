# TENZA

TENZA is a pizza ordering app with two Ethiopian signature pizzas, a pizza builder, Ethiopian coffee, and TENZA Intelligence: USDA-based nutrition estimates, goal-based recommendations and a question-answering assistant.

The repository holds two separate things:

| Part | Where | Notes |
|---|---|---|
| Original command-line app | `src/`, `pom.xml`, `receipts/` | The Java capstone. Unchanged by the full-stack work. |
| Full-stack app | `backend/`, `frontend/`, `ai-service/`, `compose*.yaml` | Spring Boot API, React website, Python AI service, PostgreSQL. |

## Run it with Docker

You need Docker Desktop (or Docker Engine with Compose v2).

```bash
cp .env.example .env        # then set DB_PASSWORD and PGADMIN_PASSWORD
docker compose up --build
```

Open **http://localhost:3000**. The API's Swagger UI is at http://localhost:8080/swagger-ui.html.

For development with live reload (Vite on http://localhost:5173, pgAdmin on http://localhost:5050):

```bash
docker compose -f compose.yaml -f compose.dev.yaml up --build --watch
```

### Turning on the language model (optional)

Everything works without a language model: nutrition and recommendations are calculated, and the assistant answers with built-in rules. To let a local model understand free-form questions and word the answers:

1. Install [Ollama](https://ollama.com) on your computer.
2. `ollama pull llama3.2:3b` (about 2 GB download; runs on CPU, faster with 8 GB+ RAM or a GPU).
3. Restart the stack. The site's Intelligence page says when the model is in use.

The model never supplies numbers: every calorie, gram and price comes from code and the backend. See [docs/AI_SERVICE.md](docs/AI_SERVICE.md).

## Run the parts without Docker

| Part | Command | Needs |
|---|---|---|
| Database | `docker compose up database` (or any PostgreSQL 17) | |
| Backend | `cd backend && ./mvnw spring-boot:run` | Java 21, `SPRING_DATASOURCE_URL/USERNAME/PASSWORD` |
| AI service | `cd ai-service && pip install -r requirements.txt && uvicorn app.main:app --port 8000` | Python 3.12+ |
| Frontend | `cd frontend && npm install && npm run dev` | Node 20.19+ or 22.12+ |

## Configuration

All settings come from environment variables; `.env.example` lists every one with a comment. Secrets (database password, an optional Anthropic API key) live only in `.env`, which git ignores. The browser never receives a key.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [API](docs/API.md)
- [AI service](docs/AI_SERVICE.md) and [nutrition data sources](docs/DATA_SOURCES.md)
- [Database and migrations](docs/DATABASE.md)
- [Docker](docs/DOCKER.md)
- [Testing](docs/TESTING.md)
- [Known limitations](docs/LIMITATIONS.md)

Photography is from Unsplash (credited in the app). TENZA is a student project by Selamawit Gebnanaw; the restaurant, its hours and its location are not real.
