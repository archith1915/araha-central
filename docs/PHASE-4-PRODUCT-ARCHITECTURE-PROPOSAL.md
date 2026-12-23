# Araha Central — Phase 4 Product Architecture Proposal

Status: **Architecture decisions approved — implementation proceeds incrementally**

Branch: `design-system-foundation`

This document defines the intended responsibility of the remaining workspace modules and proposes a non-destructive reminder model. It does not authorize schema changes, data migration, feature removal, or deployment.

## 1. Product principles

1. **One concept, one home.** Avoid separate modules that duplicate another module's responsibility.
2. **Objects own their context.** A task owns its status, priority, due date and task-specific links. An event owns its time, location and recurrence.
3. **Cross-cutting capabilities are shared.** Search, reminders, notifications, attachments, privacy and export should work across modules rather than be reimplemented in each one.
4. **No fake functionality.** A planned module must clearly indicate what is not yet available; controls must not imply that data is being saved when it is not.
5. **Preserve existing data.** Existing Firestore records and current working modules remain intact until an explicit migration plan is approved and tested.

## 2. Module responsibilities

| Module | Owns | Should not become |
|---|---|---|
| Overview | A consolidated view of attention, upcoming commitments and useful shortcuts | A second place to edit every record |
| Tasks | Actionable work, status, priority, due date, categories, tags, subtasks and links | A general note-taking or event system |
| Calendar | Time-bound commitments, dates, duration, location and event recurrence | A duplicate task list |
| Notes | Durable reference information, structured pages, links and search | A task manager |
| Journal | Dated personal entries and reflection, with stronger privacy expectations | A second Notes folder |
| Subscriptions | Recurring services/payments, billing cycle, amount, renewal/cancellation details | A generic expense ledger |
| Warranties & Records | Owned products/assets, purchase details, proof of purchase, warranty/coverage and expiry | A second subscription tracker |
| Custom Pages | User-configured workspaces that can embed approved web tools/content | An unrestricted browser or a substitute for native modules |
| Email | Mail workflows using the user's existing mail hosting, with explicit account/provider setup | A new mail-hosting service |
| Settings | Account, appearance, privacy, integrations, data export and security controls | A catch-all for day-to-day records |

### Notes versus Journal

- **Notes** are organised around information: a topic, reference, project or reusable knowledge.
- **Journal** is organised around an entry and its date: what happened, thoughts and reflection.
- Both can share the same editor, search and encryption infrastructure, but should retain separate user-facing workflows.
- Do not build two separate editor engines unless a concrete requirement demands it.

### Subscriptions versus Warranties & Records

- A **subscription** represents a recurring commercial relationship and its renewal/billing lifecycle.
- A **warranty/record** represents ownership of an item and evidence/details associated with it.
- Both may generate dated alerts, but their domain data and lifecycle remain distinct.
- Consider a future shared “Important records” view as an aggregation, not a new storage module.

### Custom Pages

- Treat each page as a configurable container with a title, layout and explicitly added blocks.
- Embedded external sites should be opt-in per page and subject to browser iframe restrictions and provider security policies.
- Do not promise that every website can be embedded; many sites intentionally block framing.
- Avoid arbitrary script execution in the first version.

### Email

- Keep the user's existing mail provider/hosting.
- Decide separately whether the first version is send-only, send-and-read, or simply a set of links/workflows. Do not imply full mailbox support until provider APIs and authentication are established.
- Never store mail passwords in ordinary Firestore documents.

## 3. Reminder and notification architecture — proposed

### Recommendation

Use a **shared reminder capability** rather than treating Reminders as a peer content module.

A reminder should be a scheduling rule attached to an owner:

- Task reminder → belongs to a task.
- Calendar alert → belongs to an event.
- Subscription renewal alert → belongs to a subscription.
- Warranty expiry alert → belongs to a warranty/record.
- Standalone reminder → remains available for a prompt that does not naturally belong to another record.

This keeps the useful standalone capability without forcing every reminder to become a task or event.

### Separate the rule from its delivery

- **Reminder rule:** when to alert, recurrence, lead time, snooze and enabled/disabled state.
- **Notification:** a generated alert instance or delivery attempt, with read/dismissed state where appropriate.
- **Notification centre:** a consolidated view across modules; it is not another place to create duplicate copies of tasks/events.

A reminder setting should not itself imply that push notifications are already delivered. Delivery channels (in-app, browser, Android) need separate capability checks and implementation.

### Navigation recommendation

- Remove the standalone **Reminders** item from primary navigation only after the replacement experience is implemented and existing reminder records are safely represented.
- Add a **Notifications** entry only when there is a real consolidated notification centre to show. Do not rename the current CRUD page to Notifications prematurely.
- Until then, keep the current Reminders route and data untouched. It can remain accessible during the transition.

### Data and migration constraints

- Do not delete or rewrite the current reminder collection.
- Before integration, inspect the existing reminder model and Firestore paths; design an additive owner reference and migration strategy.
- Existing reminders without an owner must remain valid as standalone reminders.
- Test read/write compatibility and rollback before any migration.
- No background scheduler, Cloud Functions, paid delivery service or new Firebase billing footprint is included in this phase.

## 4. Proposed build order after approval

1. **Architecture sign-off:** confirm reminder ownership, standalone reminders and navigation treatment.
2. **Module experience design:** create consistent, useful landing states and information architecture for Notes, Journal, Subscriptions, Warranties, Custom Pages, Email and Settings.
3. **Shared interaction patterns:** empty states, create/edit surfaces, search, filtering, confirmation, accessibility and responsive behavior.
4. **Data model design:** only after the user-facing responsibilities are agreed; preserve existing collections.
5. **Implementation by module:** one bounded module at a time, with build, lint, tests and user verification before the next.
6. **Reminder integration:** only after the owner models for Tasks, Calendar and relevant record modules are stable.

## 5. Explicitly out of scope for this phase

- No Firestore schema/rules changes.
- No reminder data migration or deletion.
- No notification scheduling or delivery infrastructure.
- No external email provider connection.
- No embedded third-party site execution.
- No new dependencies or paid services.
- No production deployment.

## 6. Decisions needed before implementation

Please confirm or amend these three points:

1. **Reminder ownership:** use shared reminder settings attached to Tasks, Calendar events and future records, while retaining standalone reminders for anything else.
2. **Navigation:** eventually replace the Reminders primary-nav item with a Notifications centre, but only after that centre exists and all existing reminders are preserved.
3. **Module distinction:** keep Notes and Journal separate; keep Subscriptions separate from Warranties & Records, with a possible combined overview later.


## 7. Approved decisions

Approved by the user on 2026-12-23:

1. **Reminder ownership — approved:** reminders are a shared capability attached to tasks, calendar events and future records; standalone reminders remain available for prompts without a natural owner.
2. **Navigation — approved:** after a real consolidated Notifications experience is implemented and existing reminder data is represented safely, replace the Reminders primary-navigation item with Notifications. Until then, preserve the existing Reminders route and data.
3. **Module separation — approved:** Notes and Journal remain separate; Subscriptions and Warranties & Records remain separate.

Implementation sequencing remains non-destructive. No reminder schema migration, existing-record deletion, Firestore rule change, background scheduler, notification delivery service or deployment is authorised by this architecture approval alone.
