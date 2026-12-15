# Vocational Training Project Report Content

## Title

**Plant Maintenance and Machine Asset Register System**

Use this title on the cover page and replace only the personal, supervisor, and submission-date fields already present in the Canva template.

---

## Abstract

Industrial plants depend on reliable machinery, timely maintenance, accurate component history, and clear responsibility for operational work. When asset details, maintenance schedules, repair records, and fitted-part information are maintained in separate registers or informal files, it becomes difficult to identify overdue work, trace a machine’s history, and produce consistent reports. The Plant Maintenance and Machine Asset Register System was developed to address this problem through a unified, role-based web application for plant machinery management.

The system manages machine master data, installed machine parts, preventive maintenance plans and records, repair records, image attachments, audit events, notifications, and operational reports. It supports two roles: Officer and Supervisor. Officers manage machine master data and can work across their authorized departments, while Supervisors perform department-scoped operational activities such as maintaining parts, maintenance records, and repairs. The solution uses a React and TypeScript frontend, Supabase for authentication and PostgreSQL data services, row-level security for authorization, and Supabase Edge Functions for secure Cloudinary image operations.

The project follows a frontend-first development approach. The workflows and screens were completed with typed in-memory data before the backend data contracts were implemented. This reduced the risk of creating a database structure that did not match the accepted user interface. The final design emphasizes reliable derived status, archive rather than hard-delete behavior, auditability, restricted role access, and safe handling of image-upload secrets. The project demonstrates how modern web technologies can be applied to improve asset visibility, maintenance tracking, and accountability in an industrial environment.

**Keywords:** asset management, preventive maintenance, machine register, repair tracking, React, Supabase, PostgreSQL, row-level security.

---

## Acknowledgement

I express my sincere gratitude to my academic mentor, project guide, Head of the Department, and the faculty members of the Department of Computer Science and Engineering for their valuable guidance and encouragement during this vocational training project. Their suggestions helped me understand both the technical and practical aspects of developing a secure industrial asset-management application.

I also thank Chhattisgarh Swami Vivekanand Technical University, Bhilai, for providing the academic environment and opportunity to undertake this work. Finally, I am grateful to my family and friends for their constant support throughout the completion of this project.

---

# Table of Contents

| Chapter | Title                          | Main sections                                                              | Page No. |
| ------- | ------------------------------ | -------------------------------------------------------------------------- | -------: |
| I       | Introduction                   | Background, objectives, significance, scope, report structure              |      1-3 |
| II      | Organization Overview          | Company profile, vision and mission, structure, products and services      |      4-6 |
| III     | Vocational Training Activities | Activities, skills, challenges, achievements, learning outcomes            |        7 |
| IV      | Methodology                    | Project approach, data collection, analysis, ethics, limitations           |     8-37 |
| V       | Implementation                 | Environment, execution, timeline, resources, challenges, lessons           |    38-40 |
| VI      | Results and Discussion         | Results, interpretation, objective comparison, findings, future directions |    41-44 |
| VII     | Conclusion and Future Scope    | Summary, objective achievement, recommendations, future scope, reflections |    45-46 |
| VIII    | Learning Outcomes              | Skills, knowledge, professional development, personal growth, application  |    47-48 |
| -       | References                     | Technical and academic references                                          |    51-54 |
| -       | Annexure 1                     | Vocational training completion certificate                                 |       55 |

> **Pagination note:** The page numbers above follow the supplied academic template. They should be refreshed after the final report is placed in Word or exported to PDF because font, margins, line spacing, screenshots, and diagrams can change pagination.

## List of Figures

| Figure   | Description                             |
| -------- | --------------------------------------- |
| Figure 1 | End-to-end user and system flow         |
| Figure 2 | High-level system architecture          |
| Figure 3 | Entity relationship overview            |
| Figure 4 | Role and department access model        |
| Figure 5 | Maintenance and repair status lifecycle |
| Figure 6 | Secure image upload lifecycle           |

## List of Tables

| Table   | Description                                |
| ------- | ------------------------------------------ |
| Table 1 | Project objectives and measurable outcomes |
| Table 2 | Application roles and permissions          |
| Table 3 | Development technologies                   |
| Table 4 | Project implementation timeline            |
| Table 5 | Functional results against objectives      |
| Table 6 | Verification and quality evidence          |

---

# Chapter I — Introduction

## 1.1 Background Information

Industrial organizations operate a large number of machines whose availability directly affects productivity, safety, and maintenance cost. Each machine has important information such as asset code, manufacturer, model, serial number, department, installation details, technical capacity, location, lifecycle status, fitted parts, maintenance history, and repair history. In practice, these records are often spread across paper files, spreadsheets, and individual maintenance notes. Such a fragmented process makes it difficult to answer basic operational questions: Which machines have overdue maintenance? What work was recently performed on a machine? Which parts were replaced? Which repairs caused the greatest downtime? Who updated a record?

