# Araha Central

A private personal workspace for tasks, time, knowledge, reminders, subscriptions, warranties, and important records.

**Canonical product and engineering specification:** [instructions.md](./instructions.md)

## Current development status

The frontend is being rebuilt from scratch on the `ant-design-rebuild` development branch. This work is not merged into `main` and has not been deployed. The existing Firebase services, authentication, Firestore data contracts, and security rules are being preserved.

## Stack

- React 19, Vite 7, TypeScript
- Ant Design 6 and official Ant Design icons
- React Router
- Firebase client SDK: Authentication, Firestore, Storage
- TanStack Query and Zustand
- Day.js
- Vitest and React Testing Library
- GitHub Actions for cloud validation

## Frontend implementation rules

- Ant Design is the only UI component library.
- Use official Ant Design components and documented built-in variants.
- Do not add application CSS, inline styles, JSX `className` styling, Tailwind/NativeWind, or custom theme overrides.
- Do not create custom design-system primitives or mix another component library into the application.
- The only application stylesheet import permitted is Ant Design's official reset stylesheet.

These restrictions are also enforced through ESLint.

## Cloud-only development

The project is maintained through GitHub's browser interface, Cloud Shell, and GitHub Actions. The repository's CI workflow validates TypeScript, lint, tests, and the production build.

## Firebase and data protection

- Preserve the existing Firebase project, Authentication, Firestore collections, Storage configuration, and user data.
- Do not change Firestore schemas, security rules, Firebase billing configuration, or backend services as part of frontend work unless separately approved.
- Never commit service-account JSON, Admin SDK credentials, SMTP passwords, signing keys, OAuth client secrets, or personal data.
- Private Notes and Journal content must be encrypted client-side before persistence.

## Release policy

- Development happens on a feature branch and is reviewed through a draft pull request.
- The Firebase production deployment workflow is tied to `main`.
- Do not merge to `main` or deploy to Firebase without explicit user approval.
