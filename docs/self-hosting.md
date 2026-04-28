# Self-Hosting KARMA Protocol

KARMA Protocol is designed to be fully self-hostable. By self-hosting, you own all evaluation data and control your organization's security boundaries.

## Architecture Prerequisites

To run KARMA, you need:
1. **PostgreSQL database** (Stores orgs, agents, scores, and evaluation history)
2. **Redis instance** (Caches external public endpoints, rate limiting)
3. **Node.js environment** (Runs the API and Dashboard)

## Deployment Options

### Option 1: Docker Compose (Quickest)

The fastest way to get everything running on a single server (like a DigitalOcean droplet or AWS EC2 instance).

1. Clone the repository:
   ```bash
   git clone https://github.com/karma-protocol/karma-protocol
   cd karma-protocol
   ```

2. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

3. Start the stack:
   ```bash
   docker-compose up -d
   ```

This will start PostgreSQL on `localhost:5432` and Redis on `localhost:6379`. For production, you must edit `.env` and `docker-compose.yml` to set secure passwords.

### Option 2: Managed Platforms (Vercel & Railway/Render)

For a highly available production setup:

#### 1. Setup Databases
* Provision a Postgres database (e.g., Supabase, Neon)
* Provision a Redis instance (e.g., Upstash)

#### 2. Deploy API (`apps/api`)
Deploy `apps/api` to a container or Node platform like Railway, Render, or Fly.io.

**Environment Variables:**
* `DATABASE_URL`: Your Postgres connection string
* `REDIS_URL`: Your Redis connection string
* `PORT`: `3001` (or let the platform inject it)

**Build and Run Commands:**
* Build: `npm run build --workspace=apps/api`
* Start: `npm run start --workspace=apps/api`

#### 3. Deploy Dashboard (`apps/web`)
Deploy `apps/web` to Vercel, Netlify, or any Next.js-compatible host.

**Environment Variables:**
* `NEXT_PUBLIC_API_URL`: The public HTTPS URL of your deployed API from step 2

**Build and Run Commands:**
* Build: `npm run build --workspace=apps/web`
* Start: `npm run start --workspace=apps/web`

## Migrating the Database

Before your API can serve requests, you must run migrations to create the schema.

Locally:
```bash
npm run migrate --workspace=apps/api
```

In production, ensure you run this command securely in the environment where your API is deployed before sending traffic to the service.

## Security Considerations

1. **API Keys**: Make sure your database connection is strictly private. API Keys are generated locally and stored as encrypted bcrypt hashes.
2. **Redis**: Using TLS (`rediss://`) is highly recommended for caching.
3. **Puppeteer**: The `apps/api` uses Puppeteer to export PDFs. In lightweight cloud containers, ensure necessary Chromium dependencies are available via buildpacks or docker images.