The Plant Maintenance and Machine Asset Register System is designed as a centralized web application that brings these activities into one controlled workflow. It provides a machine register, part history, maintenance planning and logging, repair management, audit information, notifications, and report previews. The application is intended for an internal plant environment, with a focus on the needs of Officers and Supervisors rather than public users.

The project takes the context of SAIL Bhilai Steel Plant facilities as the basis for a provisional department model. However, the department master remains subject to official plant validation before production use. The system is therefore designed to be configurable and to preserve the integrity of the approved departmental structure.

## 1.2 Project Objectives

The principal objectives of the project are:

- To create a centralized digital register for plant machines and their technical, location, and lifecycle information.
- To maintain installed-part information and replacement history for each machine.
- To distinguish preventive maintenance plans from maintenance work actually performed.
- To record repairs, including reported problems, diagnosis, resolution, downtime, assigned personnel, and image evidence.
- To highlight due-soon and overdue maintenance using a consistent 15-day due-soon window.
- To provide role-based access for Officers and Supervisors, with department-level restrictions for Supervisors.
- To preserve history through archival and audit records rather than permanent deletion.
- To provide filterable report previews and CSV export support for authorized users.
- To protect user data and media operations using authentication, PostgreSQL row-level security, and server-side functions.

### Table 1: Project Objectives and Measurable Outcomes

| Objective area       | Expected outcome                                     | Evidence in the system                                                        |
| -------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------- |
| Asset registration   | One controlled record for each machine               | Machine code, identity, department, technical, location, and lifecycle fields |
| Maintenance planning | Work is visible before it becomes overdue            | Plans, scheduled records, 15-day due-soon rule, overdue indicators            |
| Repair control       | Faults and downtime are traceable                    | Repair status transitions, diagnosis, resolution, assignee, and downtime      |
| Access control       | Users see and change only permitted data             | Officer/Supervisor roles, department scope, PostgreSQL RLS                    |
| History preservation | Operational evidence is not silently lost            | Archive/restore actions and append-only audit logs                            |
| Reporting            | Authorized users can review and export filtered data | Report previews and bounded CSV export workflows                              |

## 1.3 Significance of the Project

The system improves visibility of the machine lifecycle from registration to maintenance, repair, and archival. A centralized register reduces duplicate data entry and gives maintenance personnel a single place to inspect relevant machine information. Due-state indicators help users identify work requiring attention, while repair downtime records support operational analysis.

The project is also significant from a software-engineering perspective. It demonstrates that authorization should not depend only on hidden buttons or frontend role checks. Instead, the database enforces department scope and role rules through row-level security. Audit history and archive-first workflows preserve accountability, which is essential when handling industrial operational records.

## 1.4 Scope and Limitations

The current scope includes machine registration, installed parts, maintenance plans and records, repair records, notifications, image attachments, audit history, and reports. The supported application roles are Officer and Supervisor only. The application does not include an Admin role, public registration, Google OAuth, purchasing, cost or currency fields, IoT telemetry, native mobile applications, or multi-tenancy.

Some limitations remain before a production release. The official department master requires plant approval. The detailed conveyor and machine technical specification profile is pending engineering sign-off on ranges and preferred units. A separate staging environment has not yet been provisioned, and the automated recovery path for a failed Cloudinary finalization needs further operational hardening. These points are documented as open work rather than treated as completed features.

## 1.5 Overview of the Report Structure

Chapter I introduces the project, its objectives, significance, scope, and limitations. Chapter II presents the organization and academic context. Chapter III describes the vocational-training activities and learning process. Chapter IV explains the methodology used to analyze, design, and validate the system. Chapter V describes the development environment, technologies, implementation procedure, and milestones. Chapter VI discusses the implemented results and their relation to the objectives. Chapters VII and VIII summarize learning outcomes, conclusions, recommendations, and future scope. References and annexures provide supporting material.

# Chapter II — Organization Overview

## 2.1 Organization Profile

The project was completed in the academic setting of the Department of Computer Science and Engineering, University Teaching Department, Chhattisgarh Swami Vivekanand Technical University, Bhilai. The work was undertaken as a vocational-training-based software project. Its industrial use case is inspired by the requirements of a plant maintenance environment, where machinery records, maintenance schedules, repairs, and operational accountability must be managed in a systematic manner.

The project uses publicly modelled SAIL Bhilai Steel Plant facility information only as a provisional reference for departmental scoping. It does not claim to be an officially deployed SAIL production system. Before operational deployment, the department codes, names, order, status, and authorized heads must be confirmed by the concerned organization.

## 2.2 Vision and Mission

The academic vision behind this work is to apply modern computing practices to realistic industrial information-management problems. The project mission is to build a maintainable and secure application that improves asset visibility, supports preventive maintenance, preserves service history, and enables responsible reporting without exposing sensitive operational data.

## 2.3 Organizational Structure

