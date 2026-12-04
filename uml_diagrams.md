# Diagrammes UML - CRM Commercial de Gestion des Rendez-vous

Ce document regroupe les diagrammes UML requis pour votre rapport universitaire. Les diagrammes sont décrits au format **Mermaid.js**, qui est directement interprété en visuels dans les outils compatibles (GitHub, GitLab, Obsidian, etc.) ou exportable au format image (PNG/SVG) via l'éditeur en ligne.

---

## 1. Diagramme de Cas d'Utilisation (Use Cases)

Ce diagramme décrit les rôles et les interactions de l'**Administrateur** et du **Commercial** avec le CRM.

```mermaid
graph LR
    subgraph Acteurs
      Admin["👨‍💼 Administrateur"]
      Comm["👨‍💻 Commercial"]
    end

    subgraph CRM ["Système CRM Commercial (NestJS + React)"]
      UC_Auth["S'authentifier"]
      UC_Prof["Gérer son profil"]

      %% Commercial use cases
      UC_Clients["Gérer le portefeuille clients"]
      UC_Validate_Client["Valider coordonnées client"]
      UC_Log_Contact["Enregistrer une interaction"]
      UC_Add_Reminder["Programmer une relance"]
      UC_Treat_Reminder["Traiter un rappel"]
      UC_Rdv["Planifier un rendez-vous (RDV)"]
      UC_Send_Email["Envoyer confirmation par email"]
      UC_Export_Excel["Exporter les données en Excel"]
      UC_StatsC["Consulter ses statistiques"]

      %% Admin use cases
      UC_Users["Gérer les commerciaux"]
      UC_Gen_Pass["Générer mot de passe par mail"]
      UC_Services["Gérer les prestations / services"]
      UC_Audit["Consulter le journal d'audit"]
      UC_StatsA["Consulter les KPIs globaux"]
    end

    %% Acteur vers Cas d'utilisation
    Comm --> UC_Auth
    Comm --> UC_Prof
    Comm --> UC_Clients
    Comm --> UC_Log_Contact
    Comm --> UC_Treat_Reminder
    Comm --> UC_Rdv
    Comm --> UC_StatsC

    Admin --> UC_Auth
    Admin --> UC_Prof
    Admin --> UC_Users
    Admin --> UC_Services
    Admin --> UC_Audit
    Admin --> UC_StatsA

    %% Relations <<include>> (Inclusions obligatoires)
    UC_Clients -.->|"<<include>>"| UC_Validate_Client
    UC_Rdv -.->|"<<include>>"| UC_Send_Email
    UC_Users -.->|"<<include>>"| UC_Gen_Pass

    %% Relations <<extend>> (Extensions conditionnelles / optionnelles)
    UC_Log_Contact -.->|"<<extend>>"| UC_Add_Reminder
    UC_Treat_Reminder -.->|"<<extend>>"| UC_Rdv
    UC_Rdv -.->|"<<extend>>"| UC_Export_Excel

    classDef actor fill:#ffffff,stroke:#1e293b,stroke-width:2px;
    classDef mainUc fill:#eff6ff,stroke:#3b82f6,stroke-width:1.5px;
    classDef incUc fill:#f0fdf4,stroke:#22c55e,stroke-width:1.5px;
    classDef extUc fill:#fefce8,stroke:#eab308,stroke-width:1.5px;

    class Admin,Comm actor;
    class UC_Auth,UC_Prof,UC_Clients,UC_Log_Contact,UC_Treat_Reminder,UC_Rdv,UC_StatsC,UC_Users,UC_Services,UC_Audit,UC_StatsA mainUc;
    class UC_Validate_Client,UC_Send_Email,UC_Gen_Pass incUc;
    class UC_Add_Reminder,UC_Export_Excel extUc;
```

---

## 2. Diagramme de Classes (Class Diagram - NestJS & Prisma ORM)

Ce diagramme présente l'architecture logicielle modulaire et découplée implémentée avec **NestJS** et **Prisma ORM**. Les contrôleurs gèrent le routage et les DTOs, injectent les services métier dédiés, qui interagissent avec la base de données MySQL via le `PrismaService`.

