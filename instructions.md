# Araha Central — Project Instructions

> **Purpose:** This is the canonical product, architecture, engineering, and collaboration reference for Araha Central. Read it before making implementation decisions. Update it whenever an agreed requirement, dependency, architectural decision, or development rule changes.
>
> **Status (21 December 2026):** Araha Central is deployed and accessible on the Firebase-provided Hosting domain. The user has verified sign-in, Firestore access, task creation, and persistence after page refresh. Firestore rules were deployed separately and are owner-restricted. The task workspace has now been expanded in GitHub to support multiple HTTP(S) links, categories, tags, subtasks, search across task metadata, status/priority/category filters, and sorting. These latest changes still require a fresh Cloud Shell build and Hosting deployment, followed by browser verification. Do not connect the custom domain until the user approves.

## 1. Product identity

- **Product:** Araha Central
- **Parent brand:** Araha
- **Primary domain:** `araha.co.in`
- **Repository:** https://github.com/archith1915/araha-central
- **Concept:** A private, unified personal management environment — a personal operating system for organising tasks, time, knowledge, records, reminders, subscriptions, warranties, and other important parts of everyday life.
- **Audience:** One intended user. This is a personal application, not a public multi-tenant SaaS product.
- **Brand character:** Premium, polished, restrained, dependable, private, and practical.
- Use “Araha Central” in product-facing branding. Do not rename the product or introduce sub-brands without discussing it first.

Proposed domain plan (not yet configured):
- Frontend: `central.araha.co.in`
- Optional API endpoint: `api.central.araha.co.in`
- Parent brand: `araha.co.in`

Do not create a separate API server merely because an API subdomain is reserved. Firebase services and Cloud Functions may be sufficient initially. Decide based on actual requirements.

## 2. Product principles

1. **One coherent application:** Modules work together through shared navigation, search, reminders, settings, and consistent data conventions.
2. **Privacy by design:** Private journal and note content must be encrypted on the client before it reaches Firestore.
3. **Reliable reminders:** Reminder definitions and recurrence are centralised. Individual modules must not create independent notification scheduling systems.
4. **Progressive delivery:** Build a working, testable foundation and deliver modules in phases. Do not generate disconnected placeholder screens.
5. **Maintainability:** Keep business logic out of UI components. Use typed models, feature boundaries, reusable services, and explicit validation.
6. **No silent scope changes:** Ask before changing an agreed requirement, replacing an approved technology, removing a feature, or introducing a paid dependency/service.

### Cost governance (approved 21 December 2026)

- Firebase remains on the **Blaze (pay-as-you-go) plan**. Do not downgrade or change the billing plan unless the user explicitly asks.
- The objective is minimum practical total cost while preserving the approved product requirements, security, reliability, and user experience. Do not interpret this as a requirement to avoid every paid service.
- Before adding or enabling a service, API, integration, scheduled job, database feature, or third-party dependency that may increase charges, check current pricing and explain the expected incremental cost and relevant free allowances. Obtain the user's approval when the cost is material, recurring, difficult to estimate, or introduces a new billable resource.
- Prefer existing Firebase/GitHub capabilities and usage-based services over duplicative infrastructure. Do not create always-on compute, duplicate environments, unnecessary functions, excessive scheduled invocations, or redundant data pipelines.
- Design for cost-efficient Firestore usage: query only required fields/documents where possible, paginate, avoid listener fan-out and unbounded real-time listeners, debounce search, batch writes appropriately, and avoid repeated reads caused by UI re-rendering.
- Minimise Storage egress and retained data; define sensible upload limits and avoid unnecessary copies or repeated downloads.
- Monitor Firebase usage and billing. Budget alerts are notifications, not hard spending caps; where practical, add usage limits, quotas, rate limits, and operational safeguards as separate controls.
- Never assume a Firebase feature is free because the project is on Blaze or because a free allowance exists. Verify current pricing, quotas, regional pricing, and likely usage before implementation.
- Do not enable a paid Google Cloud product or a new billable API merely to simplify deployment if a lower-cost supported alternative exists. Explain trade-offs before proceeding.
- Do not promise a fixed bill unless usage is bounded and the pricing model supports that conclusion.
7. **No false completion:** Do not describe mock data, UI-only controls, or unfinished integrations as functional.
8. **Security over convenience:** Never put privileged credentials or secrets in frontend code, mobile bundles, Git history, or public documentation.

## 3. Development environment and tooling constraints

**The user's laptop is not a development machine and must not be treated as one.** The user has no local GitHub client, VS Code, Android Studio, or other development toolchain installed. Development, builds, and testing must be organised around browser-accessible GitHub and Firebase services.