The application models two operational roles:

| Role       | Main responsibility                                                                                                                                                                       |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Officer    | Manages machine master records, has authorized cross-department visibility, can view archived records, and can produce cross-department reports.                                          |
| Supervisor | Works within one assigned department; maintains operational child records such as installed parts, maintenance, and repairs; cannot view archived records outside the permitted workflow. |

This role model separates machine-master governance from day-to-day operational recording. It is enforced in the backend using PostgreSQL row-level security, not merely by the visual interface.

### Table 2: Application Roles and Permissions

| Capability                                              | Officer |       Supervisor       |
| ------------------------------------------------------- | :-----: | :--------------------: |
| View machines, parts, maintenance, repairs, and reports |   Yes   |          Yes          |
| Select among authorized departments                     |   Yes   |           No           |
| Add, edit, archive, or retire machine master data       |   Yes   |           No           |
| Add or edit installed parts                             |   Yes   |          Yes          |
| Define plans and update maintenance records             |   Yes   |          Yes          |
| Report and update repairs                               |   Yes   |          Yes          |
| View archived records                                   |   Yes   |           No           |
| Export authorized report data                           |   Yes   | Yes, department-scoped |
| Change role or department assignment                    |   No   |           No           |

## 2.4 Academic and Research Services

The project benefited from academic guidance in requirements analysis, system design, web development, database security, testing, documentation, and presentation. The work also involved studying practical software-engineering principles such as normalization, least-privilege access, validation at multiple boundaries, versioned database migrations, audit logging, and deployment readiness.

# Chapter III — Vocational Training Activities

## 3.1 Description of Activities

The vocational-training work was organized around the complete development lifecycle. The first activity was repository and requirement analysis. Existing routes, mock data, page states, roles, forms, and navigation links were reviewed to identify incomplete workflows. The system was then completed at the frontend level using React components, responsive layouts, mock repository functions, form validation, dialogs, loading states, error states, and role-preview behavior.

After the frontend workflows were stabilized, the project moved to backend design. The database schema was represented through versioned SQL migrations. Core entities were created for profiles, departments, machines, installed parts, part replacements, maintenance plans, maintenance records, technicians, repairs, attachments, audit logs, and application settings. Supabase Authentication was configured for email-and-password access, and row-level security policies were designed to protect records according to the active user’s role and department scope.

The final activities included implementing the Supabase data layer, Cloudinary image lifecycle functions, report export behavior, quality checks, security review, documentation, and live verification scripts.

## 3.2 Skills Developed

The project strengthened the following technical and professional skills:

- React component design, TypeScript type safety, and responsive user-interface development.
- Form handling and validation using React Hook Form and Zod.
- Frontend routing with Wouter and query/state management patterns.
- SQL schema design, migrations, constraints, triggers, views, and PostgreSQL row-level security.
- Supabase Authentication, database APIs, Edge Functions, and environment configuration.
- Secure media-upload design using server-side Cloudinary signatures and finalization checks.
- Unit testing, component testing, browser testing, linting, formatting, strict type checking, and production builds.
- Technical documentation, issue tracking, evidence-based reporting, and security risk communication.

## 3.3 Challenges Faced

One challenge was translating broad industrial requirements into clear, testable user workflows. For example, maintenance plans must not be confused with maintenance records, and a machine’s effective status should be derived from open maintenance or repair work rather than manually changed in several places.

Another challenge was ensuring that frontend convenience did not weaken backend security. A role switcher used during interface review could not be treated as real authorization. This was resolved by using protected profiles, explicit data grants, and row-level security policies in PostgreSQL.

Media handling also required careful design. Directly exposing Cloudinary secrets in a web client would be unsafe. The solution uses Edge Functions to validate the caller and target entity before issuing restricted upload signatures. Finalization re-checks the authoritative metadata returned by Cloudinary rather than trusting client-provided file details.

## 3.4 Achievements and Contributions

The completed work provides a functional end-to-end application structure for machine assets, parts, maintenance, repairs, reports, and role-based access. Important contributions include a consistent due-date model, derived machine status, archive-first history preservation, append-only audit protection, department-aware reporting, and a documented image lifecycle.

The project also identified and corrected real security and configuration issues during verification, including over-broad default function permissions, a missing CORS allowlist setting, and public self-registration settings that conflicted with the intended closed-account model. Discovering and resolving such issues was an important practical contribution because it validated the security process rather than relying only on source-code inspection.

## 3.5 Learning Outcomes

The main learning outcome was that reliable information systems require more than attractive screens. Effective software must clearly define data ownership, validate input, model state transitions, protect sensitive operations, record important actions, and document what remains incomplete. The project reinforced the value of iterative implementation, testing against actual workflows, and reporting limitations honestly.

# Chapter IV — Methodology

## 4.1 Project Overview

