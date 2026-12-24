# Araha Central

A private personal workspace for tasks, time, knowledge, reminders, subscriptions, warranties, and important records.

**Canonical product and engineering specification:** [instructions.md](./instructions.md)  
**Approved UI contract:** [docs/ui-system.md](./docs/ui-system.md)

## Current status

The frontend migration to Mantine is in progress on the isolated `mantine-rebuild` branch. Mantine is the sole UI component library, with Tabler Icons and self-hosted Inter Variable typography. The previous Radix rebuild remains unmerged. The production `main` branch and deployed Firebase application remain unchanged. This branch is not approved for production deployment.

## Frontend

- React, Vite, TypeScript (strict mode)
- **Mantine as the sole UI component and design system**
- Tabler Icons for interface iconography
- Inter Variable, self-hosted with Fontsource
- React Router
- TanStack Query and Zustand
- Firebase client SDK: Authentication, Firestore, Storage
- Vitest and React Testing Library
- GitHub Actions for manual cloud validation

### Styling contract

- Only the official `@mantine/core/styles.css` stylesheet is imported for component styling.
- Mantine's documented theme API configures typography, olive brand tokens, and the three approved themes.
- No application-authored CSS/SCSS/Less, CSS modules, raw inline styles, or styling `className` props.
- No Tailwind, shadcn/ui, Radix Themes, Ant Design, Material UI, or competing UI systems.
- A dedicated UI contract check and ESLint rules enforce these restrictions.

## Existing backend and data

The migration preserves Firebase initialization, Authentication, Firestore services, collection paths, security rules, and existing data contracts. It does not require a Firebase project migration or Firestore schema reset.

## Cloud-only development

The project is maintained through GitHub's browser interface and supported GitHub integrations. GitHub Actions is manual-only to avoid unsolicited runs and email notifications. No local Git client, VS Code, Node.js, Android Studio, or Android SDK is required.

## Firebase and release policy

The existing Firebase project and Hosting deployment are preserved. Do not change Firebase billing, security rules, production configuration, or user data as part of a frontend-only migration. Do not merge to `main`, deploy Hosting, or connect the custom domain without explicit user approval.

Firebase web configuration is not a privileged secret, but it is not an access-control mechanism. Never place service-account JSON, Admin SDK credentials, SMTP passwords, signing keys, or OAuth client secrets in frontend configuration.

## Checks

The manual validation workflow installs dependencies, runs the Mantine UI contract check, TypeScript checks, ESLint, Vitest, and a production Vite build.

## Security

- Keep all Firestore and Storage access scoped to the authenticated user's UID.
- Do not loosen security rules without a separately reviewed requirement.
- Private notes and journal content must be encrypted client-side before persistence.
- Never commit real personal data, environment secrets, service-account files, signing keys, or encryption recovery material.
