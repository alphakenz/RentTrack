# SCHEMA.md — RentTrack Data Model

## 1. Storage Mechanism

All data is persisted locally via `@react-native-async-storage/async-storage`, as two JSON-serialized arrays under two fixed keys. No backend, no sync, no per-record storage keys — this keeps reads/writes simple at the scale this app operates at (single digits to low tens of records).

| AsyncStorage Key | Contents |
|---|---|
| `renttrack:tenants` | JSON-stringified `Tenant[]` |
| `renttrack:todos` | JSON-stringified `Todo[]` |

## 2. TypeScript Types

```ts
type RentCycle = "weekly" | "4weekly" | "monthly" | "custom";

interface Tenant {
  id: string;                     // UUID, generated on creation
  name: string;                   // required
  propertyLabel?: string;         // optional, e.g. "12 Elm Street"
  startDate: string;              // ISO 8601 date string, e.g. "2026-01-15"
  cycle: RentCycle;
  customCycleDays?: number;       // required if cycle === "custom"
  rentAmount?: number;            // optional, in GBP
  reminderOffsets: number[];      // days before due date, e.g. [7, 2]; default [7, 2]
  notes?: string;                 // optional
  nextDueDate: string;            // ISO 8601 date string, computed per RULES.md Section 2
  scheduledNotificationIds: string[]; // OS notification identifiers currently scheduled for this tenant
  createdAt: string;              // ISO 8601 datetime, set on creation
  updatedAt: string;              // ISO 8601 datetime, updated on every edit
}

interface Todo {
  id: string;                     // UUID, generated on creation
  title: string;                  // required
  dueDate?: string;                // ISO 8601 date string, optional
  category?: string;                // optional short tag, e.g. "Tax", "Repairs", "Admin"
  done: boolean;                   // default false
  scheduledNotificationId?: string; // OS notification identifier, if a reminder is scheduled
  createdAt: string;                // ISO 8601 datetime
  updatedAt: string;                 // ISO 8601 datetime
}
```

## 3. Field Notes

- **`id` generation:** use a lightweight UUID generator (e.g. `expo-crypto`'s `randomUUID()` if available on the target SDK, or a small dependency-free UUID v4 implementation) — avoid pulling in a heavy full-featured UUID library purely for this.
- **Dates as ISO strings, not `Date` objects:** AsyncStorage only stores strings (via JSON), so all dates are stored as ISO 8601 strings (`YYYY-MM-DD` for date-only fields) and parsed into `Date` objects only at the point of use (calculation, display, scheduling). This avoids serialization bugs.
- **`scheduledNotificationIds` on Tenant is an array** (plural) because a tenant can have multiple reminder offsets, each producing its own scheduled notification — all must be tracked so they can be individually cancelled and rescheduled per RULES.md Section 5.
- **`scheduledNotificationId` on Todo is singular** — a to-do has at most one due date and therefore at most one scheduled reminder.

## 4. Example Record

```json
{
  "id": "3f9c2a3e-1b2d-4e9a-9c1a-7d8e6f5b4a3c",
  "name": "Susan Okafor",
  "propertyLabel": "12 Elm Street",
  "startDate": "2026-01-15",
  "cycle": "monthly",
  "rentAmount": 650,
  "reminderOffsets": [7, 2],
  "notes": "Prefers bank transfer, pays a few days early usually.",
  "nextDueDate": "2026-08-15",
  "scheduledNotificationIds": ["a1b2c3", "d4e5f6"],
  "createdAt": "2026-01-15T09:00:00.000Z",
  "updatedAt": "2026-07-15T10:12:00.000Z"
}
```

## 5. Storage Read/Write Contract

The `StorageService` module (see ARCHITECTURE.md Section 3) exposes:

```ts
getTenants(): Promise<Tenant[]>
saveTenants(tenants: Tenant[]): Promise<void>

getTodos(): Promise<Todo[]>
saveTodos(todos: Todo[]): Promise<void>
```

- Always reads/writes the **entire array** per call — no partial/patch updates at the storage layer. Partial updates happen in memory (in `AppContext`'s reducer) before the full array is written back.
- On first launch, if a key doesn't exist yet, `getTenants()`/`getTodos()` return an empty array rather than throwing, per the error-handling rule in ARCHITECTURE.md Section 7.

## 6. Migration Note (Forward-Looking)

There is no versioning field in v1 since there's only one schema version and no backend to migrate against. If a future version changes the shape of `Tenant` or `Todo`, add a top-level `schemaVersion` number alongside the arrays (e.g. store `{ version: 2, data: Tenant[] }` instead of a bare array) so a migration step can detect and upgrade old records on load. Not needed until a breaking schema change is actually planned.