The project followed an iterative, frontend-first methodology. First, page workflows and data contracts were established with typed in-memory data. Next, the frontend was reviewed and stabilized. Only after the workflows were clear was the backend designed and integrated. This sequence made it possible to build the database around accepted application behavior rather than around assumptions made before user-interface requirements were fully understood.

### Figure 1: End-to-End User and System Flow

```mermaid
flowchart TD
	A[Open application] --> B{Authenticated?}
	B -- No --> C[Login or password recovery]
	C --> D{Approved active profile?}
	D -- No --> C
	D -- Yes --> E[Load role and department scope]
	B -- Yes --> E
	E --> F{Role}
	F -- Officer --> G[Select authorized department]
	F -- Supervisor --> H[Open assigned department]
	G --> I[Dashboard]
	H --> I
	I --> J[Machines, parts, maintenance, repairs, reports]
	J --> K[Audit event and scoped database mutation]
```

### Figure 2: High-Level System Architecture

```mermaid
flowchart LR
	U[Officer or Supervisor] --> SPA[React + TypeScript Vite SPA]
	SPA --> AUTH[Supabase Auth\nemail and password]
	SPA --> API[Supabase Data API\nuser JWT]
	API --> DB[PostgreSQL\nconstraints + RLS + audit]
	SPA --> EF[Supabase Edge Functions]
	EF --> DB
	EF --> CL[Cloudinary\nimage storage]
	DB --> R[Report-ready views]
```

The browser uses the publishable Supabase key and the authenticated user JWT. Service-role access is restricted to server-side Edge Functions and operator scripts. This separation prevents ordinary browser queries from bypassing database authorization.

## 4.2 Research Design or Approach

The approach combined requirement analysis, domain modelling, interface prototyping, incremental implementation, verification, and documentation. Functional requirements were organized into machine registration, parts, maintenance, repairs, reports, profile/authentication, notifications, image handling, and system states. Non-functional requirements included usability, responsiveness, accessibility, type safety, security, auditability, and deployment readiness.

The domain model separates master entities from operational records. A machine is the master asset. Installed parts, maintenance plans, maintenance records, repairs, attachments, and audit events are related records. This approach prevents unnecessary duplication and allows the system to preserve meaningful history.

### Figure 3: Entity Relationship Overview

```mermaid
erDiagram
	PROFILES ||--o{ PROFILE_DEPARTMENT_SCOPE : assigned
	DEPARTMENTS ||--o{ PROFILE_DEPARTMENT_SCOPE : contains
	DEPARTMENTS ||--o{ MACHINES : owns
	MACHINES ||--o{ MACHINE_PARTS : has
	MACHINE_PARTS ||--o{ PART_REPLACEMENTS : records
	MACHINES ||--o{ MAINTENANCE_PLANS : follows
	MACHINES ||--o{ MAINTENANCE_RECORDS : receives
	MACHINES ||--o{ REPAIR_RECORDS : experiences
	MACHINES ||--o{ ATTACHMENTS : displays
	MACHINE_PARTS ||--o{ ATTACHMENTS : displays
	REPAIR_RECORDS ||--o{ ATTACHMENTS : documents
	PROFILES ||--o{ AUDIT_LOGS : creates
```

The relationship model keeps machine master data separate from work history. A child record inherits the department and archive visibility of its parent machine, which makes department-scoped reads consistent across the application.

## 4.3 Data Collection Methods

The project did not rely on confidential production data. Development used typed fixtures and test records that represent realistic industrial scenarios. Requirements were gathered from the project roadmap, screen-flow definitions, application behavior, accepted design decisions, and iterative verification of implemented workflows.

Publicly available information about SAIL Bhilai Steel Plant facilities was used only to propose a provisional department list. The resulting master data is explicitly marked for official approval and is not presented as an authoritative operational source.

## 4.4 Data Analysis Techniques

The system uses rule-based operational analysis rather than machine-learning prediction. The main analysis techniques are:

- **Due-date analysis:** maintenance dates are categorized as upcoming, due soon, or overdue. The due-soon interval is centrally defined as 15 days.
- **Derived machine-status analysis:** open repair records take precedence over open maintenance records; when no such open record remains, the machine returns to active status.
- **Downtime analysis:** repair records capture downtime hours so that repair history can be filtered and reviewed.
- **Department analysis:** reports and lists can be filtered by department, while Supervisor results remain restricted to the assigned department.
- **Audit analysis:** append-only audit events make it possible to trace important changes and actions.

### Figure 4: Role and Department Access Model

```mermaid
flowchart TD
	P[Authenticated profile] --> R{Role}
	R -- Officer --> O[Authorized department set]
	R -- Supervisor --> S[Exactly one assigned department]
	O --> O1[View machines and archived records]
	O --> O2[Create or edit machine master data]
	O --> O3[Operate parts, maintenance, repairs, reports]
	S --> S1[View active records in assigned department]
	S --> S2[Operate parts, maintenance, repairs]
	S --> S3[No machine-master creation and no archived visibility]
	O1 --> DB[(PostgreSQL RLS policies)]
	O2 --> DB
	O3 --> DB
	S1 --> DB
	S2 --> DB
	S3 --> DB
```

