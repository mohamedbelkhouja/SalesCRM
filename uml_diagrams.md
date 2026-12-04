# Diagrammes UML - CRM Commercial de Gestion des Rendez-vous

Ce document regroupe les diagrammes UML requis pour votre rapport universitaire. Les diagrammes sont décrits au format **Mermaid.js**, qui est directement interprété en visuels dans les outils compatibles (GitHub, GitLab, Obsidian, etc.) ou exportable au format image (PNG/SVG).

---

## 1. Diagramme de Cas d'Utilisation (Use Cases)

Ce diagramme décrit les rôles et les interactions de l'**Administrateur** et du **Commercial** avec le CRM.

```mermaid
useCaseDiagram
    left to right direction

    actor Administrateur as "Administrateur"
    actor Commercial as "Commercial"

    rectangle CRM_Sales_System {
        usecase UC_Login as "S'authentifier (Login / Logout)"
        usecase UC_Profile as "Gérer son profil personnel"
        
        %% Use cases spécifiques au Commercial
        usecase UC_View_Clients as "Consulter son portefeuille clients"
        usecase UC_Manage_Client as "Créer / Éditer un client"
        usecase UC_Log_Contact as "Enregistrer une interaction (Contact)"
        usecase UC_Add_Reminder as "Programmer un rappel futur"
        usecase UC_Treat_Reminder as "Traiter un rappel (Traité/Non traité)"
        usecase UC_Schedule_Rdv as "Planifier un rendez-vous (RDV)"
        usecase UC_Update_Rdv as "Mettre à jour un RDV (Etat et Résultat)"
        usecase UC_View_Personal_Stats as "Consulter ses statistiques personnelles"
        
        %% Use cases spécifiques à l'Administrateur
        usecase UC_Manage_Users as "Gérer les comptes commerciaux (Créer/Désactiver)"
        usecase UC_Manage_Services as "Gérer les prestations de services"
        usecase UC_View_All_Clients as "Consulter tous les clients du CRM"
        usecase UC_View_All_Rdv as "Consulter le planning global des RDV"
        usecase UC_Audit_Logs as "Consulter le journal d'activité système"
        usecase UC_View_Global_Stats as "Consulter les statistiques globales"
    }

    %% Héritage / Liens communs
    UC_Login --> Commercial
    UC_Login --> Administrateur
    UC_Profile --> Commercial
    UC_Profile --> Administrateur

    %% Liens Commercial
    Commercial --> UC_View_Clients
    Commercial --> UC_Manage_Client
    Commercial --> UC_Log_Contact
    Commercial --> UC_Treat_Reminder
    Commercial --> UC_Schedule_Rdv
    Commercial --> UC_Update_Rdv
    Commercial --> UC_View_Personal_Stats

    UC_Log_Contact ..> UC_Add_Reminder : <<extend>> (optionnel)
    UC_Treat_Reminder ..> UC_Schedule_Rdv : <<extend>> (si conclu)

    %% Liens Administrateur
    Administrateur --> UC_Manage_Users
    Administrateur --> UC_Manage_Services
    Administrateur --> UC_View_All_Clients
    Administrateur --> UC_View_All_Rdv
    Administrateur --> UC_Audit_Logs
    Administrateur --> UC_View_Global_Stats
```

---

## 2. Diagramme de Classes (Class Diagram)

Ce diagramme présente l'architecture logicielle Clean Architecture du projet avec la liaison entre les Modèles (Domain), les Repositories (Infrastructure) et les Design Patterns (Singleton, Strategy, Adapter, Factory, Observer).

