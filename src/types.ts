export type RentCycle = "weekly" | "4weekly" | "monthly" | "custom";

export type Category = "Tax" | "Repairs" | "Admin" | "Other";

export interface Tenant {
  id: string;
  name: string;
  propertyLabel?: string;
  startDate: string;
  endDate?: string;
  cycle: RentCycle;
  customCycleDays?: number;
  rentAmount?: number;
  reminderOffsets: number[];
  notes?: string;
  nextDueDate: string;
  scheduledNotificationIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Todo {
  id: string;
  title: string;
  dueDate?: string;
  category?: Category;
  done: boolean;
  scheduledNotificationId?: string;
  createdAt: string;
  updatedAt: string;
}

export type TenantAction =
  | { type: "SET_TENANTS"; payload: Tenant[] }
  | { type: "ADD_TENANT"; payload: Tenant }
  | { type: "UPDATE_TENANT"; payload: Tenant }
  | { type: "DELETE_TENANT"; payload: string };

export type TodoAction =
  | { type: "SET_TODOS"; payload: Todo[] }
  | { type: "ADD_TODO"; payload: Todo }
  | { type: "UPDATE_TODO"; payload: Todo }
  | { type: "DELETE_TODO"; payload: string };
