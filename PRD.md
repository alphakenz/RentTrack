# PRD.md — RentTrack

**Product:** RentTrack — Rental Payment Reminder & To-Do App
**Platform:** React Native (Expo + Expo Router)
**Type:** Single-user, offline, personal-use mobile app
**Version:** 1.0

---

## 1. Problem Statement

The user is a landlord in the UK managing multiple tenants across several houses. With enough tenants, it becomes easy to lose track of exactly when each tenant's rent is due, resulting in missed or late follow-ups on collection. There is currently no lightweight tool to track this without pulling in a full property-management platform.

## 2. Solution

A minimal, offline-first mobile app with two independent features:

1. **Rent Due Reminders** — log each tenant once (name, start date, rent cycle), and the app automatically calculates the next due date and pushes local notifications ahead of it (default: 7 days and 2 days before).
2. **To-Do List** — a flat personal task list for landlord admin work (repairs, tax filing, inspections), decoupled from tenant tracking.

## 3. Goals

- Never miss a rent collection date.
- Zero setup friction: add a tenant in under 30 seconds.
- Fully offline — no login, no backend, no network dependency at runtime.
- Keep the JS bundle and dependency footprint minimal; use Expo Go during development to sidestep binary size entirely, per ARCHITECTURE.md.

## 4. Non-Goals (v1)

- No multi-user, login, or cloud sync.
- No payment processing or bank integration.
- No multi-property-per-tenant or multi-tenant-per-property modeling.
- No accounting/reporting exports.
- No tenant-facing surface of any kind.

## 5. Target User

A single landlord (the app owner), using their own phone, managing an ongoing but modest number of tenants (expected: single digits to low tens).

## 6. Features

### 6.1 Tenant Rent Tracker
- Add/edit/delete tenant records: name, property label, rent start date, rent cycle (Monthly / Weekly / 4-Weekly / Custom N days), rent amount (optional), per-tenant reminder offsets, notes.
- Auto-calculated, auto-rolling "next due date" per tenant.
- "Mark as Paid" advances the cycle and reschedules notifications.
- Home list sorted by soonest due date, color-flagged by urgency (see DESIGN.md).

### 6.2 To-Do List
- Add/edit/delete tasks: title, optional due date, optional category tag, done/not-done checkbox.
- Optional single reminder notification per task if a due date is set.
- Swipe to delete, tap to toggle done.

### 6.3 Notifications
- Local, on-device scheduled notifications via `expo-notifications` — no server, works fully offline.
- Rescheduled automatically whenever a tenant or to-do record is created, edited, marked paid, or deleted.

## 7. Information Architecture

Two bottom tabs: **Rent Reminders** and **To-Do**. See ARCHITECTURE.md for the full route tree.

## 8. Data & Storage

Local-only persistence via AsyncStorage (JSON). No backend, no auth. See SCHEMA.md for the full data model.

## 9. Decisions on Open Questions (resolved for v1)

These were left open in the original discussion; the following defaults are now locked in for v1 and reflected in RULES.md and SCHEMA.md:

- **Reminder offsets are per-tenant**, not global, but default to `[7, 2]` days when a tenant is first created.
- **Rent Amount is optional** — display/reference only, not required to save a tenant.
- **Custom cycles are "every N days"** from the start date, not calendar-day-of-month logic (e.g. not "always the 1st"). Simpler and consistent with the roll-forward logic in RULES.md.

## 10. MVP Build Order

1. Expo Router scaffold + tab layout.
2. Tenant list + add/edit form + AsyncStorage persistence.
3. Due-date calculation + roll-forward logic (RULES.md).
4. Local notification scheduling for tenants.
5. "Mark as Paid" flow.
6. To-Do tab: add/list/complete/delete + optional due-date reminder.
7. Visual polish: color-coded urgency, empty states.

## 11. Future Enhancements (explicitly out of scope now)

- Payment history log per tenant.
- CSV/JSON export/backup.
- Multiple properties per tenant / multiple tenants per property.
- Home-screen widget.
- Dark mode.

## 12. Related Documents

- `ARCHITECTURE.md` — technical structure, routing, state, notification pipeline.
- `DESIGN.md` — screens, visual language, UX flows.
- `RULES.md` — due-date, rollover, and notification business logic.
- `SCHEMA.md` — data model and storage schema.
