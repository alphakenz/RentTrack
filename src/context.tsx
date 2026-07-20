import { createContext, useContext, useReducer, useEffect, useCallback, useRef, ReactNode } from "react";
import { AppState as RNAppState, AppStateStatus } from "react-native";
import { Tenant, Todo, TenantAction, TodoAction } from "./types";
import { StorageService } from "./storage";
import { generateId } from "./uuid";
import { computeNextDueDate, advanceByCycle, parseDate, toISODate, hasEndDatePassed } from "./dateUtils";
import { scheduleTenantReminders, cancelTenantReminders, scheduleTodoReminder, cancelTodoReminder, cancelNotificationById, getStoredPermission } from "./notifications";

interface AppState {
  tenants: Tenant[];
  todos: Todo[];
  loaded: boolean;
  notificationPermission: boolean;
}

type Action =
  | { type: "SET_ALL"; payload: { tenants: Tenant[]; todos: Todo[]; notificationPermission: boolean; loaded: boolean } }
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
    case "SET_ALL":
      return { ...state, ...action.payload };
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
  recalcNextDueDates: () => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

function recalcTenants(tenants: Tenant[]): { updated: Tenant[]; changed: boolean } {
  let changed = false;
  const updated = tenants.map((t) => {
    if (hasEndDatePassed(t.endDate)) return t;
    const startDate = parseDate(t.startDate);
    const nextDueDate = computeNextDueDate(startDate, t.cycle, t.customCycleDays);
    const nextStr = toISODate(nextDueDate);
    if (nextStr !== t.nextDueDate) changed = true;
    return { ...t, nextDueDate: nextStr };
  });
  return { updated, changed };
}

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

  // Load initial data
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [tenants, todos, storedPermission] = await Promise.all([
          StorageService.getTenants(),
          StorageService.getTodos(),
          getStoredPermission(),
        ]);

        if (cancelled) return;

        const { updated: updatedTenants, changed } = recalcTenants(tenants);

        if (changed) {
          await StorageService.saveTenants(updatedTenants);
        }

        if (!cancelled) {
          dispatch({
            type: "SET_ALL",
            payload: { tenants: updatedTenants, todos, notificationPermission: storedPermission, loaded: true },
          });
        }
      } catch (e) {
        console.error("Failed to load data:", e);
        if (!cancelled) {
          dispatch({ type: "SET_LOADED", payload: true });
        }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Daily recalculation when app foregrounds
  useEffect(() => {
    let lastRecalcDay = new Date().toDateString();

    const handleAppState = (nextState: AppStateStatus) => {
      if (nextState === "active") {
        const today = new Date().toDateString();
        if (today !== lastRecalcDay) {
          lastRecalcDay = today;
          recalcNextDueDates();
        }
      }
    };

    const subscription = RNAppState.addEventListener("change", handleAppState);
    return () => subscription.remove();
  }, []);

  const recalcNextDueDates = useCallback(async () => {
    try {
      const { updated: updatedTenants, changed } = recalcTenants(tenantsRef.current);
      if (changed) {
        await StorageService.saveTenants(updatedTenants);
        tenantsRef.current = updatedTenants;
        dispatch({ type: "SET_TENANTS", payload: updatedTenants });
      }
    } catch (e) {
      console.error("recalcNextDueDates failed:", e);
    }
  }, []);

  const addTenant = useCallback(async (data: Omit<Tenant, "id" | "nextDueDate" | "scheduledNotificationIds" | "createdAt" | "updatedAt">) => {
    const startDate = parseDate(data.startDate);
    const nextDueDate = computeNextDueDate(startDate, data.cycle, data.customCycleDays);
    const now = new Date().toISOString();

    let id = generateId();
    while (tenantsRef.current.some((t) => t.id === id)) {
      id = generateId();
    }

    const tenant: Tenant = {
      ...data,
      id,
      nextDueDate: toISODate(nextDueDate),
      scheduledNotificationIds: [],
      createdAt: now,
      updatedAt: now,
    };

    const next = [...tenantsRef.current, tenant];
    tenantsRef.current = next;
    await StorageService.saveTenants(next);
    dispatch({ type: "ADD_TENANT", payload: tenant });

    // Schedule after persistence — fire-and-forget
    if (!hasEndDatePassed(tenant.endDate) && state.notificationPermission) {
      scheduleTenantReminders(tenant).then((ids) => {
        if (ids.length > 0) {
          const withIds = tenantsRef.current.map((t) => (t.id === tenant.id ? { ...t, scheduledNotificationIds: ids } : t));
          tenantsRef.current = withIds;
          StorageService.saveTenants(withIds);
          dispatch({ type: "UPDATE_TENANT", payload: withIds.find((t) => t.id === tenant.id)! });
        }
      }).catch((e) => console.warn("scheduleTenantReminders failed:", e));
    }
  }, [state.notificationPermission]);

  const updateTenant = useCallback(async (tenant: Tenant) => {
    const updated = { ...tenant, updatedAt: new Date().toISOString() };
    const next = tenantsRef.current.map((t) => (t.id === updated.id ? updated : t));
    tenantsRef.current = next;
    await StorageService.saveTenants(next);
    dispatch({ type: "UPDATE_TENANT", payload: updated });

    if (!hasEndDatePassed(updated.endDate) && state.notificationPermission) {
      scheduleTenantReminders(updated).then((ids) => {
        const withIds = tenantsRef.current.map((t) =>
          t.id === updated.id ? { ...t, scheduledNotificationIds: ids } : t
        );
        tenantsRef.current = withIds;
        StorageService.saveTenants(withIds);
        dispatch({ type: "UPDATE_TENANT", payload: withIds.find((t) => t.id === updated.id)! });
      }).catch((e) => console.warn("scheduleTenantReminders failed:", e));
    } else {
      cancelTenantReminders(updated.id).catch((e) => console.warn("cancelTenantReminders failed:", e));
    }
  }, [state.notificationPermission]);

  const deleteTenant = useCallback(async (id: string) => {
    cancelTenantReminders(id).catch((e) => console.warn("cancelTenantReminders failed:", e));

    const next = tenantsRef.current.filter((t) => t.id !== id);
    tenantsRef.current = next;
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

    const next = tenantsRef.current.map((t) => (t.id === updated.id ? updated : t));
    tenantsRef.current = next;
    await StorageService.saveTenants(next);
    dispatch({ type: "UPDATE_TENANT", payload: updated });

    if (!hasEndDatePassed(updated.endDate) && state.notificationPermission) {
      scheduleTenantReminders(updated).then((ids) => {
        const withIds = tenantsRef.current.map((t) =>
          t.id === updated.id ? { ...t, scheduledNotificationIds: ids } : t
        );
        tenantsRef.current = withIds;
        StorageService.saveTenants(withIds);
        dispatch({ type: "UPDATE_TENANT", payload: withIds.find((t) => t.id === updated.id)! });
      }).catch((e) => console.warn("scheduleTenantReminders failed:", e));
    }

    return updated;
  }, [state.notificationPermission]);

  const addTodo = useCallback(async (data: Omit<Todo, "id" | "done" | "scheduledNotificationId" | "createdAt" | "updatedAt">) => {
    const now = new Date().toISOString();
    let id = generateId();
    while (todosRef.current.some((t) => t.id === id)) {
      id = generateId();
    }

    const todo: Todo = {
      ...data,
      id,
      done: false,
      createdAt: now,
      updatedAt: now,
    };

    const next = [...todosRef.current, todo];
    todosRef.current = next;
    await StorageService.saveTodos(next);
    dispatch({ type: "ADD_TODO", payload: todo });

    if (state.notificationPermission) {
      scheduleTodoReminder(todo).then((notificationId) => {
        if (notificationId) {
          const withId = todosRef.current.map((t) =>
            t.id === todo.id ? { ...t, scheduledNotificationId: notificationId } : t
          );
          todosRef.current = withId;
          StorageService.saveTodos(withId);
          dispatch({ type: "UPDATE_TODO", payload: withId.find((t) => t.id === todo.id)! });
        }
      }).catch((e) => console.warn("scheduleTodoReminder failed:", e));
    }
  }, [state.notificationPermission]);

  const updateTodo = useCallback(async (todo: Todo) => {
    const updated = { ...todo, updatedAt: new Date().toISOString() };
    const next = todosRef.current.map((t) => (t.id === updated.id ? updated : t));
    todosRef.current = next;
    await StorageService.saveTodos(next);
    dispatch({ type: "UPDATE_TODO", payload: updated });

    if (state.notificationPermission) {
      scheduleTodoReminder(updated).then((notificationId) => {
        const withId = todosRef.current.map((t) =>
          t.id === updated.id ? { ...t, scheduledNotificationId: notificationId } : t
        );
        todosRef.current = withId;
        StorageService.saveTodos(withId);
        dispatch({ type: "UPDATE_TODO", payload: withId.find((t) => t.id === updated.id)! });
      }).catch((e) => console.warn("scheduleTodoReminder failed:", e));
    }
  }, [state.notificationPermission]);

  const deleteTodo = useCallback(async (id: string) => {
    cancelTodoReminder(id).catch((e) => console.warn("cancelTodoReminder failed:", e));

    const next = todosRef.current.filter((t) => t.id !== id);
    todosRef.current = next;
    await StorageService.saveTodos(next);
    dispatch({ type: "DELETE_TODO", payload: id });
  }, []);

  const toggleTodoDone = useCallback(async (todo: Todo) => {
    const updated = { ...todo, done: !todo.done, updatedAt: new Date().toISOString() };
    updated.scheduledNotificationId = undefined;

    const next = todosRef.current.map((t) => (t.id === updated.id ? updated : t));
    todosRef.current = next;
    await StorageService.saveTodos(next);
    dispatch({ type: "UPDATE_TODO", payload: updated });

    if (!updated.done && state.notificationPermission) {
      scheduleTodoReminder(updated).then((notificationId) => {
        const withId = todosRef.current.map((t) =>
          t.id === updated.id ? { ...t, scheduledNotificationId: notificationId } : t
        );
        todosRef.current = withId;
        StorageService.saveTodos(withId);
        dispatch({ type: "UPDATE_TODO", payload: withId.find((t) => t.id === updated.id)! });
      }).catch((e) => console.warn("scheduleTodoReminder failed:", e));
    }
  }, [state.notificationPermission]);

  const setNotificationPermission = useCallback((value: boolean) => {
    dispatch({ type: "SET_NOTIFICATION_PERMISSION", payload: value });
  }, []);

  return (
    <AppContext.Provider value={{
      state, addTenant, updateTenant, deleteTenant, markTenantAsPaid,
      addTodo, updateTodo, deleteTodo, toggleTodoDone, setNotificationPermission,
      recalcNextDueDates,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
