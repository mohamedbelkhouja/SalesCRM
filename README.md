# SalesCRM — Commercial Relationship & Appointment Management

SalesCRM is a full-stack Customer Relationship Management (CRM) web application focused on tracking commercial interactions, managing follow-up reminders, scheduling client appointments, and analyzing sales conversion metrics.

---

## 🛠 Tech Stack & Architecture

- **Frontend (`/frontend`):** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Axios, Recharts
- **Backend (`/backend-nestjs`):** NestJS 10, TypeScript, Prisma ORM 5, Passport JWT, `class-validator`, `@nestjs/schedule`, Nodemailer
- **Database:** PostgreSQL (cloud production on Neon, with a backup MySQL Prisma schema at `backend-nestjs/prisma/schema.mysql.prisma` for local XAMPP)
- **Deployment:** Vercel (Frontend) + Render (Backend API) + Neon (PostgreSQL)

### Backend Modular Structure (`backend-nestjs/src/`)

```text
backend-nestjs/
├── prisma/
│   ├── schema.prisma         # Active PostgreSQL schema
│   ├── schema.mysql.prisma   # Local MySQL / XAMPP reference schema
│   └── seed.js               # Idempotent production/dev database seeder
├── src/
│   ├── common/               # Decorators (@Roles, @CurrentUser), Guards (JWT, Roles), Filters
│   ├── database/             # PrismaService & DatabaseModule
│   ├── modules/
│   │   ├── auth/             # JWT authentication & password management
│   │   ├── users/            # Sales rep account management (Admin)
│   │   ├── services/         # Service / product catalog
│   │   ├── clients/          # Client portfolio & regional scoping
│   │   ├── contacts/         # Commercial interactions & auto-reminders
│   │   ├── rappels/          # Follow-up reminders & status tracking
│   │   ├── rendez-vous/      # Appointment scheduling & outcomes
│   │   ├── notifications/    # In-app alert system
│   │   ├── activity-logs/    # Audit trail (Admin)
│   │   ├── statistics/       # Dashboard KPIs & conversion analytics
│   │   ├── scheduler/        # Automated cron checks (@nestjs/schedule)
│   │   └── mail/             # Nodemailer SMTP email notifications
│   ├── app.controller.ts     # Health check endpoint (GET /api/health)
│   ├── app.module.ts
│   └── main.ts               # Global /api prefix, CORS, ValidationPipe
└── package.json
```

---

## 🚀 Local Development Setup

### 1. Backend (`backend-nestjs`)

```bash
cd backend-nestjs
cp .env.example .env
# Edit .env with your DATABASE_URL and JWT_SECRET
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run start:dev
```
The API listens on `http://localhost:8000/api`.

### 2. Frontend (`frontend`)

```bash
cd frontend
cp .env.example .env
# VITE_API_URL=http://127.0.0.1:8000/api
npm install
npm run dev
```
The web app runs on `http://localhost:5173`.

---

## 🔐 Default Seeded Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@crm.com` | `admin123` |
| **Commercial** | `jean@crm.com` | `comm123` |
| **Commercial** | `sophie@crm.com` | `comm123` |
