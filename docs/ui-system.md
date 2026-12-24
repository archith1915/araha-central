# Araha Central UI System

**Status:** Approved on 24 December 2026  
**Implementation branch:** `mantine-rebuild`

## Sole component library

Mantine is the sole UI component library.

- Use the official documented components from `@mantine/core`.
- Use Mantine's official `AppShell`, `NavLink`, layout, form, overlay, feedback, and data-display components.
- Use documented component props and Mantine's documented theme configuration.
- Use Tabler Icons for iconography only. Icons do not replace Mantine controls.
- Use the official `@mantine/core/styles.css` stylesheet.
- Use the self-hosted Inter Variable font from `@fontsource-variable/inter`.

## Styling restrictions

- No application-authored CSS, SCSS, Sass, Less, CSS modules, CSS-in-JS, or PostCSS styling plugins.
- No raw JSX `style` props and no application-authored `className` styling.
- No Mantine `styles`, `classNames`, `unstyled`, or Styles API overrides.
- No Tailwind, NativeWind, shadcn/ui, Radix Themes, Ant Design, Material UI, Bootstrap, or competing component systems.
- Do not create a custom component library or hand-built replacements for documented Mantine components.
- Use Mantine's documented theme API for brand tokens and global theme configuration. The theme API is not permission to add a separate CSS layer.
- Every interactive control must be a Mantine component; use Tabler only for decorative or control iconography.

## Approved visual direction

- Typography: Inter Variable throughout.
- Brand accent: muted olive, configured as a Mantine theme color.
- Themes: White, Black, Sepia only.
- White: clean, neutral light appearance.
- Black: deep, low-glare dark appearance.
- Sepia: warm parchment neutrals.
- Desktop navigation: organised grouped sidebar, compact by default, expands on hover, with a pin control.
- Mobile navigation: deliberate mobile navigation, not a compressed desktop sidebar.
- Visual character: clean, calm, neat, professional, restrained, and consistent with Mantine's documented component appearance.
- Avoid excessive cards, gradients, ornamental effects, dense dashboard clutter, and ad-hoc component styling.

## Engineering constraints

- Keep React, Vite, TypeScript, React Router, TanStack Query, Zustand, and Firebase.
- Do not change Firebase Authentication, Firestore rules, collection paths, existing data contracts, or user data as part of the UI migration.
- Keep business logic and data access outside presentation components.
- Preserve all existing working features during migration.
- No deployment, merge, or automatic CI run without explicit user approval.
- Validate typecheck, lint, UI contract, tests, and production build before asking the user to review a preview.