### Figure 5: Maintenance and Repair Status Lifecycle

```mermaid
stateDiagram-v2
	[*] --> Scheduled
	Scheduled --> InProgress: start
	Scheduled --> Completed: log work directly
	InProgress --> Completed: complete with findings/actions
	Scheduled --> Cancelled: cancel with reason
	InProgress --> Cancelled: cancel with reason
	Completed --> InProgress: reopen
	[*] --> Reported: repair reported
	Reported --> InProgress: start repair
	InProgress --> WaitingForParts: parts unavailable
	WaitingForParts --> InProgress: parts received
	InProgress --> Completed: diagnosis and resolution required
	Reported --> Cancelled: cancel
	WaitingForParts --> Cancelled: cancel
```

The effective machine status is derived from open records. An open repair takes precedence over open maintenance; when the last open record is completed or cancelled, the machine returns to its active state.

## 4.5 Ethical Considerations

The project follows the principle of minimum necessary access. It does not include public self-registration, social login, or an in-app administrator who can alter roles casually. Authorization data is stored in protected application tables rather than user-editable metadata. Secrets such as Cloudinary API credentials and Supabase service-role keys are not placed in Vite frontend variables, source code, reports, or browser responses.

The design also favors non-destructive record handling. Historical records are archived or voided instead of hard-deleted, reducing the risk of losing operational evidence. Development uses non-sensitive demonstration data and does not publish real personnel details, passwords, or confidential plant records.

### Figure 6: Secure Image Upload Lifecycle

```mermaid
sequenceDiagram
	participant UI as Browser uploader
	participant EF as Edge Function
	participant DB as PostgreSQL + RLS
	participant C as Cloudinary
	UI->>EF: Request constrained signature
	EF->>DB: Verify JWT, profile, scope, parent entity
	DB-->>EF: Authorized or denied
	EF-->>UI: Short-lived signature
	UI->>C: Upload allowed type and size
	C-->>UI: Public identifier and upload result
	UI->>EF: Finalize asset
	EF->>C: Read authoritative metadata
	C-->>EF: Format, bytes, URL
	EF->>DB: Store or replace attachment row
```

## 4.6 Limitations

The application is not yet declared production-ready. The official department master and the detailed technical specification range values need approval. A staging environment and rehearsal process are required before production deployment. Current testing is strong for core utilities, backend verification scripts, and build gates, but page-level and accessibility regression coverage should be expanded following the transition from the earlier mock-data implementation to the live data layer.

# Chapter V — Implementation

## 5.1 Development Environment

The project was developed as a single repository containing the active frontend and the Supabase backend resources. The active frontend is a standalone Vite application. Development used a local editor, Node.js tooling, pnpm package management, Git version control, Supabase CLI and hosted services, and Cloudinary services for approved image assets.

## 5.2 Software Tools and Technologies Used

| Layer                    | Technologies and purpose                                                                |
| ------------------------ | --------------------------------------------------------------------------------------- |
| Frontend                 | React 19, Vite, TypeScript, Tailwind CSS, Wouter, shadcn/Radix UI                       |
| Forms and validation     | React Hook Form and Zod                                                                 |
| Data presentation        | TanStack Query, Recharts, date-fns, Sonner, Lucide icons                                |
| Backend                  | Supabase Auth, PostgreSQL, Data API, Row-Level Security, Edge Functions                 |
| Media                    | Cloudinary, accessed only through controlled Edge Functions                             |
| Testing and quality      | Vitest, React Testing Library, Playwright, ESLint, Prettier, TypeScript strict checking |
| Deployment configuration | Vercel-compatible SPA configuration and security headers                                |

### Table 3: Development Technologies and Their Use

| Technology                          | Use in the project                                                  | Reason for selection                                 |
| ----------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------- |
| React and TypeScript                | Component-based frontend and typed contracts                        | Reusable UI with compile-time safety                 |
| Vite                                | Frontend development and production bundling                        | Fast development server and simple deployment output |
| Tailwind CSS and shadcn/Radix       | Layout, theme, forms, dialogs, tables, and accessibility primitives | Consistent responsive design system                  |
| Supabase Auth and PostgreSQL        | Authentication, relational storage, constraints, and RLS            | Managed backend with database-level authorization    |
| Edge Functions                      | Cloudinary signing, finalization, and privileged operations         | Keeps secrets and privileged checks server-side      |
| Cloudinary                          | Image storage and delivery                                          | Managed media lifecycle and secure asset URLs        |
| Vitest, Testing Library, Playwright | Unit, component, and browser verification                           | Tests behavior at multiple layers                    |

## 5.3 Hardware Configuration

