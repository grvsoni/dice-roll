# Dice

Two services: a FastAPI backend checks the dice count, and a React/Three.js frontend drops that many dice. Once they lie flat, the top faces are read and summed.

## Local development

```sh
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000
```

```sh
cd frontend
npm install
npm run dev
```

Open the Vite URL. The dev server proxies `/api` to `http://127.0.0.1:8000`. Use `127.0.0.1` rather than `localhost`: uvicorn binds IPv4 only, and `localhost` on this Mac resolves to IPv6.

## Kubernetes (Rancher Desktop)

Manifests are in `k8s/`. They use local image names and `imagePullPolicy: IfNotPresent`, so the images must already exist in the cluster runtime. They are not pulled from a registry.

Build with the same runtime Rancher Desktop is using (dockerd or containerd):

```sh
docker build -t dice-backend:local ./backend
docker build -t dice-frontend:local ./frontend
kubectl apply -f k8s/
kubectl -n dice port-forward svc/frontend 8080:80
```

Then open `http://localhost:8080`. nginx in the frontend image proxies `/api` to the backend Service, so the browser only talks to one origin.

`IfNotPresent` only works after those images exist in the cluster's container runtime. If the cluster uses containerd rather than Docker, import the images into that runtime before applying.