Requirements:
- Do not ask the user to install or use Git, GitHub Desktop, VS Code, Android Studio, Node.js, npm, Java, Gradle, or local Android SDK tools as a prerequisite.
- Make repository changes through GitHub's web interface or supported GitHub integrations/API workflows. Prefer direct, reviewable commits or pull requests with clear commit messages.
- Use GitHub Actions for automated dependency installation, linting, type-checking, tests, web production builds, and Android APK/AAB cloud builds.
- Use Firebase Console and supported Firebase cloud workflows for project configuration, Authentication, Firestore, Storage, Functions, Hosting, and deployment.
- Use Firebase Hosting preview channels or another approved hosted preview environment for browser-based testing. Use deployed test/staging resources rather than assuming a local development server is available.
- Do not make Firebase Emulator Suite or local emulators a mandatory part of the user's workflow. If emulators are useful for CI, run them in GitHub Actions or another cloud environment and document the setup.
- Android builds and signing must happen in a cloud CI environment. Never require the user to open or build the project in Android Studio locally.
- Provide instructions as exact browser navigation steps, GitHub workflow changes, Firebase Console steps, or commands that run inside a cloud environment such as GitHub Actions/Codespaces when explicitly chosen.
- Do not assume GitHub Codespaces is enabled, free, or available on the user's account. Check availability and cost before relying on it; prefer GitHub web editing and Actions where practical.
- Any proposed workflow must identify where code is edited, where dependencies are installed, where tests execute, where artifacts are produced, and how the user reviews the result.
- If a task cannot be completed entirely through the available GitHub/Firebase web and cloud tooling, explain the limitation and propose the least-laptop-dependent alternative before proceeding.

The user may use an ordinary web browser to access GitHub and Firebase. Do not confuse browser access to those services with having local development tools installed.

## 3. Platforms and behaviour

### Required platforms
- Responsive web application for desktop and mobile browsers.
- Installable Android application built from the same React frontend using Capacitor.
- Maintain one shared frontend codebase. Avoid a separate native Android UI unless a future requirement justifies it.
- The user does not have Android Studio available locally. Prefer cloud CI builds (for example, GitHub Actions) for APK/AAB generation. Do not make local Android Studio a prerequisite.

### Offline behaviour
- Previously loaded data can be viewed.
- Previously downloaded private notes and journal entries can be viewed after the user unlocks encryption.
- Already scheduled Android local notifications should continue without internet, subject to Android permissions and OS behaviour.
- **No offline create/edit in the initial release.** Disable editing clearly while offline. Do not accidentally rely on Firestore's queued offline writes for user edits.
- Show clear states: Online, Offline, Synchronising, and Sync failed.
- Reconcile local cache and reminder schedules after connectivity returns.

### Notifications
- Android notifications are required when the Android app is installed and notification permission is granted.
- Browser/web push notifications are not required. Do not add browser notification prompts or web push infrastructure without approval.
- Use Capacitor Local Notifications for scheduled Android reminders.
- Account for Android 13+ notification permission and Android 12+ exact-alarm restrictions. Provide a graceful inexact-alarm fallback where appropriate and explain limitations in the UI.
- Reconcile schedules after app launch/resume, data sync, app upgrade, timezone changes, device reboot where supported, and permission changes.
- If the app is uninstalled or notification permission is denied, notifications cannot be guaranteed. Do not imply otherwise.

## 4. Approved technology stack

Use this stack unless a change is explicitly discussed and recorded here. Select mutually compatible stable versions at implementation time; do not blindly pin outdated versions from old examples.

### Frontend
- React
- Vite
- TypeScript with strict mode
- Tailwind CSS
- shadcn/ui components, with component source owned in the repository and built on accessible primitives
- React Router
- Zustand for small client/UI state
- TanStack Query for asynchronous/server state where it adds value
- React Hook Form and Zod for forms and runtime validation
- TipTap for rich-text editing
- Lucide icons through the React icon package
- date-fns and date-fns-tz, or another explicitly approved timezone-aware date utility
- `rrule` for recurrence parsing and generation where appropriate

### Backend and data
- Firebase Authentication
- Cloud Firestore
- Firebase Storage for attachments
- Firebase Cloud Functions for trusted server-side operations, scheduled jobs, and email sending
- Firebase App Check where supported and practical
- Firebase Hosting may be used if it suits deployment.

### Local data and Android
- Dexie.js over IndexedDB for controlled local cache and local application data.
- Capacitor to package the shared React app for Android.
- Capacitor Local Notifications for Android scheduled notifications.
- Add Capacitor plugins only when a real feature requires them (for example filesystem, network status, app lifecycle, share, camera, or secure storage).

### Testing and quality
- Vitest
- React Testing Library
- Playwright for important end-to-end web flows when appropriate
- ESLint and Prettier
- TypeScript strict checks and production build must pass before a phase is considered complete.

### Dependency policy
- Prefer actively maintained, well-documented libraries with a clear purpose.
- Avoid adding a dependency for functionality that is simple, stable, and better implemented with existing platform APIs.
- Check licence, maintenance, bundle impact, security posture, and compatibility before adding a dependency.
- Record meaningful dependency additions/removals in this file.
- Do not install multiple libraries that solve the same problem without a documented reason.

## 5. Explicitly avoid unless approved