```mermaid
classDiagram
    direction TB

    class ClientsController {
        +index(user) Promise
        +regions(user) Promise
        +store(dto, user) Promise
        +show(id, user) Promise
        +update(id, dto, user) Promise
        +destroy(id, user) Promise
    }
    class ContactsController {
        +index(user) Promise
        +store(dto, user) Promise
        +show(id, user) Promise
    }
    class RappelsController {
        +index(user) Promise
        +store(dto, user) Promise
        +updateStatus(id, dto, user) Promise
    }
    class RendezVousController {
        +index(user) Promise
        +store(dto, user) Promise
        +show(id, user) Promise
        +update(id, dto, user) Promise
    }

    class ClientsService {
        +findAll(user) Promise
        +getRegions(user) Promise
        +create(dto, user) Promise
        +findOne(id, user) Promise
        +update(id, dto, user) Promise
        +destroy(id, user) Promise
    }
    class ContactsService {
        +findAll(user) Promise
        +create(dto, user) Promise
        +findOne(id, user) Promise
    }
    class RappelsService {
        +findAll(user) Promise
        +create(dto, user) Promise
        +updateStatus(id, dto, user) Promise
    }
    class RendezVousService {
        +findAll(user) Promise
        +create(dto, user) Promise
        +findOne(id, user) Promise
        +update(id, dto, user) Promise
    }
    class ActivityLogService {
        +log(params) Promise
        +findAllPaginated(page) Promise
    }
    class MailService {
        +sendCommercialWelcomeEmail(user, pwd) Promise
        +sendRdvNotificationEmail(comm, details) Promise
        +sendMail(to, subject, html) Promise
    }

    class PrismaService {
        +users
        +clients
        +contacts
        +rappels
        +rendez_vous
        +services
        +notifications
        +activity_logs
    }

    class User {
        +BigInt id
        +string name
        +string email
        +string role
        +boolean active
        +boolean must_change_password
    }
    class Client {
        +BigInt id
        +BigInt commercial_id
        +string nom
        +string prenom
        +string telephone
        +string email
        +string adresse
        +string region
        +string entreprise
    }
    class Contact {
        +BigInt id
        +BigInt client_id
        +BigInt commercial_id
        +BigInt service_id
        +Date date_contact
        +string type_contact
        +int duree
        +string remarque
        +string avis
    }
    class Rappel {
        +BigInt id
        +BigInt contact_id
        +BigInt client_id
        +BigInt service_id
        +DateTime date_rappel
        +string etat
        +string raison
    }
    class RendezVous {
        +BigInt id
        +BigInt client_id
        +BigInt commercial_id
        +BigInt service_id
        +BigInt contact_id
        +Date date_rdv
        +Time heure
        +string etat
        +string resultat
        +string remarque
    }
    class Service {
        +BigInt id
        +string name
        +string description
        +boolean active
    }
    class Notification {
        +BigInt id
        +BigInt user_id
        +string titre
        +string message
        +boolean lu
    }
    class ActivityLog {
        +BigInt id
        +BigInt user_id
        +string action
        +string table_name
        +BigInt record_id
        +string details
    }

    ClientsController --> ClientsService : injects
    ContactsController --> ContactsService : injects
    RappelsController --> RappelsService : injects
    RendezVousController --> RendezVousService : injects

    ClientsService --> PrismaService : uses
    ClientsService --> ActivityLogService : audit
    ContactsService --> PrismaService : uses
    ContactsService --> ActivityLogService : audit
    RappelsService --> PrismaService : uses
    RappelsService --> ActivityLogService : audit
    RendezVousService --> PrismaService : uses
    RendezVousService --> ActivityLogService : audit
    RendezVousService --> MailService : notify

    PrismaService --> User : manages
    PrismaService --> Client : manages
    PrismaService --> Contact : manages
    PrismaService --> Rappel : manages
    PrismaService --> RendezVous : manages
    PrismaService --> Service : manages
    PrismaService --> Notification : manages
    PrismaService --> ActivityLog : manages

    User "1" --* "0..*" Client : commercial
    Client "1" --* "0..*" Contact : client
    Client "1" --* "0..*" RendezVous : client
    Contact "1" --* "0..*" Rappel : source
    Contact "1" --> "1" Service : service
    RendezVous "1" --> "1" Service : service
    Rappel "1" --> "1" Service : service
    User "1" --* "0..*" Notification : destinataire
    User "1" --* "0..*" ActivityLog : auteur
```

---

## 3. Diagramme de Séquence 1 : Enregistrement d'un Contact avec Rappel automatique

Ce scénario décrit le flux lorsqu'un commercial saisit un compte-rendu d'interaction avec une relance programmée dans l'architecture NestJS.