The application is a browser-based web system and does not require specialized client hardware for ordinary use. Development and testing were performed on a standard personal computer with internet access, a modern browser, sufficient storage for source code and dependencies, and access to the non-production cloud services used for verification. For deployment, the application requires a hosted static frontend, Supabase project access, and Cloudinary account configuration managed through protected server-side secrets.

## 5.4 Implementation Procedure

The implementation procedure was as follows:

1. **Frontend foundation:** Existing page patterns, routes, shared components, and quality scripts were inspected. Reusable loading, empty, error, confirmation, list, and page-section components were standardized.
2. **Machine module:** Machine register, create/edit forms, archive behavior, detail tabs, image UI, activity history, filters, responsive cards, and permission-preview behavior were completed.
3. **Operational modules:** Installed parts, maintenance plans/records, and repair records were implemented with search, filters, forms, status transitions, and history views.
4. **Reports and system states:** Dashboard indicators, report previews, export behavior, authentication, password recovery, profile pages, notifications, and not-found/unauthorized states were completed.
5. **Backend schema:** Versioned migrations defined entities, constraints, indexes, triggers, derived views, audit behavior, and RLS policies.
6. **Authentication and authorization:** Email/password authentication and protected profile records were configured. RLS policies enforce Officer and Supervisor permissions and department scope.
7. **Data-layer integration:** Pages were connected from the mock repository to typed Supabase modules and mappers.
8. **Image lifecycle:** Edge Functions were implemented for signing, finalizing, and deleting Cloudinary image assets. The functions validate access and re-check authoritative media metadata.
9. **Verification and hardening:** Formatting, lint, type checks, tests, builds, verification scripts, security header checks, CORS checks, and secret scans were performed.

### Table 4: Project Implementation Timeline

| Phase | Main work                                                             | Output                                                                       |
| ----- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 1     | Frontend quality foundation                                           | Shared states, route tests, typed mock boundary                              |
| 2-3   | Machines, departments, and installed parts                            | Asset register, detail tabs, parts history                                   |
| 4-5   | Maintenance and repairs                                               | Plans, due states, transitions, downtime, evidence UI                        |
| 6-7   | Reports, authentication screens, accessibility, and responsive polish | Accepted frontend contract and visual baseline                               |
| 8-10  | Supabase foundation, schema, Auth configuration, grants, and RLS      | Database and security foundation                                             |
| 11    | Typed Supabase data layer                                             | Domain query and mutation modules verified in isolation/live smoke tests     |
| 12    | Cloudinary Edge Functions                                             | Secure signing, finalization, replacement, deletion, and reconciliation tool |
| 13    | Security and deployment readiness                                     | Verification evidence, open risks, and staging/production checklist          |

### Table 5: Resource Allocation

| Resource                             | Role in implementation                                                       |
| ------------------------------------ | ---------------------------------------------------------------------------- |
| Developer workstation                | Coding, local testing, documentation, and browser verification               |
| VS Code                              | Source editing, debugging, task execution, and project navigation            |
| Node.js and pnpm                     | Dependency installation, scripts, tests, and builds                          |
| Git repository                       | Version history, review, and preservation of project changes                 |
| Supabase project                     | Auth, PostgreSQL, RLS, migrations, and Edge Function deployment              |
| Cloudinary account                   | Non-production image upload, replacement, deletion, and reconciliation tests |
| Test fixtures and throwaway accounts | Safe functional and authorization verification without real employee data    |

## 5.5 Timeline and Milestones

| Phase  | Milestone                                                                        |
| ------ | -------------------------------------------------------------------------------- |
| 1      | Quality foundation, shared UI states, route testing, typed mock boundary         |
| 2      | Machine routes, forms, archive behavior, detail tabs, department scoping         |
| 3      | Installed-parts management and replacement history                               |
| 4      | Maintenance plans, maintenance records, due-state handling                       |
| 5      | Repair reporting, lifecycle transitions, downtime tracking                       |
| 6–7   | Reports, dashboard, authentication, profile, accessibility and responsive polish |
| 8–10  | Supabase foundation, database migrations, Auth, profiles, RLS, grants            |
| 11–12 | Supabase page integration and Cloudinary Edge Functions                          |
| 13     | Security documentation, verification, staging/production readiness work          |

## 5.6 Problems Encountered and Solutions

| Problem                                                       | Solution                                                                                                    |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Different screens could calculate due state differently.      | A central maintenance-window utility defines the 15-day due-soon rule.                                      |
| Manual machine status can become inconsistent with open work. | Status is derived from active maintenance and repair records in both frontend logic and database functions. |
| A UI role switcher could falsely appear to authorize actions. | It was treated as preview-only; real access is enforced by Supabase Auth, grants, and RLS.                  |
| Browser code must not expose Cloudinary secrets.              | Upload signing, finalization, and deletion are handled by server-side Edge Functions.                       |
| Hard deletion would erase history.                            | Archive/void behavior and append-only audit records are used instead.                                       |
| Default platform permissions were broader than required.      | Explicit revocations and grants were added and verified using live negative-case checks.                    |