- **Supabase:** Not approved. Firebase is the chosen backend.
- **A separate backend framework/server by default:** Do not introduce Express, NestJS, Laravel, or another API server just to proxy ordinary Firestore operations. Use Cloud Functions for trusted operations. A dedicated API may be considered later for a demonstrated need.
- **Separate native Android frontend:** Do not build a second Kotlin/Java UI. Capacitor should reuse the web application.
- **Browser push notifications:** Out of scope for the initial product.
- **Offline editing:** Out of scope for the initial release.
- **Client-side privileged operations:** Never put service-account credentials, SMTP credentials, private API keys, OAuth client secrets, or Admin SDK code in the frontend.
- **Secrets in source control:** Never commit `.env` files containing secrets, service-account JSON, private keys, signing files, recovery keys, real user data, or production exports.
- **Hardcoded user identifiers:** Do not hardcode a Firebase UID in application logic or security rules. Resolve the signed-in user and scope data to that UID.
- **One giant Firestore document:** Store independent records in separate documents.
- **Unencrypted private content:** Do not send plaintext journal or private note titles/content/attachments to Firestore or Storage when client-side encryption is required.
- **Fake security:** Firebase encryption at rest alone does not satisfy the client-side encryption requirement.
- **Unreviewed cryptography:** Do not invent cryptographic algorithms, roll custom primitives, or claim a design is secure without testing and review.
- **Unnecessary paid services:** Do not introduce a paid API, SaaS, or plugin without checking pricing and obtaining approval.
- **Dead UI:** Every visible control must work, be clearly disabled with an explanation, or be labelled as not yet available.
- **Destructive changes without confirmation:** Do not delete or overwrite user data, Firebase resources, production configuration, or repository history without explicit approval.

## 6. Functional scope

The following is product scope, not a claim that features are implemented.

### 6.1 Dashboard
- Today's tasks, overdue tasks, upcoming events, and reminders.
- Subscription expenditure and upcoming renewals.
- Upcoming warranty expirations.
- Recently edited notes and quick journal entry.
- Configurable widgets/layout where practical.
- Useful empty states and quick actions.

### 6.2 Tasks
- Categories, tags, priorities (low, medium, high, urgent), and statuses.
- Due dates and optional start dates.
- Subtasks.
- Recurring tasks and task-instance history.
- Links/URLs on tasks: allow one or more links to be attached to a task, with an optional user-defined label. Display links clearly in task details and make them open safely in the browser. Validate URL schemes; allow only approved web schemes such as `https:` and `http:` (do not permit `javascript:` or other executable schemes). Current implementation stores links as a structured array on each task document; revisit a child collection only if real usage requires it.
- Search, filters, sorting, and archive support.
- Completing a recurring task should create/advance to a distinct occurrence while preserving history. Do not simply reopen the same completed task.

### 6.3 Calendar
- Internal calendar is the primary source of truth.
- Day, week, month, and agenda views.
- All-day events, timezones, recurrence, exclusions, and reminders.
- **Initial Google Calendar integration is one-way, read-only import:** the app fetches events from the user's selected Google calendars and displays them in the Araha Central calendar.
- Araha Central must not create, update, or delete Google Calendar events. Do not request write scopes or expose Google CRUD actions in the app during this initial phase.
- Internal events remain managed by Araha Central and are not written back to Google Calendar.
- Store Google calendar/event IDs, sync tokens, and sync status to support incremental read-only synchronisation and duplicate prevention.
- Handle deleted/updated external events during refresh without modifying the Google account.
- Make the source of each calendar event clear (internal vs imported Google event). Imported Google events should be read-only in Araha Central; do not offer edit/delete controls for them.
- Two-way synchronisation or any write-back capability is deferred and requires explicit approval.

### 6.4 Central reminders
- One-time, daily, weekly, monthly, yearly, and custom recurrence.
- Multiple advance notices per item (for example 7 days, 3 days, and 1 day before).
- Snooze, completion, open-item actions, and notification history.
- Shared reminder service for tasks, events, subscriptions, warranties, and custom reminders.
- Snoozing creates a one-off snoozed occurrence; it must not mutate the original recurrence rule.
- Use deterministic notification identifiers to prevent duplicate scheduling.
- Use timezone-aware recurrence calculations.

### 6.5 Journal
- Multiple entries per day.
- Rich-text content.
- Mood and tags.
- Calendar navigation and search.
- Client-side encryption of private content and, where practical, sensitive metadata.

### 6.6 Notes and knowledge
- Rich-text notes using TipTap.
- Folders and nested folders.
- Tags, favourites, pinning, attachments, and search.
- Client-side encryption for private note titles/content and private attachments.
- Local search over downloaded/decrypted records; Firestore cannot full-text search ciphertext.

### 6.7 Subscriptions and renewals
- Provider/name, website, amount, currency, billing cycle, next billing date, trial end date, auto-renewal, status, payment method label, cancellation URL, and reminders.
- Support weekly, monthly, quarterly, half-yearly, yearly, and custom intervals as appropriate.
- Monthly/annual expenditure summaries.
- Renewal and trial-expiry reminders.

### 6.8 Warranties
- Product, manufacturer, model, serial number, purchase date/price, currency, warranty start/end, retailer, invoice attachments, and reminders.
- Expiry notifications and searchable records.

### 6.9 Custom embedded pages
- User-created pages with names and multiple configurable website embeds.
- Configure URL, title, dimensions/layout, and position; allow reordering/resizing where feasible.
- Respect third-party iframe restrictions such as CSP `frame-ancestors` and `X-Frame-Options`.
- If a site blocks embedding, explain why where possible and provide an open-in-new-tab fallback. Never promise every website can be embedded.

### 6.10 Email
- Manual composition: To, CC, BCC, subject, rich body, attachments, templates, drafts, send status, and retry.
- Automated daily agenda, weekly review, and relevant task/subscription/warranty reminders.
- Initial scope is outbound email. Receiving or managing an inbox is a separate future feature.
- Existing email/domain hosting must remain on its current, separate server. Do not require mail-hosting migration.
- Prefer a secure HTTPS mail API on the existing mail server if available; otherwise use a server-side authenticated SMTP relay from Cloud Functions.
- SPF, DKIM, and DMARC should be configured for deliverability.
- Use server-side secrets, send queues, idempotency, retries, and delivery-state tracking. Never send SMTP credentials to browser or Android clients.

