# SalesCRM - Gestion des Rendez-vous Commerciaux

SalesCRM est une application web moderne et professionnelle de gestion de la relation client (CRM) axée sur le suivi des contacts, la relance des opportunités (rappels) et le planning des rendez-vous commerciaux.

Le projet applique les principes **Clean Architecture** au backend Laravel, respecte les **principes SOLID**, et intègre des **Design Patterns** de manière ciblée pour résoudre des problématiques métiers concrètes. Le frontend React SPA propose une interface moderne avec charte premium, mode clair/sombre, animations, et graphiques interactifs (Recharts).

---

## 1. Architecture du Projet

Le projet est séparé en deux répertoires principaux à la racine :
- `/backend` : API REST sous Laravel 11/12 (PHP 8.2+) avec authentification Laravel Sanctum.
- `/frontend` : Application SPA sous React JS (Vite + TypeScript + Tailwind CSS v4).

### A. Backend - Clean Architecture

Le code backend dans `backend/app/` est segmenté en couches strictes :

1. **Domain** (`app/Domain/`) : Contient les entités métier (modèles Eloquent isolés de la logique réseau) et les contrats/interfaces des dépôts (Repositories).
2. **Application** (`app/Application/`) : Contient les cas d'utilisation (Use Cases) et les DTO (Data Transfer Objects).
3. **Infrastructure** (`app/Infrastructure/`) : Contient l'implémentation concrète des interfaces (Repositories Eloquent, Adapters, Factories, Strategies et Observers).
4. **Interfaces** (`app/Interfaces/`) : Contient les points d'entrée de l'application (Contrôleurs REST minces, Form Requests de validation, et API Resources).

### B. Patrons de Conception (Design Patterns) Implémentés

- **Singleton (`CRMSettings`)** : Gère la configuration globale du CRM (seuils d'alertes en minutes, paramètres d'envoi). Il est enregistré en tant que singleton dans le container IoC de Laravel dans `AppServiceProvider`.
- **Factory (`NotificationFactory`)** : Instancie dynamiquement les objets de notification (`AppointmentNotification`, `ReminderNotification`) basés sur l'interface commune `CRMNotificationInterface`. La logique métier n'a pas connaissance des classes concrètes de notification.
- **Strategy (`StatisticsStrategyInterface`)** : Permet de calculer des statistiques dashboard de manière modulaire selon les filtres. Les implémentations comprennent :
  - `ConversionRateStrategy` (totaux de conversion, KPI cards).
  - `PeriodStatisticsStrategy` (évolution temporelle, Line chart).
  - `RegionStatisticsStrategy` (distribution géographique, Pie chart).
  - `CommercialStatisticsStrategy` (performances comparées des agents, Bar chart).
