# Agent notes

- Backend tests: `cd backend && .venv/bin/pytest` (venv created from `requirements.txt`).
- Dev proxy must target `http://127.0.0.1:8000`, not `localhost`. Vite is IPv6-only here, and `localhost` fails the proxy with HTTP 500 because uvicorn listens on IPv4.
- Frontend build: `cd frontend && npm run build` (Node 18 is enough; Vite is pinned to 5.4.21 for that).
- Docker is not installed in this environment. kubectl is installed, but the local API server was not reachable, so `kubectl apply --dry-run=client` could not validate manifests.