### 6.11 Global search and settings
- Global search across accessible modules, respecting encryption and local availability.
- Settings for theme, timezone, notifications, encryption, backup, and integrations.

### Task module implementation status (21 December 2026)
- Existing task records remain compatible: missing optional fields are normalised to empty arrays/strings when read.
- Current task model supports multiple labelled HTTP(S) links, category, comma-separated tags, and subtasks with completion state.
- Task list supports text search across title, description, category, tags, link labels/URLs, and subtask titles; filters for status, priority, and category; and sorting by creation date, due date, priority, or title.
- Subtask completion is persisted independently within the parent task document.
- Recurring task rules and occurrence history are not yet implemented. Do not represent recurring tasks as complete until the recurrence model, generation rules, and history behaviour are built and tested.
- The expanded task implementation must pass TypeScript, lint, unit tests, and production build in Cloud Shell/GitHub Actions before deployment.

## 7. Authentication and single-user access

- Firebase Authentication is the approved authentication system.
- Registration must be restricted/disabled for general public use. The product is intended for one user.
- Support secure sign-in, email verification, and password reset as required.
- Optional Google sign-in may be added after configuration and review.
- Hidden UI controls are not a security boundary. Enforce access in Firestore Rules and trusted functions.
- All user data must be scoped to the authenticated UID.
- Avoid exposing account existence or private data through unauthenticated endpoints.

## 8. Firestore data architecture

Use separate typed documents for independently managed records. Avoid a single oversized user document.

Suggested logical structure (refine during implementation; do not create every collection immediately):

```text
users/{uid}/
  profile/main
  settings/preferences
  settings/notificationSettings
  settings/encryptionSettings
  settings/calendarSettings
  categories/{categoryId}
  tasks/{taskId}
  calendarEvents/{eventId}
  reminders/{reminderId}
  reminderOccurrences/{occurrenceId}
  journalEntries/{entryId}
  notes/{noteId}
  noteFolders/{folderId}
  subscriptions/{subscriptionId}
  warranties/{warrantyId}
  customPages/{pageId}
  emailTemplates/{templateId}
  notificationHistory/{notificationId}
  devices/{deviceId}
  integrations/googleCalendar
  encryption/keyMetadata
```

Data conventions:
- Use Firestore Timestamp values for instants; persist timestamps consistently in UTC.
- Store an IANA timezone identifier (initial device/user default may be `Asia/Kolkata`) for user-facing date and recurrence calculations.
- Use consistent `createdAt`, `updatedAt`, and where appropriate `deletedAt` fields.
- Prefer soft deletion where undo/history/references matter.
- Store attachments in Firebase Storage, not as large binary data in Firestore.
- Add composite indexes for real query patterns and commit index configuration.
- Use transactions/batched writes for logically related updates.
- Keep data access behind typed repository/service functions rather than scattering raw Firestore calls across components.
- Validate field requirements, indexes, security rules, and migration needs before adopting example schemas.

## 9. Client-side encryption requirements

Client-side encryption is required for private journal entries and private notes. This is foundational and must be designed before implementing those modules.

Target design:
- AES-256-GCM for authenticated content encryption.
- Argon2id for passphrase-based key derivation through a reputable, reviewed implementation compatible with supported platforms.
- Generate cryptographically secure random salts and unique nonces/IVs. Never reuse an AES-GCM nonce with the same key.
- Generate a random master encryption key. Derive a key-encryption key from the user's separate encryption passphrase and use it to wrap the master key.
- Store only wrapped/encrypted key material and necessary KDF/version metadata in Firebase. Never store the passphrase or plaintext master key there.
- Provide a separately generated recovery key and a carefully explained recovery process. The user must understand that losing both passphrase and recovery material can make encrypted content unrecoverable.
- Support versioned ciphertext and a migration path for future cryptographic parameter changes.
- Encrypt private note titles, note bodies, journal bodies, and private attachments. Evaluate whether tags/mood/metadata also need encryption; minimise sensitive plaintext metadata.
- Decrypt only on the client after the user unlocks the private workspace.
- Lock private content on sign-out and protect local cached data.
- Do not persist an unwrapped master key in plaintext in IndexedDB/localStorage. Evaluate platform secure storage for Android and realistic limitations of browser key persistence.
- Web Crypto API can provide cryptographic primitives; use an audited Argon2id implementation rather than attempting to implement Argon2id.
- Search encrypted content locally after download/decryption. Do not pretend server-side search can inspect ciphertext.
- Document the threat model and metadata that remains visible (for example record IDs, timestamps, approximate sizes, and collection structure unless separately protected).
- Test wrong passphrase, recovery, passphrase change, interrupted writes, sign-out locking, cache isolation, and ciphertext version migration.
- Do not claim client-side encryption is production-ready until implementation and security tests have been reviewed.

## 10. Reminder engine and Android scheduling

Implement a central `ReminderService` and a clear boundary between Firestore reminder definitions and device-local notification instances.

