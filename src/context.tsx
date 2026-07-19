import { createContext, useContext, useReducer, useEffect, useCallback, useRef, ReactNode } from "react";
import { Tenant, Todo, TenantAction, TodoAction } from "./types";
import { StorageService } from "./storage";
import { generateId } from "./uuid";
import { computeNextDueDate, advanceByCycle, parseDate, toISODate } from "./dateUtils";
import { scheduleTenantReminders, cancelTenantReminders, scheduleTodoReminder, cancelTodoReminder, cancelNotificationById } from "./notifications";

interface AppState {
  tenants: Tenant[];
  todos: Todo[];
  loaded: boolean;
  notificationPermission: boolean;
}

type Action =
  | { type: "SET_LOADED"; payload: boolean }
  | { type: "SET_NOTIFICATION_PERMISSION"; payload: boolean }
  | TenantAction
  | TodoAction;

function tenantReducer(state: Tenant[], action: TenantAction): Tenant[] {
  switch (action.type) {
    case "SET_TENANTS":
      return action.payload;
    case "ADD_TENANT":
      return [...state, action.payload];
    case "UPDATE_TENANT":
      return state.map((t) => (t.id === action.payload.id ? action.payload : t));
    case "DELETE_TENANT":
      return state.filter((t) => t.id !== action.payload);
    default:
      return state;
  }
}

function todoReducer(state: Todo[], action: TodoAction): Todo[] {
  switch (action.type) {
    case "SET_TODOS":
      return action.payload;
    case "ADD_TODO":
      return [...state, action.payload];
    case "UPDATE_TODO":
      return state.map((t) => (t.id === action.payload.id ? action.payload : t));
    case "DELETE_TODO":
      return state.filter((t) => t.id !== action.payload);
    default:
      return state;
  }
}

function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "SET_LOADED":
      return { ...state, loaded: action.payload };
    case "SET_NOTIFICATION_PERMISSION":
      return { ...state, notificationPermission: action.payload };
    case "SET_TENANTS":
    case "ADD_TENANT":
    case "UPDATE_TENANT":
    case "DELETE_TENANT":
      return { ...state, tenants: tenantReducer(state.tenants, action) };
    case "SET_TODOS":
    case "ADD_TODO":
    case "UPDATE_TODO":
    case "DELETE_TODO":
      return { ...state, todos: todoReducer(state.todos, action) };
    default:
      return state;
  }
}

