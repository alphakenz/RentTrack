# DESIGN.md — RentTrack

## 1. Design Principles

- **Fast to log, fast to scan.** The whole point of this app is to remove a mental burden — every screen should get the user in and out in seconds.
- **No decoration for its own sake.** No custom UI kit, no unnecessary animation. Native RN components, styled simply.
- **Status at a glance.** Color and ordering do the work; the user shouldn't have to tap into a record just to know if something's urgent.

## 2. Navigation Shape

Bottom tab bar, two tabs:

| Tab | Icon (from `@expo/vector-icons`) | Screen |
|---|---|---|
| Rent Reminders | `home` or `cash-outline` | Tenant list |
| To-Do | `checkbox-outline` | To-do list |

Each tab has a floating "+" action (top-right or bottom-right) that pushes the relevant "new" form screen.

## 3. Screen Specs

### 3.1 Tenant List (Home)
- Header: "Rent Reminders" + "+" button (→ `tenant/new`).
- List of tenant cards, **sorted by soonest next due date first**.
- Each card shows:
  - Tenant name (bold, primary text)
  - Property label (secondary text, smaller, greyed)
  - Next due date, formatted plainly (e.g. "Due Fri 24 Jul")
  - A colored status dot/left-border indicating urgency:
    - **Green** — due date more than 7 days away
    - **Amber** — due date within 7 days
    - **Red** — overdue (past due date, not yet marked paid)
  - Optional rent amount, right-aligned, if set
- Tapping a card → `tenant/[id]` edit screen.
- Empty state: simple centered message + "+" prompt — "No tenants yet. Add your first tenant to start getting reminders."

### 3.2 Add/Edit Tenant (`tenant/new`, `tenant/[id]`)
- Simple vertical form, one field per row:
  1. Tenant Name (text input, required)
  2. Property/House Label (text input, optional)
  3. Rent Start Date (native date picker)
  4. Rent Cycle (segmented control or dropdown: Monthly / Weekly / 4-Weekly / Custom)
     - If Custom selected: reveal a numeric input for "every N days"
  5. Rent Amount (£) (numeric input, optional)
  6. Reminder Offsets (multi-select chips, default selected: 7 days, 2 days — also offer 1 day and "on due date" as optional toggles)
  7. Notes (multiline text, optional)
- Primary button: "Save Tenant" (bottom, full-width, prominent color)
- On the edit view only: secondary button **"Mark as Paid"** — visually distinct (e.g. outlined, positioned above Save) since this is the most frequent action on an existing tenant.
- Destructive action: "Delete Tenant" — text-only, red, bottom of screen, requires a confirmation dialog before executing.

### 3.3 To-Do List
- Header: "To-Do" + "+" button (→ `todo/new`).
- Flat list, unsorted by default or sorted by due date if set (undated tasks sink to bottom or group under a light "No date" header — keep it simple, no reordering UI).
- Each row: checkbox (left) — tapping toggles done/not-done with a strikethrough style on the title — title text, optional category tag (small pill, muted color), optional due date (small, right-aligned).
- Swipe-left-to-delete gesture on each row (standard RN swipeable pattern), no extra dependency needed beyond what Expo/RN provides natively via `Swipeable` if included, or a simple long-press-to-delete-with-confirm as a lighter-weight fallback.
- Empty state: "Nothing on your list. Add a task to get started."

### 3.4 Add To-Do (`todo/new`)
- Fields:
  1. Title (text input, required)
  2. Due Date (native date picker, optional — toggle to enable/disable)
  3. Category (optional short text or a small preset chip set: Tax, Repairs, Admin, Other)
- Primary button: "Save Task"

## 4. Visual Language

- **Typography:** system default font (no custom font load — keeps assets and bundle minimal). One weight for headers (bold), one for body (regular).
- **Color palette:** kept small and functional —
  - Neutral background (white/near-white, or a dark neutral if dark mode is added later — out of scope for v1 per PRD.md)
  - Primary action color: a single accent (e.g. a deep teal or navy) used consistently for buttons and active states
  - Status colors: green / amber / red as defined in 3.1, used only for the urgency indicator, not decoratively elsewhere
- **Spacing:** generous but not excessive — comfortable tap targets (44pt minimum height on all interactive rows/buttons), consistent 16px screen padding.
- **No imagery/illustration assets.** Icons only, sourced from the already-bundled `@expo/vector-icons` to avoid adding image weight.

## 5. Interaction Notes

- All forms validate inline (e.g. required Tenant Name) before allowing Save — no silent failures.
- "Mark as Paid" should show a brief confirmation (toast or inline message) — "Next due date: [date]" — so the user sees the roll-forward take effect immediately.
- Deleting a tenant or to-do always requires a confirm step (native `Alert.alert` is sufficient — no custom modal library needed).
- Notification permission prompt appears once, on first app launch, with a short explanation line before the OS system dialog ("RentTrack needs notification permission to remind you about rent due dates").

## 6. Out of Scope for v1 Design

- Dark mode theming.
- Custom fonts/branding beyond a simple app icon and splash screen.
- Animated transitions beyond Expo Router's default screen transitions.
- Any dashboard/summary/chart view of income — this is a reminder tool, not an accounting tool (see PRD.md non-goals).