- Firestore is authoritative for reminder definitions and occurrence state.
- Android local notifications are scheduled through Capacitor Local Notifications.
- A rolling scheduling window (initially around 30 days) may be used to stay within platform/plugin constraints; validate actual limits during implementation.
- Reconcile schedules on app launch/resume, successful data sync, reminder changes, app upgrades, timezone changes, device reboot where supported, and permission changes.
- Use stable/deterministic IDs derived from reminder and occurrence identifiers.
- Prevent duplicate scheduling and stale notifications.
- Snooze must not alter the source recurrence rule.
- Calculate recurring occurrences with timezone-aware logic and test daylight-saving transitions.
- Keep notification history and accurately report scheduling/delivery limitations.
- Notification actions may include Open, Complete, and Snooze where supported and reliable.
- Do not depend on FCM for local scheduled reminders. FCM may be considered later for remote push, but is not required initially.

## 11. Google Calendar integration

**Approved initial scope: one-way, read-only import from Google Calendar into Araha Central.**

- Google Calendar is optional; the internal calendar must work independently.
- The application may fetch events from the user's selected Google calendars and display them in Araha Central.
- Do not create, update, or delete Google Calendar events from Araha Central.
- Do not request Google Calendar write scopes during the initial implementation.
- Imported Google events are read-only in Araha Central; clearly identify their source and do not show edit/delete controls for them.
- Internal events remain owned and editable within Araha Central and are never written back to Google Calendar.
- Store external calendar/event IDs and sync tokens as needed for incremental read-only synchronisation and duplicate prevention.
- Refreshing imported data may reflect changes or deletions made directly in Google Calendar; it must never modify the Google account.
- Any future two-way sync or write-back capability requires explicit user approval and an update to this document.
- Store OAuth refresh tokens and other sensitive credentials only in trusted server-side storage. Request the narrowest read-only scopes that satisfy the approved feature.
- Do not automatically publish task reminders as Google Calendar events.

## 12. Email integration and existing mail hosting

- Preserve the user's existing domain/email hosting on its separate server.
- Do not move DNS/MX/mail hosting as a prerequisite for this application.
- Investigate whether the existing host offers an authenticated HTTPS mail API. If not, use a secure server-side SMTP relay.
- Cloud Functions or another trusted server-side component must perform sending.
- Store credentials in Firebase/Google Secret Manager or an equivalent server-side secret store.
- Never put SMTP username/password, private API keys, or OAuth client secrets in Vite environment variables exposed to the client.
- Use queueing, idempotency keys, retries with backoff, and status tracking to prevent duplicate sends.
- Configure and verify SPF, DKIM, and DMARC without disrupting existing mail delivery.
- Keep inbound email/mailbox management out of initial scope.

## 13. UI and user experience standards

- Visual direction: premium, modern, calm, polished, and restrained.
- Build a coherent design system: spacing, typography, colours, borders, elevation, radii, states, and responsive breakpoints.
- Support light and dark themes. Choose a neutral, refined base palette; avoid excessive gradients, saturated colours, decorative effects, and visual clutter.
- Prioritise readability, information hierarchy, keyboard accessibility, responsive behaviour, and useful empty/loading/error states.
- Desktop should use space effectively; mobile should feel intentionally designed, not merely compressed.
- Navigation should be consistent across modules. Use a desktop sidebar and an appropriate mobile navigation pattern.
- Use Lucide icons consistently. Avoid mixing unrelated icon styles.
- Use accessible shadcn/ui components and preserve focus states, labels, and keyboard interaction.
- Use confirmation for destructive actions and clear feedback for successful/failed operations.
- Do not use emoji as a substitute for interface icons.
- Do not add visual controls that are not connected to real functionality.
- Do not introduce a new design system or major UI library without approval.

## 14. Code organisation and implementation rules

Use feature-oriented organisation. The exact structure can evolve, but preserve clear boundaries:

```text
src/
  app/                 # app bootstrap, router, providers, layouts
  components/
    ui/                # shared UI primitives
    common/            # shared application components
    editors/
    dialogs/
  features/
    dashboard/
    tasks/
    calendar/
    reminders/
    journal/
    notes/
    subscriptions/
    warranties/
    custom-pages/
    email/
    settings/
  services/             # Firebase, encryption, reminders, email, calendar, storage
  hooks/
  stores/
  types/
  utils/
  styles/
functions/
  src/
    email/
    calendar/
    reminders/
    scheduled/
android/
  # Capacitor-generated/native Android project
```

Rules:
- TypeScript strict mode; avoid `any`. If unavoidable, isolate it, explain why, and validate at runtime.
- Keep components focused. Extract reusable logic and keep business rules in services/domain functions.
- Use Zod schemas for untrusted input and important persisted-data boundaries.
- Centralise Firebase initialisation and configuration.
- Never initialise Firebase repeatedly in individual components.
- Keep environment-specific configuration out of source files.
- Use clear names and consistent file naming.
- Avoid giant components, duplicated business logic, deeply nested conditionals, and unnecessary abstractions.
- Do not use direct DOM manipulation where React state/rendering is appropriate.
- Handle loading, empty, error, and permission-denied states explicitly.
- Use transactions or idempotent server operations where duplicate requests could cause data corruption or duplicate emails.
- Add tests for recurrence, encryption boundaries, access-control assumptions, and other high-risk business logic.
- Preserve existing behaviour when changing code. Check all callers and dependencies before refactoring.