interface AppContextType {
  state: AppState;
  addTenant: (data: Omit<Tenant, "id" | "nextDueDate" | "scheduledNotificationIds" | "createdAt" | "updatedAt">) => Promise<void>;
  updateTenant: (tenant: Tenant) => Promise<void>;
  deleteTenant: (id: string) => Promise<void>;
  markTenantAsPaid: (tenant: Tenant) => Promise<Tenant>;
  addTodo: (data: Omit<Todo, "id" | "done" | "scheduledNotificationId" | "createdAt" | "updatedAt">) => Promise<void>;
  updateTodo: (todo: Todo) => Promise<void>;
  deleteTodo: (id: string) => Promise<void>;
  toggleTodoDone: (todo: Todo) => Promise<void>;
  setNotificationPermission: (value: boolean) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, {
    tenants: [],
    todos: [],
    loaded: false,
    notificationPermission: false,
  });

  const tenantsRef = useRef(state.tenants);
  const todosRef = useRef(state.todos);
  tenantsRef.current = state.tenants;
  todosRef.current = state.todos;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [tenants, todos] = await Promise.all([
          StorageService.getTenants(),
          StorageService.getTodos(),
        ]);

        if (cancelled) return;

        let needsUpdate = false;
        const updatedTenants = tenants.map((t) => {
          const startDate = parseDate(t.startDate);
          const nextDueDate = computeNextDueDate(startDate, t.cycle, t.customCycleDays);
          const nextStr = toISODate(nextDueDate);
          if (nextStr !== t.nextDueDate) needsUpdate = true;
          return { ...t, nextDueDate: nextStr };
        });

        if (needsUpdate) {
          await StorageService.saveTenants(updatedTenants);
        }

        if (!cancelled) {
          dispatch({ type: "SET_TENANTS", payload: updatedTenants });
          dispatch({ type: "SET_TODOS", payload: todos });
        }
      } catch (e) {
        console.error("Failed to load data:", e);
      } finally {
        if (!cancelled) {
          dispatch({ type: "SET_LOADED", payload: true });
        }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const addTenant = useCallback(async (data: Omit<Tenant, "id" | "nextDueDate" | "scheduledNotificationIds" | "createdAt" | "updatedAt">) => {
    const startDate = parseDate(data.startDate);
    const nextDueDate = computeNextDueDate(startDate, data.cycle, data.customCycleDays);
    const now = new Date().toISOString();

    let tenant: Tenant = {
      ...data,
      id: generateId(),
      nextDueDate: toISODate(nextDueDate),
      scheduledNotificationIds: [],
      createdAt: now,
      updatedAt: now,
    };

    try {
      const ids = await scheduleTenantReminders(tenant);
      tenant = { ...tenant, scheduledNotificationIds: ids };
    } catch (e) {
      console.warn("scheduleTenantReminders failed:", e);
    }

    const next = [...tenantsRef.current, tenant];
    await StorageService.saveTenants(next);
    dispatch({ type: "ADD_TENANT", payload: tenant });
  }, []);

  const updateTenant = useCallback(async (tenant: Tenant) => {
    let updated = { ...tenant, updatedAt: new Date().toISOString() };

    try {
      const ids = await scheduleTenantReminders(updated);
      updated = { ...updated, scheduledNotificationIds: ids };
    } catch (e) {
      console.warn("scheduleTenantReminders failed:", e);
    }

    const next = tenantsRef.current.map((t) => (t.id === updated.id ? updated : t));
    await StorageService.saveTenants(next);
    dispatch({ type: "UPDATE_TENANT", payload: updated });
  }, []);

  const deleteTenant = useCallback(async (id: string) => {
    try {
      await cancelTenantReminders(id);
    } catch (e) {
      console.warn("cancelTenantReminders failed:", e);
    }

    const next = tenantsRef.current.filter((t) => t.id !== id);
    await StorageService.saveTenants(next);
    dispatch({ type: "DELETE_TENANT", payload: id });
  }, []);

  const markTenantAsPaid = useCallback(async (tenant: Tenant): Promise<Tenant> => {
    const currentDue = parseDate(tenant.nextDueDate);
    const nextDate = advanceByCycle(currentDue, tenant.cycle, tenant.customCycleDays);
    let updated: Tenant = {
      ...tenant,
      nextDueDate: toISODate(nextDate),
      updatedAt: new Date().toISOString(),
    };

    try {
      const ids = await scheduleTenantReminders(updated);
      updated = { ...updated, scheduledNotificationIds: ids };
    } catch (e) {
      console.warn("scheduleTenantReminders failed:", e);
    }

    const next = tenantsRef.current.map((t) => (t.id === updated.id ? updated : t));
    await StorageService.saveTenants(next);
    dispatch({ type: "UPDATE_TENANT", payload: updated });
    return updated;
  }, []);

  const addTodo = useCallback(async (data: Omit<Todo, "id" | "done" | "scheduledNotificationId" | "createdAt" | "updatedAt">) => {
    const now = new Date().toISOString();
    let todo: Todo = {
      ...data,
      id: generateId(),
      done: false,
      createdAt: now,
      updatedAt: now,
    };

    try {
      const notificationId = await scheduleTodoReminder(todo);
      todo = { ...todo, scheduledNotificationId: notificationId };
    } catch (e) {
      console.warn("scheduleTodoReminder failed:", e);
    }

    const next = [...todosRef.current, todo];
    await StorageService.saveTodos(next);
    dispatch({ type: "ADD_TODO", payload: todo });
  }, []);

  const updateTodo = useCallback(async (todo: Todo) => {
    let updated = { ...todo, updatedAt: new Date().toISOString() };

    if (updated.scheduledNotificationId) {
      try {
        await cancelNotificationById(updated.scheduledNotificationId);
      } catch (e) {
        console.warn("cancelNotificationById failed:", e);
      }
    }

    try {
      const notificationId = await scheduleTodoReminder(updated);
      updated = { ...updated, scheduledNotificationId: notificationId };
    } catch (e) {
      console.warn("scheduleTodoReminder failed:", e);
    }

    const next = todosRef.current.map((t) => (t.id === updated.id ? updated : t));
    await StorageService.saveTodos(next);
    dispatch({ type: "UPDATE_TODO", payload: updated });
  }, []);

  const deleteTodo = useCallback(async (id: string) => {
    try {
      await cancelTodoReminder(id);
    } catch (e) {
      console.warn("cancelTodoReminder failed:", e);
    }

    const next = todosRef.current.filter((t) => t.id !== id);
    await StorageService.saveTodos(next);
    dispatch({ type: "DELETE_TODO", payload: id });
  }, []);

  const toggleTodoDone = useCallback(async (todo: Todo) => {
    let updated = { ...todo, done: !todo.done, updatedAt: new Date().toISOString() };

    if (updated.scheduledNotificationId) {
      try {
        await cancelNotificationById(updated.scheduledNotificationId);
      } catch (e) {
        console.warn("cancelNotificationById failed:", e);
      }
    }

    if (!updated.done) {
      try {
        const notificationId = await scheduleTodoReminder(updated);
        updated = { ...updated, scheduledNotificationId: notificationId };
      } catch (e) {
        console.warn("scheduleTodoReminder failed:", e);
      }
    } else {
      updated = { ...updated, scheduledNotificationId: undefined };
    }

    const next = todosRef.current.map((t) => (t.id === updated.id ? updated : t));
    await StorageService.saveTodos(next);
    dispatch({ type: "UPDATE_TODO", payload: updated });
  }, []);

  const setNotificationPermission = useCallback((value: boolean) => {
    dispatch({ type: "SET_NOTIFICATION_PERMISSION", payload: value });
  }, []);

  return (
    <AppContext.Provider value={{ state, addTenant, updateTenant, deleteTenant, markTenantAsPaid, addTodo, updateTodo, deleteTodo, toggleTodoDone, setNotificationPermission }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
