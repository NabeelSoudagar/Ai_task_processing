# AI Task Processing Platform

This repository contains the complete solution for the AI Task Processing Platform assignment, following the MERN stack with a Python worker, Docker, Kubernetes, and GitOps via Argo CD.

## Architecture

Please reference `architecture.md` in the root of this repository for explanations on:
- Worker scaling strategy
- High volume task handling
- Database indexing strategy
- Redis failure handling
- Staging and production environment deployments

## Directory Structure

- `apps/backend/`: Node.js + Express API with Mongoose and standard Redis queue. JWT Auth, rate limiting, and helmet included.
- `apps/frontend/`: Next.js 15 (App Router) interface. Implements user registration, login, and a polling dashboard for tasks.
- `apps/worker/`: Python 3 script consuming from Redis queue and updating MongoDB task documents.
- `infra/`: Kubernetes YAML definitions for the entire stack, ready to be deployed by Argo CD.
- `.github/workflows/`: GitHub Actions CI/CD to build Docker images and update the GitOps infrastructure tags.

## Local Development (Docker Compose)

You can spin up the entire application stack locally using `docker-compose`:

```bash
docker-compose build
docker-compose up -d
```

Services exposed:
- **Frontend UI**: http://localhost:3000
- **Backend API**: http://localhost:5000/api
- **MongoDB**: localhost:27017
- **Redis**: localhost:6379

## Kubernetes & Argo CD Deployment

### 1. Requirements
Ensure you have a Kubernetes cluster (like k3s, minikube, or Docker Desktop) running, and `kubectl` configured.

### 2. Install Argo CD
To install Argo CD in your cluster:

```bash
kubectl create namespace argocd
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
```

Wait until all Argo CD pods are running:
```bash
kubectl get pods -n argocd -w
```

### 3. Deploy the Application Stack
Submit the Argo CD application manifest which points to the `infra` folder of this repository (make sure to replace the `repoURL` in `infra/argocd-app.yaml` to point to your git repository if running remotely).

```bash
kubectl apply -f infra/argocd-app.yaml
```

Argo CD will automatically sync the `ai-platform` namespace, configs, secrets, databases, and the microservices.

### 4. CI/CD
The `.github/workflows/ci.yml` demonstrates a full pipeline:
1. Builds multi-stage Dockerfiles for backend, frontend, and worker.
2. Pushes them to a container registry.
3. Automatically modifies `infra/manifests.yaml` with the newly built image tags and commits back to the repo, triggering Argo CD to sync.
