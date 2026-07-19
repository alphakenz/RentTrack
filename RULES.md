# RULES.md — RentTrack Business Logic

This document defines the exact logic the app must implement for due dates, rollovers, reminders, and validation. Anything ambiguous in PRD.md or DESIGN.md should default to what's specified here.

## 1. Rent Cycle Definitions

| Cycle | Interval |
|---|---|
| Weekly | 7 days |
| 4-Weekly | 28 days |
| Monthly | +1 calendar month from the reference date (not a fixed 30 days — see 1.1) |
| Custom | User-specified integer N, interval = N days |

### 1.1 Monthly Cycle Handling
"Monthly" advances by **calendar month**, not a fixed day count, so a start date of 31 Jan rolls to 28/29 Feb, then 31 Mar, etc. — using standard calendar-month arithmetic (i.e. equivalent to JS `Date` month increment with day clamping to the last valid day of the resulting month). This avoids due dates silently drifting earlier every cycle, which a fixed "30 days" rule would cause.

## 2. Next Due Date Calculation

```
nextDueDate = startDate
while (nextDueDate <= today):
    nextDueDate = nextDueDate + cycleInterval
```

- On tenant creation, this loop runs once immediately to establish the first `nextDueDate`, so a start date in the past correctly produces the next *future* due date rather than a historical one.
- This same rollover logic runs every time the app is opened (or at minimum, once daily via a background check) to keep `nextDueDate` current even if the user hasn't manually interacted with a tenant in a while.

## 3. Mark as Paid

- Pressing "Mark as Paid" on a tenant does **not** simply clear a flag — it explicitly advances `nextDueDate` by one full cycle interval from its current value (not from today), so the schedule stays anchored to the original start date rather than drifting based on when the user happened to tap the button.
- Immediately after advancing, existing scheduled notifications for that tenant are cancelled and new ones are scheduled against the new `nextDueDate` (see Section 5).

## 4. Overdue Definition

- A tenant is **overdue** if `nextDueDate < today` and it has not been advanced via "Mark as Paid."
- Overdue tenants get the **red** status indicator (per DESIGN.md) and are always sorted to the top of the list, above amber and green tenants, regardless of how the rest of the list is sorted by due date.

## 5. Reminder Scheduling Rules

- Each tenant has a `reminderOffsets` array — a list of integer day-counts before `nextDueDate` at which a notification should fire. Default at creation: `[7, 2]`.
- A notification is scheduled for each offset in the array: `notificationDate = nextDueDate - offsetDays`.
- If an offset would produce a `notificationDate` in the past at the time of scheduling (e.g. tenant added only 3 days before a due date, but a 7-day offset is configured), that specific notification is simply **not scheduled** for the current cycle — it is not fired immediately and not silently rescheduled to "now." It will resume applying normally on the next cycle.
- Every time `nextDueDate` changes (via edit or Mark as Paid), **all previously scheduled notifications for that tenant must be cancelled first**, using the stored notification IDs (see SCHEMA.md), before scheduling the new set. This prevents duplicate or stale notifications.
- To-do reminders follow the same cancel-then-reschedule rule whenever a to-do's due date is edited.

## 6. Validation Rules

| Field | Rule |
|---|---|
| Tenant Name | Required, non-empty after trim |
| Rent Start Date | Required, must be a valid date |
| Rent Cycle | Required, one of the four defined types |
| Custom cycle N | Required if Cycle = Custom; must be a positive integer ≥ 1 |
| Rent Amount | Optional; if provided, must be a non-negative number |
| Reminder Offsets | Must contain at least one offset; duplicates are not allowed; each offset must be a non-negative integer |
| To-Do Title | Required, non-empty after trim |
| To-Do Due Date | Optional; if provided, must be a valid date (may be in the past — the app does not block this, it simply won't schedule a notification for a past date, consistent with Section 5's "don't fire immediately" rule) |

## 7. Deletion Rules

- Deleting a tenant or to-do **must** cancel all of its associated scheduled notifications before removing the record from storage — orphaned OS-level notifications referencing a deleted record are treated as a bug, not an acceptable edge case.
- Deletion always requires an explicit user confirmation step (per DESIGN.md Section 5) — no silent/undoable deletes in v1.

## 8. Sorting Rules (Tenant List)

Final sort order for the Home screen:
1. Overdue tenants first (red), sorted by how overdue they are (most overdue at the very top).
2. Then upcoming tenants (amber, then green), sorted by soonest `nextDueDate` first.

## 9. Sorting Rules (To-Do List)

1. Tasks with a due date, sorted soonest-first.
2. Tasks without a due date, grouped after, in creation order (oldest first).
3. Completed tasks (regardless of due date) sink to the bottom of the list, in both groups, rather than being removed — they remain visible but visually de-emphasized (strikethrough, muted color per DESIGN.md).