## 5.7 Success Factors

The main success factors were the clear frontend-first sequence, strict TypeScript contracts, reusable shared UI patterns, versioned migrations, security-focused design, and evidence-based testing. The project also benefited from documenting unresolved decisions instead of silently assuming them, particularly for technical specification limits, departmental master data, staging, and recovery automation.

## 5.8 Lessons Learned

The implementation showed that security, data quality, and user experience are interdependent. A well-designed form is not sufficient if the backend accepts unauthorized data. Similarly, a strong database design is not sufficient if the interface does not make workflows understandable. The work also demonstrated the need to test real deployment configuration, because issues such as CORS, default grants, and signup settings may not be visible in local source code alone.

# Chapter VI — Results and Discussion

## 6.1 Overview of Results

The project delivered a role-based web application covering the primary asset-maintenance workflow: machine registration, installed parts, maintenance, repairs, images, audit history, notifications, and reports. The application contains intentional routes for the main user journeys and a typed data-access layer that maps database records to frontend models. Database migrations define the normalized storage model, and Edge Functions provide a narrow boundary for media operations that require secrets.

## 6.2 Functional Result Analysis

| Objective                      | Implemented result                                                                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Centralize machine information | Machine master records capture identity, department, manufacturer, serial number, capacity, installation, location, lifecycle status, and image. |
| Manage installed components    | Installed parts are associated with machines and retain fitment and replacement history.                                                         |
| Track preventive maintenance   | Plans are separated from completed maintenance records; due states are derived consistently.                                                     |
| Track repairs                  | Repair records capture problem, diagnosis, resolution, dates, assignee, downtime, parts used, remarks, and images.                               |
| Restrict access                | Officer and Supervisor scope is enforced through protected profiles and RLS.                                                                     |
| Preserve history               | Archive-first behavior and append-only audit records avoid destructive loss of information.                                                      |
| Provide reports                | Report previews and CSV export are available within authorized department scope.                                                                 |

## 6.3 Reliability-Oriented Analysis

The design supports reliability by reducing inconsistent state. A machine’s operational status is not independently maintained by several pages; it is derived from open maintenance and repair records. Repair status has higher priority than maintenance status. Similarly, maintenance due-state logic is shared so that dashboard indicators, machine detail screens, and maintenance lists use the same rule.

Database constraints reinforce this reliability. Parent records use restrictive deletion rules, serial numbers use case-insensitive uniqueness where applicable, audit logs reject update and delete operations, and RLS policies prevent users from reading or writing records outside their legitimate scope.

## 6.4 Security and Access-Control Analysis

The security model is based on defense in depth. The frontend hides or disables unavailable actions for clarity, but the authoritative restrictions are in PostgreSQL RLS. Profiles cannot be directly updated through the ordinary data API, preventing a user from changing their own role or department scope. Default broad grants are revoked and then reissued only where necessary.

Cloudinary credentials are isolated from the browser. Before an upload signature is issued, the Edge Function validates the authenticated caller, active profile, role, parent entity, department scope, allowed media type, size, folder, and public identifier. The finalization function retrieves authoritative asset details from Cloudinary and validates them again before storing attachment metadata.

## 6.5 Quality Verification

The repository uses formatting, linting, strict type checking, unit/component tests, production builds, backend verification scripts, and selected browser tests. The implementation has also been reviewed for secret leakage in frontend bundles and responses, CORS configuration, security headers, public signup configuration, and authorization boundaries. These checks discovered and corrected real configuration issues during development.

The project should nevertheless continue to increase page-level tests, accessibility regression coverage, and real-auth end-to-end tests. This is especially important after replacing the earlier mock data layer with live Supabase modules.

### Table 6: Verification and Quality Evidence

| Verification area                                                   | Result                                                                           | Remaining qualification                                      |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Frontend formatting, lint, type checking, unit tests, and build     | Passed repeatedly during phases                                                  | Must be rerun after final UI cutover                         |
| Database constraints, derived status, due state, and query behavior | Live smoke checks passed                                                         | Full reset workflow depends on local container availability  |
| RLS and role matrix                                                 | Officer, Supervisor, anonymous, disabled, IDOR, and archived-write checks passed | Authenticated UI cutover remains deferred                    |
| Cloudinary signing and lifecycle                                    | Machine replacement and repair multi-image lifecycle passed                      | Automated retry/scheduled reconciliation remains future work |
| Secret, CORS, and bundle checks                                     | Secret scans and live CORS checks passed                                         | Production URL allowlist must be finalized at deployment     |
| Responsive and accessibility review                                 | Automated keyboard/semantic checks and accepted exceptions documented            | No full screen-reader or all-viewport browser pass recorded  |

## 6.6 Discussion of Key Findings