```mermaid
sequenceDiagram
    autonumber
    actor Comm as Commercial
    participant Front as React SPA (Vite)
    participant Guard as JwtAuthGuard
    participant Ctrl as ContactsController
    participant Svc as ContactsService
    participant Audit as ActivityLogService
    participant Prisma as PrismaService (ORM)
    participant DB as Base MySQL (sales_crm)

    Comm->>Front: Saisit l'interaction (Type, Duree, Avis, Date Rappel)
    Front->>Guard: POST /api/contacts (Header: Bearer JWT)
    Guard->>Guard: Valide JWT & verifie statut compte (actif)
    Guard->>Ctrl: store(CreateContactDto)
    Ctrl->>Ctrl: ValidationPipe (DTO class-validator)
    Ctrl->>Svc: create(dto, user)
    
    Svc->>Prisma: contacts.create({ data })
    Prisma->>DB: INSERT INTO contacts
    DB-->>Prisma: Contact cree (id, client_id, ...)
    
    Svc->>Audit: log({ action: "create_contact", table: "contacts" })
    Audit->>Prisma: activity_logs.create({ data })
    Prisma->>DB: INSERT INTO activity_logs

    opt Si date_rappel est renseignee
        Svc->>Prisma: rappels.create({ data: { etat: "En attente", ... } })
        Prisma->>DB: INSERT INTO rappels
    end

    Svc-->>Ctrl: Contact cree avec relations
    Ctrl-->>Front: HTTP 201 Created (JSON Contact + Rappels)
    Front-->>Comm: Notification succes & rafraichissement historique
```

---

## 4. Diagramme de Séquence 2 : Traitement de Rappel avec Planification de Rendez-vous

Ce scénario décrit le traitement d'une relance (passage à l'état "Traité"), la planification immédiate du rendez-vous correspondant et l'envoi du mail de notification automatique via Nodemailer.

```mermaid
sequenceDiagram
    autonumber
    actor Comm as Commercial
    participant Front as React SPA (Vite)
    participant Guard as JwtAuthGuard
    participant CtrlR as RappelsController
    participant SvcR as RappelsService
    participant CtrlRDV as RendezVousController
    participant SvcRDV as RendezVousService
    participant Audit as ActivityLogService
    participant Mail as MailService (Nodemailer)
    participant Prisma as PrismaService (ORM)
    participant DB as Base MySQL (sales_crm)

    Comm->>Front: Traite le rappel ("Traite") & clique sur "Planifier RDV"
    Front->>Guard: PATCH /api/rappels/{id}/status (etat="Traite")
    Guard->>CtrlR: updateStatus(id, UpdateRappelStatusDto)
    CtrlR->>SvcR: updateStatus(id, dto, user)
    SvcR->>Prisma: rappels.update({ where: { id }, data: { etat: "Traite" } })
    Prisma->>DB: UPDATE rappels SET etat = 'Traite'
    SvcR->>Audit: log({ action: "update_rappel_status" })
    Audit->>Prisma: activity_logs.create({ data })
    Prisma->>DB: INSERT INTO activity_logs
    SvcR-->>CtrlR: Rappel mis a jour
    CtrlR-->>Front: HTTP 200 OK (Statut mis a jour)

    Note over Front, SvcRDV: Phase 2 : Planification du Rendez-vous
    Front->>Guard: POST /api/rendez-vous (Payload: client_id, service_id, date, heure)
    Guard->>CtrlRDV: store(CreateRendezVousDto)
    CtrlRDV->>SvcRDV: create(dto, user)
    SvcRDV->>Prisma: rendez_vous.create({ data: { etat: "Planifie", ... } })
    Prisma->>DB: INSERT INTO rendez_vous
    DB-->>Prisma: RendezVous cree (id)

    SvcRDV->>Audit: log({ action: "create_appointment" })
    Audit->>Prisma: activity_logs.create({ data })
    Prisma->>DB: INSERT INTO activity_logs

    SvcRDV->>Prisma: notifications.create({ data: { titre, message, lu: false } })
    Prisma->>DB: INSERT INTO notifications

    SvcRDV->>Mail: sendRdvNotificationEmail(commercial, details)
    Mail-->>Mail: Envoi e-mail HTML via SMTP
    
    SvcRDV-->>CtrlRDV: RDV cree + heure formatee
    CtrlRDV-->>Front: HTTP 201 Created (JSON RDV)
    Front-->>Comm: Affiche le rendez-vous sur le calendrier
```