### Collaboration and code delivery
When providing code or editing project files:
- Prefer complete, copy-paste-ready replacement files over isolated fragments when the user needs to replace a file.
- State the exact file path and whether to create or replace it.
- Include exact terminal commands and where to run them.
- Do not use unexplained placeholders in code intended to run.
- Do not omit imports, configuration, or required related changes.
- Do not silently remove existing features to make a change easier.
- Explain manual Firebase Console, Google Cloud, DNS, mail-hosting, or GitHub configuration separately and precisely.
- If a file has not been inspected, do not claim its current contents or assume its structure.

## 15. Environment, Git, and repository safety

- Keep the GitHub repository public only for source code and non-sensitive project documentation.
- Commit this `instructions.md` file and update it as decisions evolve.
- Include a safe `.gitignore` before adding local environment files or build outputs.
- Commit an `.env.example` containing variable names and non-secret examples only; never commit actual secrets.
- Keep development and production Firebase projects/configurations separate where practical.
- Use separate Firebase configuration values for local development and production.
- Never use production data to test schema changes, encryption migrations, or destructive operations.
- Use feature branches or small, reviewable commits for significant changes.
- Do not force-push, rewrite repository history, delete branches, or overwrite production files without explicit approval.
- Before suggesting a command that deletes files/resources or resets state, explain its impact and obtain confirmation.
- Firebase client configuration is not a substitute for security rules. Protect all data with Firestore Rules, Storage Rules, Authentication, and server-side authorisation.
- Cloud Functions using the Admin SDK bypass Firestore Security Rules; every function must independently verify authentication, authorisation, input, and ownership. Create Functions only for requirements that genuinely need trusted server-side execution, and assess their invocation, compute, and network costs first.

## 16. Security and deployment checklist

Before production:
- Firebase Authentication configured and restricted to the intended user.
- Firestore Security Rules tested with authenticated and unauthenticated cases.
- Storage Rules tested for ownership and allowed file types/sizes.
- Firebase App Check configured where supported.
- Cloud Functions validate identity and authorisation on every protected operation.
- Secrets stored server-side, not in source control or client bundles.
- HTTPS and correct custom-domain configuration.
- No production credentials or private data in GitHub.
- Dependency audit and build checks.
- Encryption and recovery flows tested before storing real private content.
- Backup/export and restore procedure documented.
- Android notification permissions and exact-alarm fallback tested on real devices.
- Email delivery, SPF, DKIM, DMARC, retries, and duplicate-send prevention tested.
- Google Calendar OAuth scopes and token storage reviewed.
- Error handling must not expose secrets, private content, or stack traces to users.

## 17. Development roadmap

Implement in phases. Each phase must build on a working application and include validation before moving forward.

### Phase 0 — Repository and project foundation
- Establish this document as the canonical specification.
- Create project scaffolding and safe `.gitignore`.
- Configure React, Vite, TypeScript strict mode, Tailwind, shadcn/ui, linting, formatting, and tests.
- Establish responsive app shell, routing, design tokens, and theme.
- Create Firebase project and configure Authentication, Firestore, Storage, and Functions as needed.
- Add environment configuration and safe example file.
- Add GitHub Actions checks for lint, typecheck, and build.

### Phase 1 — Authentication and data foundation
- Authentication flow and single-user access restrictions.
- Firestore data layer, typed repositories, security rules, and indexes.
- App settings, profile, timezone, and application navigation.
- Development/production configuration separation.

### Phase 2 — Tasks and categories
- Categories, task CRUD, priorities, statuses, subtasks, filters, and search.
- Recurring task model and occurrence history.
- Unit tests for task and recurrence domain logic.

### Phase 3 — Calendar and central reminders
- Internal calendar and event recurrence.
- Central reminder definitions and occurrence engine.
- Capacitor Android integration and local notifications.
- Permission handling, scheduling reconciliation, snooze, history, and timezone tests.

### Phase 4 — Encryption foundation, journal, and notes
- Threat model and key lifecycle.
- Master-key wrapping, passphrase, recovery key, versioned encryption.
- Lock/unlock lifecycle and local cache handling.
- Journal and TipTap notes with client-side encryption.
- Search over locally decrypted/downloaded content.
- Security tests before real private data is entered.

### Phase 5 — Subscriptions, warranties, and attachments
- CRUD, expenditure summaries, expiry/renewal calculations, and reminders.
- Secure attachment handling and encrypted private attachments where applicable.

### Phase 6 — Integrations and email
- Google Calendar one-way read-only event import (fetch only; no create/update/delete operations against Google Calendar).
- Outbound email using existing mail hosting through a secure server-side route.
- Manual composer, templates, automated agenda/review/reminder emails, queue, and retries.

### Phase 7 — Custom pages, dashboard, and global search
- Configurable dashboard widgets.
- Custom pages and iframe embedding with fallback.
- Cross-module search with encryption-aware behaviour.

### Phase 8 — Hardening and release
- Offline read-only behaviour and cache isolation.
- Security, backup/restore, accessibility, performance, and end-to-end testing.
- Android cloud build pipeline and signed APK/AAB.
- Production deployment, custom domain, and operational documentation.

Phases may be reordered only when dependencies justify it. Encryption and the reminder engine are foundational; do not postpone their design until after dependent modules are complete.

## 18. Definition of done

