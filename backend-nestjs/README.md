# Sales CRM — Backend NestJS / TypeScript / Prisma

Backend moderne de remplacement pour Sales CRM, développé avec **NestJS**, **TypeScript** et **Prisma ORM**, connecté à la base de données MySQL existante (`sales_crm`).

Ce backend reproduit **à 100% le contrat d'API de l'ancien backend Laravel** (mêmes URLs `/api/*`, mêmes formats JSON, mêmes codes d'état, mêmes messages d'erreur et même structure d'authentification). Le frontend React peut s'y connecter directement **sans changer une seule ligne de code**.

---

## 🛠 Architecture & Technologies

- **Framework :** [NestJS 10](https://nestjs.com/) (Architecture modulaire, Dependency Injection)
- **Langage :** [TypeScript 5](https://www.typescriptlang.org/) (Typage strict, DTOs & Décorateurs)
- **ORM :** [Prisma 5](https://www.prisma.io/) (Modélisation de schéma MySQL introspecté, requêtes optimisées)
- **Authentification :** JWT avec Passport (`@nestjs/jwt`, `@nestjs/passport`), hachage Bcrypt compatible avec les hashs `$2y$` de Laravel
- **Sécurité :** `JwtAuthGuard` avec relecture de l'état du compte en base (HTTP 403 si désactivé), `RolesGuard` (`admin`, `commercial`)
- **Validation :** `class-validator` et `class-transformer` avec filtre d'exception personnalisé reproduisant les erreurs Laravel (HTTP 422 `{ message, errors: { champ: [...] } }`)
- **Tâches planifiées :** `@nestjs/schedule` (équivalent de `crm:check-schedules` pour les RDV à moins de 60 min et les rappels échus)
- **E-mails :** Nodemailer avec support SMTP Gmail et modèles HTML fidèles
- **Audit :** Journalisation synchrone des actions d'écriture dans `activity_logs` avec pagination Laravel

---

## 📁 Structure des Dossiers

```
backend-nestjs/
├── prisma/
│   └── schema.prisma              # Schéma de base introspecté depuis MySQL
├── src/
│   ├── common/                    # Filtres, gardes, décorateurs, utilitaires
│   │   ├── decorators/            # @Roles(), @CurrentUser()
│   │   ├── filters/               # LaravelExceptionFilter (HTTP 422, 401, 403, 404)
│   │   ├── guards/                # JwtAuthGuard, RolesGuard
│   │   └── utils/                 # sanitizeUser, formatteurs
│   ├── database/                  # PrismaService, DatabaseModule (BigInt to JSON)
│   ├── modules/
│   │   ├── auth/                  # Login, Logout, Me, Change Password
│   │   ├── users/                 # Gestion des commerciaux (Admin)
│   │   ├── services/              # Catalogue de services
│   │   ├── clients/               # Gestion des clients et régions (Isolation commerciale)
│   │   ├── contacts/              # Interactions commerciales, relance auto
│   │   ├── rappels/               # Rappels et suivi des relances
│   │   ├── rendez-vous/           # Calendrier et RDV d'affaires
│   │   ├── notifications/         # Système de notifications in-app
│   │   ├── activity-logs/         # Historique et audit paginé (Admin)
│   │   ├── statistics/            # Dashboard et métriques analytiques
│   │   ├── scheduler/             # Cron crm:check-schedules
│   │   └── mail/                  # Service Nodemailer d'envoi d'e-mails
│   ├── app.module.ts              # Module racine
│   └── main.ts                    # Point d'entrée (/api, CORS, ValidationPipe)
├── test_*.py                      # Bancs de tests de parité contractuelle
├── run_all_parity_tests.py        # Exécuteur global de la suite de tests
├── package.json
└── tsconfig.json
```

---

## 🚀 Installation & Démarrage

### 1. Prérequis
- Node.js >= 18
- MySQL (XAMPP ou standalone) avec la base `sales_crm`
- Python 3 (pour lancer la suite de tests de parité)

### 2. Configuration
Copiez le fichier `.env.example` en `.env` et adaptez les variables si nécessaire :
```bash
cp .env.example .env
```

### 3. Installation des dépendances
```bash
npm install
```

### 4. Génération du client Prisma
```bash
npx prisma generate
```

### 5. Lancement en développement (Port 8000)
```bash
npm run start:dev
```

### 6. Compilation pour la production
```bash
npm run build
npm run start:prod
```

---

## 🧪 Tests de Parité Contractuelle (Laravel vs NestJS)

Pour exécuter l'ensemble des tests comparatifs appelant le backend Laravel (port 8000) et le backend NestJS (port 8001) :

```bash
python run_all_parity_tests.py
```

Résultats : **7/7 modules validés avec 100% de concordance.**
