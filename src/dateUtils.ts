import { RentCycle } from "./types";

export function parseDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatDate(date: Date): string {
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
    case "monthly": return 0;
    case "custom": return (customDays && customDays > 0) ? customDays : 7;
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
  if (cycle === "monthly") {
    let next = new Date(startDate);
    while (next < today) {
      next = addCalendarMonth(next);
    }
    return next;
  }
  const cycleDays = getCycleDays(cycle, customDays);
  const diffMs = today.getTime() - startDate.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const cycles = Math.ceil(diffDays / cycleDays);
  const d = new Date(startDate);
  d.setDate(d.getDate() + cycles * cycleDays);
  return d;
}

export function isOverdue(nextDueDate: string): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return parseDate(nextDueDate) < today;
}

export function daysUntil(nextDueDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = parseDate(nextDueDate);
  return Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function getUrgency(nextDueDate: string): "red" | "amber" | "green" {
  const d = daysUntil(nextDueDate);
  if (isNaN(d)) return "red";
  if (d < 0) return "red";
  if (d <= 7) return "amber";
  return "green";
}