- **Observer (`ClientObserver`, `ContactObserver`, etc.)** : Déclenche automatiquement des actions périphériques lors des cycles de vie Eloquent (création de logs d'audit dans `activity_logs` et dispatch de notifications).
- **Adapter (`MailAdapterInterface`)** : Abstraie l'envoi d'e-mails. L'implémentation par défaut `LogMailAdapter` écrit dans les fichiers de log locaux en développement, tandis que `LaravelMailAdapter` s'interface avec la couche Mail standard de Laravel (SMTP, SendGrid, etc.).

---

## 2. Conception de la Base de Données

Les relations sont structurées comme suit :
- Un **Client** appartient à un **Commercial** (User).
- Une **Interaction (Contact)** lie un **Client**, un **Commercial** et un **Service**.
- Un **Rappel** découle d'un **Contact** d'origine.
- Un **Rendez-vous (RDV)** lie un **Client**, un **Commercial**, un **Service** et un **Contact** d'origine.
- Une **Notification** et un **ActivityLog** sont rattachés à un **User**.

---

## 3. Installation et Configuration

### Pré-requis
- PHP 8.2+
- Composer
- Node.js (v22+)
- MySQL 8

### A. Backend - Laravel Setup

1. Se rendre dans le dossier backend :
   ```bash
   cd backend
   ```
2. Installer les dépendances PHP :
   ```bash
   composer install
   ```
3. Configurer l'environnement :
   Copier le fichier `.env.example` en `.env` :
   ```bash
   cp .env.example .env
   ```
   Renseigner la connexion MySQL dans le fichier `.env` :
   ```env
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=sales_crm
   DB_USERNAME=root
   DB_PASSWORD=
   
   MAIL_MAILER=log
   ```
4. Générer la clé d'application et installer Sanctum :
   ```bash
   php artisan key:generate
   php artisan install:api
   ```
5. Créer la base de données et lancer les migrations et les seeders :
   ```bash
   php artisan migrate:fresh --seed
   ```
6. Lancer le serveur de développement Laravel :
   ```bash
   php artisan serve
   ```
   *L'API REST sera disponible sur `http://127.0.0.1:8000`.*

### B. Frontend - React Setup

1. Se rendre dans le dossier frontend :
   ```bash
   cd ../frontend
   ```
2. Installer les dépendances Node :
   ```bash
   npm install
   ```
3. Lancer le serveur de développement Vite :
   ```bash
   npm run dev
   ```
   *L'application sera accessible sur `http://localhost:5173`.*

---

## 4. Comptes de Test (Seedés)

Le seeder configure automatiquement les accès suivants :

- **Administrateur** :
  - **Email** : `admin@crm.com`
  - **Mot de passe** : `admin123`
- **Commercial (Jean)** :
  - **Email** : `jean@crm.com`
  - **Mot de passe** : `comm123`
- **Commercial (Sophie)** :
  - **Email** : `sophie@crm.com`
  - **Mot de passe** : `comm123`

---

## 5. Endpoints de l'API REST Reference

Toutes les requêtes privées doivent inclure le header `Authorization: Bearer <token>`.

### Authentification
- `POST /api/login` : Connexion et récupération de jeton Sanctum.
- `POST /api/logout` : Révocation du jeton actif.
- `GET /api/me` : Détails de la session active.

### Administration (Rôle Admin requis)
- `GET/POST /api/users` : Lister et créer des commerciaux.
- `GET/PUT /api/users/{id}` : Consulter et modifier un commercial.
- `PATCH /api/users/{id}/toggle-active` : Suspendre ou réactiver un compte.
- `POST/PUT /api/services` : Créer ou éditer une prestation de service.
- `PATCH /api/services/{id}/toggle-active` : Activer/désactiver une prestation.
- `GET /api/activity-logs` : Consulter le journal d'audit du CRM.

### Commercial & Admin
- `GET /api/services` : Liste des prestations actives.
- `GET/POST /api/clients` : Lister et créer des clients (isolé par commercial).
- `GET/PUT/DELETE /api/clients/{id}` : Gérer une fiche client (isolé par commercial).
- `GET/POST /api/contacts` : Historique des interactions (auto-rappel si `date_rappel` fourni).
- `GET /api/rappels` : Liste des relances en attente.
- `PATCH /api/rappels/{id}/status` : Marquer comme Traité/Non traité (raison requise si non-traité).
- `GET/POST /api/rendez-vous` : Gérer les rendez-vous (resultat requis si etat='Réalisé').
- `GET /api/statistics` : Obtenir les statistiques du tableau de bord filtrées.
- `GET /api/notifications` : Liste des notifications (proche rdv, rappels échus).
- `PATCH /api/notifications/{id}/read` : Marquer une alerte comme lue.

---

## 6. Lancement des Tests

Des tests automatisés d'intégration et de fonctionnalités couvrent les règles métiers (isolation des données, validation des états de rendez-vous, calcul de statistiques et authentification).

Pour les exécuter, lancez la commande suivante dans le dossier `backend` :
```bash
php artisan test
```
