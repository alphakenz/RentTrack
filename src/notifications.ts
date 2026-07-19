import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { Tenant, Todo } from "./types";
import { parseDate } from "./dateUtils";

export async function requestNotificationPermission(): Promise<boolean> {
  const settings = (await Notifications.requestPermissionsAsync()) as { granted: boolean };
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Rent Reminders",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  return settings.granted;
}

export async function scheduleTenantReminders(tenant: Tenant): Promise<string[]> {
  await cancelTenantReminders(tenant.id);

  const dueDate = parseDate(tenant.nextDueDate);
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
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of scheduled) {
    if (n.content.data?.tenantId === tenantId) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
  }
}

export async function scheduleTodoReminder(todo: Todo): Promise<string | undefined> {
  if (!todo.dueDate) return undefined;

  if (todo.scheduledNotificationId) {
    await Notifications.cancelScheduledNotificationAsync(todo.scheduledNotificationId);
  }

  const dueDate = parseDate(todo.dueDate);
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

  return id;
}

export async function cancelTodoReminder(todoId: string): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of scheduled) {
    if (n.content.data?.todoId === todoId) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
  }
}

export async function cancelNotificationById(id: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(id);
}
