import { RentCycle } from "./types";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseDate(iso: string): Date {
  if (typeof iso !== "string" || !ISO_DATE_RE.test(iso)) return new Date(NaN);
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  if (isNaN(date.getTime())) return new Date(NaN);
  return date;
}

export function formatDate(date: Date): string {
  if (isNaN(date.getTime())) return "";
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${days[date.getDay()]} ${date.getDate()} ${months[date.getMonth()]}`;
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addCalendarMonth(date: Date): Date {
  const d = new Date(date);
  const targetMonth = d.getMonth() + 1;
  d.setMonth(targetMonth);
  if (d.getMonth() !== targetMonth % 12) {
    d.setDate(0);
  }
  return d;
}

export function getCycleDays(cycle: RentCycle, customDays?: number): number {
  switch (cycle) {
    case "weekly": return 7;
    case "4weekly": return 28;
    case "monthly": return 30;
    case "custom": return (customDays && customDays > 0) ? Math.min(customDays, 365) : 7;
  }
}

export function advanceByCycle(from: Date, cycle: RentCycle, customDays?: number): Date {
  if (cycle === "monthly") {
    return addCalendarMonth(from);
  }
  const days = getCycleDays(cycle, customDays);
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d;
}

export function computeNextDueDate(startDate: Date, cycle: RentCycle, customDays?: number): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (isNaN(startDate.getTime())) return today;
  let next = new Date(startDate);
  let safety = 0;
  while (next < today && safety < 1000) {
    next = advanceByCycle(next, cycle, customDays);
    safety++;
  }
  return next;
}

export function isOverdue(nextDueDate: string): boolean {
  const due = parseDate(nextDueDate);
  if (isNaN(due.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due < today;
}

export function daysUntil(nextDueDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = parseDate(nextDueDate);
  if (isNaN(due.getTime())) return 0;
  return Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function getUrgency(nextDueDate: string): "red" | "amber" | "green" {
  const d = daysUntil(nextDueDate);
  if (isNaN(d)) return "red";
  if (d < 0) return "red";
  if (d <= 7) return "amber";
  return "green";
}

export function hasEndDatePassed(endDate?: string): boolean {
  if (!endDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = parseDate(endDate);
  if (isNaN(end.getTime())) return false;
  return end < today;
}
