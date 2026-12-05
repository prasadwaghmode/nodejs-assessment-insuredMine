# Node.js Technical Assessment

**Stack:** JavaScript, Node.js, Express.js, MongoDB, Mongoose, Worker Threads and PM2.

## Overview

This project implements both tasks in the technical assessment:
- CSV/XLSX policy data import into MongoDB using a Worker Thread.
- Policy search by username and policy aggregation by user.
- Node.js process CPU monitoring with automatic restart through PM2.
- Scheduled message insertion into MongoDB.

## Assessment Coverage

| Requirement | Implementation |
|---|---|
| CSV/XLSX upload using Worker Threads | `POST /api/upload` |
| Search policy information | `GET /api/policies/search?username=Lura` |
| Aggregate policies by user | `GET /api/policies/aggregate` |
| Separate Agent, User, User Account, LOB, Carrier and Policy collections | MongoDB models |
| CPU monitoring and automatic restart | CPU monitor service + PM2 |
| Schedule message by day and time | `POST /api/messages/schedule` |

## MongoDB Collections

Assessment collections: `agents`, `users`, `user_accounts`, `lobs`, `carriers`, `policies`.

Task 2 collections: `scheduled_messages`, `messages`.

Policy documents reference the related user, LOB and carrier. Policy imports use upserts based on policy number to avoid duplicate policy records.

## API Reference

Base URL: `http://localhost:5000`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/upload` | Upload CSV/XLSX (`multipart/form-data`, key: `file`) |
| GET | `/api/policies/search?username=Lura` | Search policies |
| GET | `/api/policies/aggregate` | Aggregate policies by user |
| GET | `/api/policies/user/:userId` | Get a user's policies |
| POST | `/api/messages/schedule` | Schedule a message |
| GET | `/api/messages` | List scheduled and inserted messages |

### Schedule request

```json
{
  "message": "Assessment reminder",
  "day": "2026-12-10",
  "time": "14:30"
}
```

Date format: `YYYY-MM-DD`. Time format: 24-hour `HH:mm`. The default timezone is `Asia/Kolkata`. The scheduler checks due messages every minute, so insertion may occur within approximately one minute of the requested time.

## CPU Monitoring

The CPU monitor measures Node.js process CPU usage every 5 seconds by default. It exits the process when usage is at least 70% for 3 consecutive samples. PM2 detects the exit and restarts the application.

The CPU monitor detects the threshold; PM2 manages the process restart.

## Configuration

Configure `.env` using `.env.example` as a reference:

- `MONGO_URI` – MongoDB connection string
- `PORT` – API port
- `TIME_ZONE` – scheduling timezone
- `CPU_MONITOR_ENABLED` – enable/disable monitoring
- `CPU_THRESHOLD` – threshold percentage (default `70`)
- `CPU_SAMPLE_INTERVAL_MS` – sampling interval (default `5000`)
- `CPU_THRESHOLD_CONSECUTIVE_SAMPLES` – consecutive samples (default `3`)

## Setup

**Prerequisites:** Node.js 18+, npm, MongoDB and PM2.

```bash
npm install
npm run dev
```

Run with PM2:

```bash
npm install -g pm2
pm2 start ecosystem.config.js
pm2 status
pm2 logs nodejs-assessment
```

## Notes

- The supplied dataset has no dedicated `username` column. The search parameter is matched against first name, email and phone.
- The scheduler is designed for a single application instance. Multi-instance deployments require distributed locking or a job queue.
- Environment variables are configured through `.env`. Refer to `.env.example` for the required configuration.
- The `.env` file is excluded from version control for security reasons. Configure your own MongoDB connection and other environment variables before running the application.
- The Postman collection is available at `postman/NodeJS-Assessment.postman_collection.json`. Select the assessment CSV/XLSX file in the upload request.