# Docker

## Services

| Service | Image | Published | Health check |
|---|---|---|---|
| `frontend` | nginx serving the Vite build, proxying `/api` | `${FRONTEND_PORT:-3000}` | `wget /` |
| `backend` | Spring Boot (non-root) | `127.0.0.1:${BACKEND_PORT:-8080}` | `/actuator/health/readiness` |
| `ai-service` | FastAPI (non-root) | not published | `/health` |
| `database` | postgres:17 | not published | `pg_isready` |
| `pgadmin` (dev only) | dpage/pgadmin4:9 | `127.0.0.1:5050` | |
| `ollama` (profile `ollama`) | ollama/ollama | not published | |

Start order: database → backend (waits for a healthy database) → frontend (waits for a healthy backend). The AI service starts alongside and fetches the menu on first use.

## Commands

```bash
docker compose up --build                                            # production-style
docker compose -f compose.yaml -f compose.dev.yaml up --build --watch  # development
docker compose --profile ollama up --build                            # also run Ollama in Docker
docker compose down                                                   # stop (keeps data)
```

`docker compose down -v` also deletes the database volume and every order in it.

## Development (Compose Watch)

| Service | On change |
|---|---|
| backend `src/` | sync and restart |
| backend `pom.xml` | rebuild |
| ai-service `app/` | sync; uvicorn reloads |
| frontend `src/`, `public/` | sync; Vite hot-reloads |
| `package.json`, `requirements.txt` | rebuild |

## Ollama

By default the AI service calls Ollama on your computer at `host.docker.internal:11434`. To run it in Docker instead, use the `ollama` profile, set `OLLAMA_URL=http://ollama:11434`, then pull the model once: `docker compose exec ollama ollama pull llama3.2:3b`.
