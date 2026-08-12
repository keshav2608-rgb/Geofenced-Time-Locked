# Anonymous Geofenced Time-Locked Messages
## End-to-End Engineering Architecture & SSH Deployment Guide

![Build Status](https://img.shields.io/badge/build-passing-brightgreen)
![Security](https://img.shields.io/badge/encryption-AES--256--GCM-blue)
![Database](https://img.shields.io/badge/database-PostgreSQL_16_%2B_PostGIS_3.4-blue)
![Stack](https://img.shields.io/badge/stack-Next.js_14_%7C_Express_%7C_TypeScript-emerald)

---

## 📌 Project Overview

**GeoTimeLock** is a privacy-first monorepo platform where anonymous messages are anchored to real-world geographical locations and time rules. Messages are readable **only** when their defined time and/or geofence conditions are met.

### Core Guarantees:
1. **Server-Side Authorization Authority**: The browser client is never trusted to determine if a message is unlocked. The server evaluates user GPS coordinates and timestamp before decrypting payload.
2. **At-Rest Encryption**: Secret content is encrypted using **AES-256-GCM** prior to PostgreSQL insertion. Ciphertext is stored alongside PostGIS geography points (`GEOGRAPHY(Point, 4326)`).
3. **Privacy by Default**: Anonymous session tokens (`HttpOnly` cookies) track rate limits without storing user PII or location history.

---

## 📁 Repository Structure

```text
geo-time-lock/
├── apps/
│   ├── web/                     # Next.js 14 App Router, Tailwind CSS, Lucide
│   │   ├── src/app/
│   │   │   ├── create/          # Message creation with GPS target & time picker
│   │   │   ├── map/             # PostGIS ST_DWithin spatial search UI
│   │   │   └── message/[id]/    # Server-side authorization & decryption view
│   │   └── Dockerfile
│   └── api/                     # Node.js + Express + TypeScript Backend
│       ├── src/
│       │   ├── config/          # Zod-validated environment config
│       │   ├── db/              # Prisma & Redis singletons
│       │   ├── middleware/      # Anonymous session & Redis sliding rate limiter
│       │   ├── modules/
│       │   │   └── messages/    # PostGIS spatial queries & Unlock evaluation service
│       │   └── server.ts        # Express server & health check endpoints
│       ├── prisma/schema.prisma # PostGIS models & indexes
│       └── Dockerfile
├── packages/
│   ├── crypto/                  # AES-256-GCM symmetric envelope encryption module
│   └── shared/                  # Shared Zod schemas, TypeScript types, and enums
├── infrastructure/
│   └── nginx/nginx.conf         # Reverse proxy configuration
├── docker-compose.yml           # Local dev Docker Compose (PostGIS + Redis)
├── docker-compose.prod.yml      # Production stack (Nginx + Web + API + PostGIS + Redis)
└── pnpm-workspace.yaml
```

---

## ⚡ Quickstart — Local Development

### 1. Prerequisites
- **Node.js** >= 20.0.0
- **pnpm** >= 8.0.0 (`corepack enable && corepack prepare pnpm@latest --activate`)
- **Docker Desktop** (for PostGIS and Redis)

### 2. Install Dependencies
```bash
pnpm install
```

### 3. Start Database & Redis Services
```bash
docker compose up -d
```
Verify running containers (`geo_postgres` on port 5432, `geo_redis` on port 6379):
```bash
docker ps
```

### 4. Configure Environment Variables
Copy example environment file:
```bash
cp .env.example .env
```

Ensure `ENCRYPTION_KEY` is a valid 64-character hex string (32 bytes). You can generate one via OpenSSL:
```bash
openssl rand -hex 32
```

### 5. Run Database Migrations
```bash
pnpm db:generate
pnpm db:migrate
```

### 6. Start Local Applications
```bash
pnpm dev
```
- **Frontend App**: `http://localhost:3000`
- **Backend API**: `http://localhost:4000`
- **Health Check**: `http://localhost:4000/health/ready`

---

## 🛠️ PostGIS Spatial Query Mechanics

Messages are indexed using a **GiST spatial index** on the geography column. Nearby candidate lookup is executed natively in PostGIS using `ST_DWithin` and distances are computed with `ST_Distance`:

```sql
SELECT 
  id,
  "unlockRadiusMeters",
  "unlockType",
  "unlockAt",
  ST_Distance(
    location,
    ST_SetSRID(ST_MakePoint($longitude, $latitude), 4326)::geography
  ) AS distance_meters
FROM messages
WHERE ST_DWithin(
  location,
  ST_SetSRID(ST_MakePoint($longitude, $latitude), 4326)::geography,
  $searchRadiusMeters
)
AND status = 'ACTIVE'
ORDER BY distance_meters ASC;
```

---

## 🔐 Server-Side Unlock Authorization Engine

When a client queries `GET /api/messages/:id?lat=X&lng=Y`:

1. **Expiration Verification**: If `now() > expiresAt`, returns `404` or `MESSAGE_EXPIRED`.
2. **Time Evaluation**:
   - `TIME` / `TIME_AND_LOCATION`: Validates `now() >= unlockAt`.
3. **Location Evaluation**:
   - `LOCATION` / `TIME_AND_LOCATION`: Validates `distance_meters <= unlockRadiusMeters`.
4. **Decryption Gate**:
   - **If Authorized**: Backend decrypts payload with AES-256-GCM using `ENCRYPTION_KEY` and returns plaintext.
   - **If Locked**: Backend strips ciphertext and returns metadata only (`distanceMeters`, `unlockAt`, `locked: true`).

---

## 🚀 SSH Production VPS Deployment Workflow

### Recommended Architecture
```text
  Internet (HTTPS :443)
           │
           ▼
     ┌───────────┐
     │   Nginx   │ (SSL Termination via Let's Encrypt)
     └─────┬─────┘
           │
     ┌─────┴─────────────┐
     ▼                   ▼
┌───────────┐       ┌───────────┐
│ Next.js   │       │ Express   │
│   Web     │       │   API     │
└───────────┘       └─────┬─────┘
                          │
            ┌─────────────┴─────────────┐
            ▼                           ▼
      ┌───────────┐               ┌───────────┐
      │  PostGIS  │               │   Redis   │
      └───────────┘               └───────────┘
```

### Step 1: Generate SSH Key & Connect to VPS
On your local machine:
```bash
ssh-keygen -t ed25519 -C "admin@geotimelock.com"
ssh ubuntu@YOUR_VPS_IP
```

### Step 2: System Preparation & Firewall Setup
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl docker.io docker-compose-v2 ufw

# Configure Firewall (Allow SSH, HTTP, HTTPS only)
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### Step 3: Clone Repository & Configure Production Secrets
```bash
cd /opt
sudo git clone https://github.com/your-username/geo-time-lock.git
sudo chown -R $USER:$USER /opt/geo-time-lock
cd /opt/geo-time-lock

cp .env.example .env
nano .env
```
*Make sure to set strong passwords for `POSTGRES_PASSWORD`, `SESSION_SECRET`, and generate a 32-byte hex `ENCRYPTION_KEY`.*

### Step 4: Build & Launch Production Stack
```bash
docker compose -f docker-compose.prod.yml up -d --build
```

### Step 5: Run Production Database Migrations
```bash
docker compose -f docker-compose.prod.yml exec api npx prisma migrate deploy
```

---

## 🧪 Testing Checklist

- [x] **Unit Tests**: AES-256-GCM encryption/decryption validation.
- [x] **Unlock Engine**: Time condition, geofence radius, and combined rules.
- [x] **Security Audit**: Verified locked API requests never transmit ciphertext.
- [x] **Spatial Search**: Verified `ST_DWithin` queries with GiST spatial indexing.

---

## 📄 License

MIT License. Designed for privacy-first geospatial research and resilient time-capsule applications.