A feature is not complete merely because its screen exists. Before marking a feature complete:
- Its core user flows work end-to-end.
- Data persists correctly and is scoped to the authenticated user.
- Loading, empty, error, offline, and permission states are handled.
- Input validation and relevant security checks are in place.
- Responsive behaviour and keyboard accessibility are checked.
- Relevant unit/integration tests pass.
- TypeScript, lint, and production build pass.
- No secrets or private data are exposed.
- Documentation is updated where the feature changes architecture, configuration, or operating procedures.

## 19. Keeping this document current

This file is a living project contract.

Update it whenever:
- The user approves a library, framework, service, or architectural change.
- A product requirement is added, removed, clarified, or deferred.
- A data model, security boundary, integration, or deployment method changes.
- A constraint or coding rule is established.
- A roadmap phase is completed or materially reordered.

When updating:
1. Preserve still-valid decisions and requirements.
2. Edit the relevant section instead of appending contradictory instructions.
3. Mark decisions as Approved, Proposed, Deferred, or Out of scope where status could be ambiguous.
4. Record important decisions with a date when useful.
5. Never record credentials, private keys, recovery keys, tokens, or personal data in this file.
6. If an old decision is superseded, remove or clearly mark it as superseded so a new ChatGPT conversation does not follow stale instructions.

At the beginning of a new ChatGPT conversation about this project, provide the repository link and ask the assistant to read `instructions.md` before proposing or changing implementation details. The assistant should use this file as project context, identify conflicts with newer explicit instructions, and update the file after an agreed change.

## 20. Current setup status

| Item | Status |
|---|---|
| Product name: Araha Central | Approved working name |
| GitHub repository | Public repository created; initial scaffold committed to main |
| Repository visibility | Public |
| Primary domain: araha.co.in | Existing |
| Frontend subdomain | Proposed: central.araha.co.in |
| API subdomain | Proposed: api.central.araha.co.in |
| Firebase project | Created: `araha-central` |
| Firebase Web App registration/configuration | Registered; client configuration committed to app |
| Firebase Hosting deployment | Hosting enabled; GitHub Actions deployment workflow added; authentication method and first successful deployment require verification; use Firebase-provided domain first |
| React/Vite/TypeScript foundation | Scaffold, Firebase SDK, sign-in gate, and initial task CRUD committed; CI workflow added; verify latest run before treating checks as passing |
| Firebase Authentication | Email/Password enabled; sign-in-only client flow committed; owner-restricted rules are in place and require deployment verification |
| Firestore | Database created; owner-restricted rules committed; deployment and access tests require verification |
| Firebase Storage | Bucket created; owner-restricted rules committed; deployment and access tests require verification |
| Cloud Functions | Not configured |
| Capacitor Android project | Not started |
| Google Calendar integration | Approved: one-way read-only fetch/import initially; no Google-side create/update/delete |
| Existing mail-server integration | Future phase; hosting must remain in place |

**Do not treat proposed subdomains or unconfigured Firebase services as deployed.**

### Firebase project identifier

- Firebase Project ID: `araha-central` (provided by the user on 20 December 2026).
- Firebase Hosting initial preview domain: use the Firebase-provided `araha-central.web.app` / `araha-central.firebaseapp.com` domain after Hosting is initialised; do not connect the custom domain yet.
- The Firebase Web App is registered and its public client configuration is already stored in `.env.example`. Do not request it again. Keep privileged credentials out of the repository.


### Firebase Web App configuration

- Firebase Web App is registered as `Araha Central Web` (user supplied configuration on 20 December 2026).
- Firebase client configuration is stored in `.env.example` as Vite environment variables; the application reads them through `src/lib/firebase.ts`.
- Firebase Analytics is initialised only when a measurement ID is present and the browser supports it.
- Client Firebase configuration is not a privileged secret. Never commit service-account JSON, Admin SDK credentials, private keys, or SMTP secrets.
- CI/deployment must receive the Vite configuration through GitHub Actions repository variables or another approved build-time configuration mechanism. Do not assume `.env.example` is automatically loaded in GitHub Actions.
- Firestore and Storage use owner-restricted rules committed in the repository; verify the deployed rules and test both allowed and denied access before production use.


### Current implementation notes (20 December 2026)

- Firebase project `araha-central` has Email/Password Authentication enabled, and the Firestore database and Storage bucket have been created by the user.
- Firebase client SDK configuration is wired through Vite environment variables. `.env.example` contains the registered web app's public client configuration; it does not contain Admin SDK credentials.
- Sign-in-only UI is implemented; the app does not provide public account registration. Create the first account in Firebase Console (Authentication > Users > Add user). Do not enable public sign-up UI.
- Firestore and Storage rules are restricted to the owner's Firebase Authentication UID supplied by the user. Do not change this UID or relax the allowlist without explicit approval.
- Initial Tasks module supports create, list, status update, delete, search, priority, due date, description, and one optional HTTP(S) link. Multi-link support remains a future enhancement; the product requirement is one or more links per task and must be completed before marking that requirement done.
- Do not claim CI or Hosting deployment succeeded until the GitHub Actions run and deployed Firebase URL have been checked.


### Owner account security

- Owner Firebase Auth UID: `m50wrCE1wDQnR0PvzaNSZDyOQL23`.
- Firestore and Storage rules allow access only to this UID under `/users/{uid}`.
- Never expose the UID as a credential; it is an identifier, while Firebase Authentication remains the access control.


## Calendar implementation update — 21 December 2026

