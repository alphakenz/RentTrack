import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Tenant, Todo } from "./types";
import { parseDate, hasEndDatePassed } from "./dateUtils";

const PERMISSION_KEY = "renttrack:notificationPermission";

export async function getStoredPermission(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(PERMISSION_KEY);
    return raw === "true";
  } catch {
    return false;
  }
}

async function setStoredPermission(value: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(PERMISSION_KEY, value ? "true" : "false");
  } catch {}
}

export async function requestNotificationPermission(): Promise<boolean> {
  const settings = await Notifications.requestPermissionsAsync();
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Rent Reminders",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  await setStoredPermission(settings.granted);
  return settings.granted;
}

async function hasPermission(): Promise<boolean> {
  const settings = await Notifications.getPermissionsAsync();
  return settings.granted;
}

export async function scheduleTenantReminders(tenant: Tenant): Promise<string[]> {
  if (hasEndDatePassed(tenant.endDate)) return [];

  const granted = await hasPermission();
  if (!granted) return [];

  await cancelTenantReminders(tenant.id);

  const dueDate = parseDate(tenant.nextDueDate);
  if (isNaN(dueDate.getTime())) return [];

  const ids: string[] = [];

  for (const offset of tenant.reminderOffsets) {
    const notificationDate = new Date(dueDate);
    notificationDate.setDate(notificationDate.getDate() - offset);
    notificationDate.setHours(9, 0, 0, 0);

    if (notificationDate > new Date()) {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: "Rent Due Reminder",
          body: offset === 0
            ? `${tenant.name}${tenant.propertyLabel ? ` (${tenant.propertyLabel})` : ""} — rent due today`
            : `${tenant.name}${tenant.propertyLabel ? ` (${tenant.propertyLabel})` : ""} — rent due in ${offset} day${offset === 1 ? "" : "s"}`,
          data: { tenantId: tenant.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: notificationDate,
        },
      });
      ids.push(id);
    }
  }

  return ids;
}

export async function cancelTenantReminders(tenantId: string): Promise<void> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const n of scheduled) {
      if (n.content.data?.tenantId === tenantId) {
        try {
          await Notifications.cancelScheduledNotificationAsync(n.identifier);
        } catch (e) {
          console.warn("cancelScheduledNotificationAsync failed:", e);
        }
      }
    }
  } catch (e) {
    console.warn("cancelTenantReminders getAllScheduledNotificationsAsync failed:", e);
  }
}

export async function scheduleTodoReminder(todo: Todo): Promise<string | undefined> {
  if (!todo.dueDate) return undefined;

  const granted = await hasPermission();
  if (!granted) return undefined;

  const dueDate = parseDate(todo.dueDate);
  if (isNaN(dueDate.getTime())) return undefined;

  const notificationDate = new Date(dueDate);
  notificationDate.setHours(9, 0, 0, 0);

  if (notificationDate <= new Date()) return undefined;

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: "To-Do Due Reminder",
      body: todo.title,
      data: { todoId: todo.id },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: notificationDate,
    },
  });

  // Cancel old notification only after new one is scheduled successfully
  if (todo.scheduledNotificationId) {
    try {
      await Notifications.cancelScheduledNotificationAsync(todo.scheduledNotificationId);
    } catch (e) {
      console.warn("cancelScheduledNotificationAsync failed:", e);
    }
  }

  return id;
}

export async function cancelTodoReminder(todoId: string): Promise<void> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const n of scheduled) {
      if (n.content.data?.todoId === todoId) {
        try {
          await Notifications.cancelScheduledNotificationAsync(n.identifier);
        } catch (e) {
          console.warn("cancelScheduledNotificationAsync failed:", e);
        }
      }
    }
  } catch (e) {
    console.warn("cancelTodoReminder getAllScheduledNotificationsAsync failed:", e);
  }
}

export async function cancelNotificationById(id: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch (e) {
    console.warn("cancelNotificationById failed:", e);
  }
}
