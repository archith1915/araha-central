# Araha Central

A private personal workspace for tasks, time, knowledge, reminders, subscriptions, warranties, and important records.

**Canonical product and engineering specification:** [instructions.md](./instructions.md)

## Current status

A clean frontend rebuild is underway on the `radix-rebuild` branch using Radix Themes. The previous Ant Design draft was closed without merging. The production `main` branch and deployed Firebase application remain unchanged. This branch is not approved for production deployment.

## Frontend

- React, Vite, TypeScript (strict mode)
- **Radix Themes as the sole UI component and design system**
- Radix Icons for interface icons
- React Router
- TanStack Query and Zustand
- Firebase client SDK: Authentication, Firestore, Storage
- Vitest and React Testing Library
- GitHub Actions for cloud validation

### Styling contract

- Only the official `@radix-ui/themes/styles.css` stylesheet is imported.
- No application-authored CSS/SCSS/Less, CSS modules, inline styles, or styling `className` props.
- No Tailwind, shadcn/ui, Ant Design, Mantine, Material UI, or competing UI systems.
- A dedicated CI contract check enforces the stylesheet, inline-style, className, and dependency restrictions.

## Existing backend and data

The rebuild starts from the original `main` baseline. Firebase initialization, Authentication, Firestore services, collection paths, security rules, and existing data contracts are retained. The frontend rebuild does not require a Firebase project migration or Firestore schema reset.

## Cloud-only development

The project is maintained through GitHub's browser interface and supported GitHub integrations. GitHub Actions installs dependencies and runs checks. No local Git client, VS Code, Node.js, Android Studio, or Android SDK is required.

## Firebase and release policy

The existing Firebase project and Hosting deployment are preserved. Do not change Firebase billing, security rules, production configuration, or user data as part of a frontend-only rebuild. Do not merge to `main`, deploy Hosting, or connect the custom domain without explicit user approval.

Firebase web configuration is not a privileged secret, but it is not an access-control mechanism. Never place service-account JSON, Admin SDK credentials, SMTP passwords, signing keys, or OAuth client secrets in frontend configuration.

## Checks

GitHub Actions runs dependency installation, TypeScript checks, ESLint, Vitest, and a production Vite build for pull requests targeting `main`.

## Security

- Keep all Firestore and Storage access scoped to the authenticated user's UID.
- Do not loosen security rules without a separately reviewed requirement.
- Private notes and journal content must be encrypted client-side before persistence.
- Never commit real personal data, environment secrets, service-account files, signing keys, or encryption recovery material.
