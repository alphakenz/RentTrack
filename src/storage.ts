import AsyncStorage from "@react-native-async-storage/async-storage";
import { Tenant, Todo } from "./types";

const TENANTS_KEY = "renttrack:tenants";
const TODOS_KEY = "renttrack:todos";

export const StorageService = {
  async getTenants(): Promise<Tenant[]> {
    try {
      const raw = await AsyncStorage.getItem(TENANTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  async saveTenants(tenants: Tenant[]): Promise<void> {
    try {
      await AsyncStorage.setItem(TENANTS_KEY, JSON.stringify(tenants));
    } catch (e) {
      console.error("saveTenants failed:", e);
    }
  },

  async getTodos(): Promise<Todo[]> {
    try {
      const raw = await AsyncStorage.getItem(TODOS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  async saveTodos(todos: Todo[]): Promise<void> {
    try {
      await AsyncStorage.setItem(TODOS_KEY, JSON.stringify(todos));
    } catch (e) {
      console.error("saveTodos failed:", e);
    }
  },
};
