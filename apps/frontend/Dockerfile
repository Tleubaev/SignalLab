FROM node:20-bookworm-slim

WORKDIR /workspace

COPY apps/frontend/package.json ./apps/frontend/
RUN cd apps/frontend && npm install

WORKDIR /workspace/apps/frontend
COPY apps/frontend ./

EXPOSE 3000
