FROM node:20-bookworm-slim

WORKDIR /workspace

RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

COPY prisma ./prisma
COPY apps/backend/package.json ./apps/backend/
RUN cd apps/backend && npm install

WORKDIR /workspace/apps/backend
COPY apps/backend ./

EXPOSE 3001
