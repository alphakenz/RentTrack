# RentTrack

Rental payment reminder and to-do app for UK landlords. Offline-first, single-user mobile app built with Expo + React Native.

## Features

- **Rent Reminders** — Log tenants with their rent cycle (weekly, 4-weekly, monthly, or custom N days). The app auto-calculates the next due date and sends push notifications ahead of it.
- **Color-coded urgency** — Tenant list uses red (overdue), amber (due within 7 days), and green indicators, sorted with overdue tenants at the top.
- **Mark as Paid** — One-tap advances the due date by one cycle and reschedules notifications.
- **To-Do List** — Flat task list with due dates, category tags (Tax, Repairs, Admin, Other), checkbox completion, and optional reminders.
- **Fully offline** — All data stored locally via AsyncStorage. No login, no backend, no network dependency.

## Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | Expo (managed workflow) |
| Routing | Expo Router (file-based) |
| Language | TypeScript |
| Storage | `@react-native-async-storage/async-storage` |
| Notifications | `expo-notifications` (local, no server) |
| State | React Context + `useReducer` |
| Icons | `@expo/vector-icons` |
| Styling | `StyleSheet.create` (core RN) |

## Getting Started

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go on your phone, or press `a` for Android / `i` for iOS simulator.

## Project Structure

```
app/
├── _layout.tsx           # Root layout (providers, notification init)
├── (tabs)/
│   ├── _layout.tsx       # Bottom tab navigator
│   ├── index.tsx         # Tenant list
│   └── todos.tsx         # To-do list
├── tenant/
│   ├── new.tsx           # Add tenant form
│   └── [id].tsx          # Edit tenant / Mark as Paid
└── todo/
    └── new.tsx           # Add task form
src/
├── types.ts              # TypeScript types
├── constants.ts          # Colors, defaults
├── storage.ts            # AsyncStorage CRUD
├── dateUtils.ts          # Due-date calculation, roll-forward
├── notifications.ts      # Notification scheduling
├── context.tsx           # App state (useReducer)
└── uuid.ts               # ID generation
```

## Documents

- [PRD.md](PRD.md) — Product requirements
- [ARCHITECTURE.md](ARCHITECTURE.md) — Technical architecture
- [DESIGN.md](DESIGN.md) — Screen specs and visual language
- [RULES.md](RULES.md) — Business logic (due dates, rollovers, reminders)
- [SCHEMA.md](SCHEMA.md) — Data model

## License

MIT
