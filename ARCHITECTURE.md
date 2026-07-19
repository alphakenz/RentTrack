# ARCHITECTURE.md — RentTrack

## 1. Stack Summary

| Layer | Choice | Reasoning |
|---|---|---|
| Framework | Expo (managed workflow) | Fastest path to a runnable app; supports Expo Go for zero-install-size testing |
| Routing | Expo Router (file-based) | No extra navigation library needed |
| Language | TypeScript | Type safety for the data model with minimal overhead |
| Storage | `@react-native-async-storage/async-storage` | Lightest persistence option sufficient for a handful of records; avoids SQLite native module weight |
| Notifications | `expo-notifications` | Local scheduled notifications, fully offline, no push server |
| State | React Context + `useReducer` | No Redux/Zustand — scope doesn't justify the dependency |
| Dates | Hand-rolled date utilities (native `Date`) or a minimal subset of `date-fns` (import only the functions used) | Avoids `moment.js` and full date libraries, which are common bundle-size offenders |
| Styling | `StyleSheet.create` (core RN) | No UI kit (NativeBase, Tamagui, Paper) — avoids the largest common source of bloat in small apps |
| Icons | `@expo/vector-icons` | Ships with Expo already, no additional weight |

**Explicitly excluded:** Redux/MobX, React Navigation as a separate install (Expo Router wraps it, don't add a second copy), animation libraries (Reanimated only if truly needed for a transition — not required for v1), chart/graph libraries, any full component-library UI kit.

## 2. Route Structure (Expo Router)

```
app/
├── _layout.tsx                  # Root layout: notification permission request, storage init, global providers
├── (tabs)/
│   ├── _layout.tsx               # Bottom tab navigator: "Rent Reminders" | "To-Do"
│   ├── index.tsx                 # Tenant list (Home) — sorted by soonest due date
│   └── todos.tsx                 # To-Do list screen
├── tenant/
│   ├── new.tsx                    # Add Tenant form
│   └── [id].tsx                   # Edit Tenant / Mark as Paid
└── todo/
    └── new.tsx                    # Add To-Do form (edit can reuse the same screen with an id param if needed later)
```

Deliberately flat — two tabs, four screens total plus the root layout. No nested stacks beyond what's needed to push a form screen over a list.

## 3. Data Flow

```
AsyncStorage (JSON blobs)
        │
        ▼
StorageService (read/write/serialize)
        │
        ▼
AppContext (React Context + useReducer)
   ├── tenants: Tenant[]
   └── todos: Todo[]
        │
        ▼
Screens (read via useContext, dispatch actions to mutate)
        │
        ▼
NotificationService (triggered on every mutation that affects a due date)
```

- **StorageService**: a thin wrapper module exposing `getTenants()`, `saveTenants()`, `getTodos()`, `saveTodos()`. Reads/writes the full array as one JSON blob per entity type (two AsyncStorage keys total — see SCHEMA.md). This is simple and entirely sufficient at this scale (single digits to low tens of records).
- **AppContext**: loads both arrays from storage once on app start, holds them in memory, and persists back to StorageService on every mutation. Avoids re-reading storage on every render.
- **NotificationService**: a module with `scheduleTenantReminders(tenant)`, `cancelTenantReminders(tenantId)`, `scheduleTodoReminder(todo)`, `cancelTodoReminder(todoId)`. Called from the Context reducer's side effects (or directly from screen handlers after a save) whenever a tenant/todo is created, edited, marked paid, or deleted.

## 4. Notification Pipeline

1. On tenant create/edit/mark-paid: compute `nextDueDate` (see RULES.md) → cancel any previously scheduled notifications for that tenant (by stored notification IDs) → schedule new ones for each configured offset → store the returned notification IDs on the tenant record so they can be cancelled later.
2. On tenant delete: cancel all stored notification IDs for that tenant.
3. Same pattern for to-do due-date reminders, one notification per task.
4. App requests notification permissions once, in the root layout, on first launch.

Storing the OS-assigned notification IDs on each record (see SCHEMA.md) is what makes cancellation/rescheduling reliable — without it, stale notifications can pile up after edits.

## 5. State Management Rationale

React Context + `useReducer` is sufficient here because:
- Data volume is small (a handful of tenants, a handful of tasks).
- There is no cross-screen real-time sync requirement (single user, single device, no backend).
- Adding Redux/Zustand would add a dependency and boilerplate with no corresponding benefit at this scale, working against the size and simplicity goals in PRD.md.

## 6. Build & Distribution Strategy (Size Management)

- **During development/testing:** run via Expo Go or a development build. This has no installed-size implication for the user testing on their own phone — it sidesteps the size question entirely until a production build is needed.
- **For a production standalone build:** use EAS Build with per-architecture app slicing (avoid a universal fat binary). This meaningfully reduces installed size versus a single universal APK/IPA.
- **Reality check to hold onto:** the React Native/Expo runtime itself sets a floor of roughly 20–40MB+ for any installed standalone binary, regardless of how minimal the JS/dependency footprint is. Code-level choices (avoiding heavy libraries, minimal assets) control the *margin* on top of that floor, not the floor itself. This should be treated as an accepted platform constraint, not a build target to chase below 5MB.

## 7. Error Handling & Edge Cases

- Notification permission denied: app should still function (list, add, edit tenants/todos) but display a persistent banner noting reminders won't fire until permission is granted, with a button to open system settings.
- AsyncStorage read failure on boot: fall back to an empty state rather than crashing; surface a non-blocking error message.
- Due date calculation must never throw on malformed/missing dates — validate at the form layer (RULES.md) before it ever reaches storage.
