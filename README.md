# Araha Central

A private personal workspace for tasks, time, knowledge, reminders, subscriptions, warranties, and important records.

**Canonical product and engineering specification:** [instructions.md](./instructions.md)

## Current status

The repository contains the initial React/Vite/TypeScript application shell, responsive dashboard, route placeholders, Firebase client initialisation, and a basic test. It is not yet connected to a Firebase project. The dashboard currently displays deliberate empty states rather than fabricated personal data.

## Stack

- React, Vite, TypeScript (strict mode)
- Tailwind CSS v4
- React Router
- Firebase client SDK: Authentication, Firestore, Storage
- TanStack Query and Zustand
- Lucide React icons
- Vitest and React Testing Library
- GitHub Actions for cloud validation

## Cloud-only development

The project is maintained through GitHub's browser interface and supported GitHub integrations. GitHub Actions installs dependencies and runs checks. No local Git client, VS Code, Node.js, Android Studio, or Android SDK is required.

## Firebase setup (pending)

1. Create a Firebase project.
2. Register a Web App in Firebase Project settings.
3. Copy the Web App configuration values into GitHub Actions repository secrets (or variables if deliberately public).
4. Enable Authentication and create/authorise the single intended account.
5. Create Firestore and Storage in the chosen region.
6. Keep the committed deny-by-default rules until user-scoped rules have been implemented and tested.
7. Configure Firebase Hosting. Initial browser testing will use the Firebase-provided `web.app` domain.

The custom Araha domain will be connected only after the application is ready and the user approves the cutover. Existing email hosting and MX records must remain untouched.

Firebase web configuration is not a privileged secret, but it is not an access-control mechanism. Never place service-account JSON, Admin SDK credentials, SMTP passwords, signing keys, or OAuth client secrets in frontend configuration.

## Checks

The GitHub Actions workflow runs dependency installation, TypeScript checks, ESLint, Vitest, and a production Vite build on pushes and pull requests to `main`.

## Security

- Firestore and Storage rules currently deny all client access by default.
- Do not loosen rules until authenticated, UID-scoped access rules and tests are ready.
- Private notes and journal content must be encrypted client-side before persistence.
- Never commit real personal data, environment secrets, service-account files, signing keys, or encryption recovery material.