The project confirms that a centralized asset register can make maintenance data easier to locate and review. The most important design finding is that data rules should be represented once and reused. Derived status, due-state logic, archive behavior, and role scope are examples where duplication would otherwise create disagreement between pages, reports, and the database.

Another key finding is that secure implementation requires validation in more than one place. Client validation improves the user experience, but database constraints and server-side verification are needed to protect real records. The system therefore combines browser-side forms, typed application modules, PostgreSQL constraints, RLS policies, and Edge Functions.

## 6.7 Limitations and Future Directions

Future work should include approval of the department master, engineering approval of machine technical specification ranges, a separate staging environment, recovery automation for failed image finalization, broader E2E testing, accessibility scanning, and representative-volume performance testing. Optional future extensions may include IoT telemetry integration, spare-parts inventory, approval workflows, scheduled notifications, and mobile field workflows, subject to separate requirements and security review.

# Chapter VII — Conclusion and Future Scope

## 7.1 Summary of Findings

The project resulted in a secure and structured approach to industrial asset and maintenance record management. It integrates core business workflows, focuses on historical traceability, and uses role- and department-aware authorization. The work also shows the practical importance of reviewing real cloud configuration rather than assuming that source code alone guarantees security.

## 7.2 Achievement of Objectives

The primary objectives were substantially achieved. The application provides a machine register, parts, maintenance, repairs, reports, authentication, and attachment handling. It uses a secure architecture with frontend validation, database constraints, RLS, and Edge Functions. The remaining objectives related to production readiness are clearly separated as future work rather than being overstated.

## 7.3 Implications and Recommendations

For a future operational rollout, the organization should approve the official department master, nominate data owners, establish staging and production environments, rotate secrets when operationally required, and adopt a regular database backup/restore and media-reconciliation process. Users should receive basic training on the difference between maintenance plans, performed maintenance, repairs, and archived records.

## 7.4 Future Scope

The system can be extended with approved technical profiles for conveyor equipment, inventory workflows for spare parts, barcode or QR-based asset lookup, automated due-date notifications, scheduled report delivery, telemetry integration, and mobile-friendly field data capture. Each extension should preserve the existing principles of scoped authorization, auditability, validated data contracts, and archive-first history.

## 7.5 Personal Reflections

This project provided practical experience in translating a real operational problem into a usable software system. It improved my ability to design interfaces, write type-safe code, model relational data, test software, and think critically about security. The most valuable lesson was that successful software development requires disciplined documentation, verification, and honest identification of remaining work.

# Chapter VIII — Learning Outcomes

## 8.1 Skills Developed

The work developed skills in full-stack web application development, TypeScript, React, database design, PostgreSQL, authentication, row-level security, serverless functions, cloud media handling, testing, and technical reporting.

## 8.2 Knowledge Gained

The project strengthened knowledge of how frontend and backend responsibilities should be separated. It also clarified the difference between interface-level permissions and real data authorization, the purpose of normalized schemas and migrations, and the role of auditing and archival practices in industrial record systems.

## 8.3 Professional Development

The vocational training improved planning, problem-solving, documentation, debugging, and communication skills. Working through real configuration and security issues encouraged a more evidence-based engineering approach.

## 8.4 Personal Growth

The project increased confidence in handling a large multi-module application and in learning unfamiliar technologies through systematic experimentation and verification. It also emphasized responsibility when working with credentials, access control, and data that may be operationally sensitive.

## 8.5 Future Application

The knowledge gained can be applied to future enterprise applications in manufacturing, logistics, infrastructure, healthcare, and other domains where data ownership, user roles, historical records, and secure workflows are important. The Plant Maintenance and Machine Asset Register System provides a strong foundation for such continued work.

# References

Use the citation style required by the department. Suggested references:

1. React. *React Documentation*. https://react.dev/
2. Vite. *Vite Documentation*. https://vite.dev/
3. Supabase. *Supabase Documentation: Auth, Database, Row Level Security and Edge Functions*. https://supabase.com/docs
4. PostgreSQL Global Development Group. *PostgreSQL Documentation*. https://www.postgresql.org/docs/
5. Cloudinary. *Image and Video Upload API Reference*. https://cloudinary.com/documentation/image_upload_api_reference
6. TypeScript. *TypeScript Handbook*. https://www.typescriptlang.org/docs/
7. SAIL. *Steel Authority of India Limited — Bhilai Steel Plant*. https://www.sail.co.in/

# Annexure Suggestions

- Annexure 1: Internship completion certificate.
- Annexure 2: System architecture diagram.
- Annexure 3: Entity relationship diagram or database schema diagram.
- Annexure 4: Screenshots of Login, Dashboard, Machine Register, Machine Detail, Maintenance, Repair, Reports, and Profile screens.
- Annexure 5: Sample test evidence and validation results.
- Annexure 6: Selected SQL migration or Edge Function excerpts, if permitted by the department.
