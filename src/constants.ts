export const COLORS = {
  primary: "#0D9488",
  primaryLight: "#14B8A6",
  primaryDark: "#0F766E",
  primaryFaded: "#99F6E4",
  primaryGhost: "#F0FDFA",

  accent: "#EA580C",
  accentLight: "#F97316",
  accentGhost: "#FFF7ED",

  background: "#F0FDFA",
  surface: "#FFFFFF",
  surfaceAlt: "#F8FAFC",

  text: "#134E4A",
  textSecondary: "#5B8B89",
  textTertiary: "#94A3B8",

  border: "#99F6E4",
  borderLight: "#CCFBF1",

  green: "#10B981",
  greenBg: "#D1FAE5",
  greenDark: "#047857",
  amber: "#F59E0B",
  amberBg: "#FEF3C7",
  amberDark: "#B45309",
  red: "#DC2626",
  redBg: "#FEE2E2",
  redDark: "#B91C1C",

  muted: "#CBD5E1",
  danger: "#DC2626",
  dangerBg: "#FEF2F2",

  white: "#FFFFFF",
  shadow: "#000000",

  tabBarInactive: "#94A3B8",

  categoryTax: "#7C3AED",
  categoryRepairs: "#EA580C",
  categoryAdmin: "#2563EB",
  categoryOther: "#64748B",
};

export const CATEGORY_COLORS: Record<string, string> = {
  Tax: COLORS.categoryTax,
  Repairs: COLORS.categoryRepairs,
  Admin: COLORS.categoryAdmin,
  Other: COLORS.categoryOther,
};

export const DEFAULT_REMINDER_OFFSETS = [7, 2];

export const CYCLE_LABELS: Record<string, string> = {
  weekly: "Weekly",
  "4weekly": "4-Weekly",
  monthly: "Monthly",
  custom: "Custom",
};