- User explicitly chose **Sunday as the first day of the week**. All calendar week layouts and month-grid offsets must use Sunday-first ordering.
- Initial internal calendar implementation committed:
  - `src/lib/calendar.ts`: Firestore CRUD service scoped to `users/{uid}/calendarEvents`.
  - `src/pages/CalendarPage.tsx`: month and agenda views; create, edit and delete events; all-day flag; title, description, location, start and end date/time.
  - `src/App.tsx`: calendar route now renders the functional calendar page.
  - `src/index.css`: responsive calendar styles.
- Calendar data is stored separately from Tasks. No Google Calendar API, Cloud Functions, scheduled jobs, or new paid infrastructure has been added.
- Calendar supports Sunday-first month view and agenda filtered to the currently selected month; previous/next/Today navigation updates both views.
- Event click opens a details modal with date/time, location, description, recurrence summary, edit and delete-series actions.
- Recurrence is stored as a rule on the parent event (daily, weekly, monthly, yearly; configurable interval; optional end date). Occurrences are generated client-side for the visible date range; no per-occurrence Firestore writes or scheduled functions are used.
- Editing a recurring event edits the entire series; deleting it deletes the entire series. Per-occurrence exceptions and edit-this-only are not implemented.
- Week/day views, event reminders, timezone/locale settings, and read-only Google Calendar import remain outstanding.
- The user must run the cloud build and test the deployed UI before this phase is considered verified. Do not describe the implementation as production-verified until then.


## Central Reminders implementation — 21 December 2026

- The Reminders route now renders a functional standalone reminder workspace.
- Firestore data is scoped to each user's reminders subcollection. Fields include title, notes, due date/time, recurrence frequency/interval/end date, active/completed status, snooze time, and timestamps.
- Supported recurrence: none, daily, weekly, monthly, yearly; configurable interval and optional end date.
- Completing a recurring reminder advances its due date to the next occurrence. Once the configured end date is reached, it becomes completed.
- Users can create, edit, complete, reopen, snooze for one hour, search, filter upcoming/overdue/completed/all, and delete reminders.
- Snooze is a temporary override and does not alter the underlying recurrence schedule.
- This first phase is an in-app reminder centre only. It does not send browser notifications, Android notifications, email, or background alerts. Reminders are visible when the user opens the app.
- Task due dates and calendar event times are not yet automatically surfaced as linked reminders. Integration is a subsequent step and must not duplicate task or calendar records.
- No Cloud Functions, scheduled jobs, new Firebase services, external APIs, or additional paid infrastructure were introduced.
- Validation/deployment status: awaiting user Cloud Shell build and live UI verification.


## Notes implementation update — 24 December 2026

- Notes is being implemented on the isolated branch `feature/notes-foundation`; this work has not been merged into `main` or deployed.
- The Notes module uses the existing Firebase project `araha-central`, existing Firebase Authentication, Firestore, and Storage. It does not connect to ArchiWiki or its Firebase project.
- Firestore data is scoped under `users/{uid}/notes`, `users/{uid}/noteFolders`, and `users/{uid}/notesVault/config`. Attachments use a note subcollection and Storage path `users/{uid}/notes/{noteId}/{attachmentId}.enc`.
- Tiptap 3.35.3 is the approved rich-text editor. Documents are stored as encrypted Tiptap JSON, not HTML.
- The initial editor includes headings, bold, italic, underline, strike, highlight, lists, checklists, links, blockquotes, code blocks, tables, horizontal rules, and text alignment. A read-only viewer uses the same document schema.
- Notes, folder names, tags, attachment filenames/MIME metadata, and attachment bytes are encrypted client-side. Firestore stores only encrypted private fields plus operational metadata (folder association, pin/archive flags, timestamps, random IDs, and attachment paths).
- Encryption design: random 256-bit vault key; PBKDF2-HMAC-SHA-256 passphrase wrapping (600,000 iterations); independent 256-bit recovery key wrapping; AES-256-GCM for note fields and attachment data; per-field context is authenticated as AES-GCM additional data. The vault key is held as a non-extractable CryptoKey while unlocked. The recovery key is shown once before the vault envelope is persisted; the user must confirm it has been saved.
- The Notes passphrase and recovery key are never stored in Firestore. If both are lost, encrypted Notes data is unrecoverable. Vault creation checks for existing Notes/folder records when no envelope exists, and vault-envelope creation is transactionally create-only; never overwrite an existing envelope or create a replacement vault over existing records.
- Attachments are encrypted before upload and currently limited to 14 MiB at the application layer to remain below the 20 MiB Storage rule limit after Base64 envelope overhead. Storage uploads use `application/octet-stream`. Storage rules on this branch explicitly permit owner-only deletes as well as size-limited create/update; these rules must be deployed before testing attachment removal.
- Search runs locally over decrypted note titles, tags, and document text. No plaintext search index is uploaded.
- No Cloud Functions, external APIs, separate backend, or new Firebase services have been introduced.
- Autosave is debounced and also flushes when focus leaves the document area, before switching notes, before locking the vault, and before switching to read mode. Remaining work before this feature is considered complete: verify dependency installation and typecheck/lint/tests/build; verify actual Firebase Storage and Firestore access; complete nested-folder management and deletion safeguards; test attachment preview/download on desktop and Android; add migration-safe backup/restore; review autosave race and route-change behaviour; test recovery flow and crypto edge cases; and perform a security review before storing sensitive production notes.
- Do not merge, deploy, or use real sensitive notes until the above verification and security review are complete.