```mermaid
classDiagram
    %% Entités du Domaine (Models)
    class User {
        +int id
        +string name
        +string email
        +string role
        +boolean active
        +isAdmin() boolean
        +isCommercial() boolean
    }

    class Client {
        +int id
        +int commercial_id
        +string nom
        +string prenom
        +string telephone
        +string email
        +string adresse
        +string region
        +string entreprise
    }

    class Contact {
        +int id
        +int client_id
        +int commercial_id
        +int service_id
        +date date_contact
        +string type_contact
        +int duree
        +string remarque
        +string avis
    }

    class Rappel {
        +int id
        +int contact_id
        +datetime date_rappel
        +string etat
        +string raison
    }

    class RendezVous {
        +int id
        +int client_id
        +int commercial_id
        +int service_id
        +int contact_id
        +date date_rdv
        +time heure
        +string etat
        +string resultat
        +string remarque
    }

    class Service {
        +int id
        +string name
        +string description
        +boolean active
    }

    %% Relations de base de données
    User "1" --> "0..*" Client : gère
    Client "1" --> "0..*" Contact : reçoit
    Client "1" --> "0..*" RendezVous : réserve
    Contact "1" --> "0..*" Rappel : génère
    Contact "1" --> "1" Service : concerne
    RendezVous "1" --> "1" Service : concerne

    %% Design Pattern Strategy (Statistiques)
    class StatisticsContext {
        -StatisticsStrategyInterface strategy
        +setStrategy(strategy) void
        +calculate(filters) array
    }
    class StatisticsStrategyInterface {
        <<interface>>
        +calculate(filters) array
    }
    class ConversionRateStrategy {
        +calculate(filters) array
    }
    class PeriodStatisticsStrategy {
        +calculate(filters) array
    }
    class RegionStatisticsStrategy {
        +calculate(filters) array
    }
    class CommercialStatisticsStrategy {
        +calculate(filters) array
    }

    StatisticsContext --> StatisticsStrategyInterface : utilise
    ConversionRateStrategy ..|> StatisticsStrategyInterface : implémente
    PeriodStatisticsStrategy ..|> StatisticsStrategyInterface : implémente
    RegionStatisticsStrategy ..|> StatisticsStrategyInterface : implémente
    CommercialStatisticsStrategy ..|> StatisticsStrategyInterface : implémente

    %% Design Pattern Singleton
    class CRMSettings {
        -static instance
        +int appointment_alert_minutes
        +int reminder_due_hours
        +static getInstance() CRMSettings
    }

    %% Design Pattern Factory (Notifications)
    class CRMNotificationInterface {
        <<interface>>
        +send() void
    }
    class AppointmentNotification {
        +send() void
    }
    class ReminderNotification {
        +send() void
    }
    class NotificationFactory {
        +static createNotification(type, data) CRMNotificationInterface
    }

    AppointmentNotification ..|> CRMNotificationInterface : implémente
    ReminderNotification ..|> CRMNotificationInterface : implémente
    NotificationFactory ..> CRMNotificationInterface : fabrique

    %% Design Pattern Adapter (Email)
    class MailAdapterInterface {
        <<interface>>
        +sendEmail(to, subject, body) boolean
    }
    class LogMailAdapter {
        +sendEmail(to, subject, body) boolean
    }
    class LaravelMailAdapter {
        +sendEmail(to, subject, body) boolean
    }

    LogMailAdapter ..|> MailAdapterInterface : implémente
    LaravelMailAdapter ..|> MailAdapterInterface : implémente
```

---

## 3. Diagramme de Séquence 1 : Enregistrement d'un Contact avec Rappel automatique

Ce scénario décrit le flux d'interactions lorsque le commercial saisit un compte-rendu avec une date de relance future (Rappel).

```mermaid
sequenceDiagram
    autonumber
    actor Comm as Commercial
    participant Front as React Frontend
    participant Route as Router / Middleware
    participant Controller as ContactController
    participant Repo as ContactRepository
    participant DB as MySQL Database
    participant Observer as ContactObserver
    participant LogRepo as ActivityLogRepository

    Comm->>Front: Saisit les détails du contact et planifie un rappel
    Front->>Route: POST /api/contacts (Payload + Bearer Token)
    Route->>Route: Valide l'authentification (Sanctum) & les rôles
    Route->>Controller: store(request)
    Controller->>Controller: Valide les données (client, service, date_rappel)
    Controller->>Repo: save(Contact)
    Repo->>DB: INSERT INTO contacts
    DB->>Observer: Déclenche l'événement "created"
    activate Observer
    Observer->>LogRepo: save(ActivityLog)
    LogRepo->>DB: INSERT INTO activity_logs (audit)
    deactivate Observer
    
    alt Si date_rappel est fournie
        Controller->>DB: INSERT INTO rappels (contact_id, date_rappel, etat='En attente')
    end

    Controller-->>Front: Retourne 201 Created (Données du contact)
    Front-->>Comm: Affiche un toast de succès et met à jour l'historique
```

---

## 4. Diagramme de Séquence 2 : Traitement de Rappel avec Planification de Rendez-vous

Ce scénario décrit le traitement d'une relance, le changement d'état du rappel et la création automatique d'une rencontre commerciale.

```mermaid
sequenceDiagram
    autonumber
    actor Comm as Commercial
    participant Front as React Frontend
    participant ControllerR as RappelController
    participant ControllerRDV as RendezVousController
    participant DB as MySQL Database
    participant Factory as NotificationFactory
    participant Adapter as LogMailAdapter / LaravelMailAdapter

    Comm->>Front: Clique sur "Traiter", sélectionne "Traité" et coche "Planifier RDV"
    Front->>ControllerR: PATCH /api/rappels/{id}/status (Payload: etat="Traité")
    ControllerR->>DB: UPDATE rappels SET etat="Traité" WHERE id={id}
    ControllerR-->>Front: Retourne 200 OK (Rappel mis à jour)
    
    Note over Front, ControllerRDV: Création imbriquée du rendez-vous
    Front->>ControllerRDV: POST /api/rendez-vous (Payload: date_rdv, heure, service_id)
    ControllerRDV->>DB: INSERT INTO rendez_vous (client_id, commercial_id, service_id, ...)
    DB-->>ControllerRDV: Rendez-vous inséré (ID: {rdv_id})
    
    Note over ControllerRDV, Factory: Déclenchement automatique de l'alerte
    ControllerRDV->>Factory: createNotification("appointment", rdvData)
    Factory-->>ControllerRDV: Retourne AppointmentNotification
    ControllerRDV->>Adapter: sendEmail(clientEmail, "Confirmation de Rendez-vous", ...)
    Adapter-->>ControllerRDV: E-mail envoyé / loggé
    
    ControllerRDV-->>Front: Retourne 201 Created (Données du RDV)
    Front-->>Comm: Affiche le planning de rendez-vous mis à jour
```
