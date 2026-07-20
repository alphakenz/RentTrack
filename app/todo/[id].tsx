import { useCallback, useEffect, useRef, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../../src/context";
import { Category } from "../../src/types";
import { COLORS, CATEGORY_COLORS, CATEGORY_BG_COLORS, CATEGORIES } from "../../src/constants";
import { toISODate } from "../../src/dateUtils";
import DateField from "../../src/components/DateField";
import { formStyles } from "../../src/styles";

export default function EditTodoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, updateTodo } = useApp();

  const [title, setTitle] = useState("");
  const [hasDueDate, setHasDueDate] = useState(false);
  const [dueDate, setDueDate] = useState(new Date());
  const [category, setCategory] = useState<Category | "">("");
  const [saving, setSaving] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    const t = state.todos.find((t) => t.id === id);
    if (!t) return;
    initializedRef.current = true;
    setTitle(t.title);
    setHasDueDate(!!t.dueDate);
    if (t.dueDate) {
      const parsed = new Date(t.dueDate + "T00:00:00");
      if (!isNaN(parsed.getTime())) setDueDate(parsed);
    }
    setCategory(t.category || "");
  }, [id, state.todos]);

  const validate = (): string | null => {
    if (!title.trim()) return "Title is required";
    return null;
  };

  const handleSave = async () => {
    const t = state.todos.find((td) => td.id === id);
    if (!t) return;
    const error = validate();
    if (error) {
      Alert.alert("Validation Error", error);
      return;
    }
    setSaving(true);
    try {
      await updateTodo({
        ...t,
        title: title.trim(),
        dueDate: hasDueDate ? toISODate(dueDate) : undefined,
        category: category || undefined,
      });
      router.back();
    } catch (e) {
      console.error("updateTodo failed:", e);
      Alert.alert("Error", "Failed to save task");
    } finally {
      setSaving(false);
    }
  };

  if (!state.loaded) {
    return (
      <View style={[formStyles.flex, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!state.todos.find((t) => t.id === id)) {
    return (
      <View style={[formStyles.flex, { justifyContent: "center", alignItems: "center", padding: 32 }]}>
        <Ionicons name="checkbox-outline" size={48} color={COLORS.textTertiary} />
        <Text style={{ fontSize: 18, fontWeight: "700", color: COLORS.textSecondary, marginTop: 12 }}>
          Task not found
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={formStyles.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={formStyles.container}
        contentContainerStyle={formStyles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={formStyles.screenHead}>
          <Text style={formStyles.screenTitle}>Edit Task</Text>
          <Text style={formStyles.screenSub}>Update your to-do item.</Text>
        </View>

        <View style={formStyles.section}>
          <Text style={formStyles.sectionLabel}>Task Details</Text>
          <View style={formStyles.card}>
            <View style={formStyles.field}>
              <Text style={formStyles.fieldLabel}>Title *</Text>
              <TextInput
                style={[formStyles.input, focusedField === "title" && formStyles.inputActive]}
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Fix leak in bathroom"
                placeholderTextColor={COLORS.textTertiary}
                onFocus={() => setFocusedField("title")}
                onBlur={() => setFocusedField(null)}
              />
            </View>
          </View>
        </View>

        <View style={formStyles.section}>
          <Text style={formStyles.sectionLabel}>Schedule</Text>
          <View style={formStyles.card}>
            <View style={formStyles.field}>
              <View style={formStyles.toggleRow}>
                <View style={styles.toggleLabelGroup}>
                  <Ionicons name="calendar-outline" size={18} color={COLORS.text} />
                  <Text style={formStyles.fieldLabel}>Due Date</Text>
                </View>
                <TouchableOpacity
                  style={[formStyles.toggle, hasDueDate && formStyles.toggleOn]}
                  onPress={() => setHasDueDate(!hasDueDate)}
                  activeOpacity={0.7}
                >
                  <View style={[formStyles.toggleThumb, hasDueDate && formStyles.toggleThumbOn]} />
                </TouchableOpacity>
              </View>
            </View>
            {hasDueDate && (
              <>
                <View style={formStyles.divider} />
                <View style={formStyles.field}>
                  <DateField
                    value={dueDate}
                    onChange={setDueDate}
                  />
                </View>
              </>
            )}
          </View>
        </View>

        <View style={formStyles.section}>
          <Text style={formStyles.sectionLabel}>Category</Text>
          <View style={formStyles.card}>
            <View style={formStyles.field}>
              <View style={formStyles.chipRow}>
                {CATEGORIES.map((cat) => {
                  const catColor = CATEGORY_COLORS[cat];
                  const catBg = CATEGORY_BG_COLORS[cat];
                  const active = category === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.catChip,
                        active && { backgroundColor: catBg, borderColor: catColor },
                      ]}
                      onPress={() => setCategory(category === cat ? "" : cat)}
                      activeOpacity={0.7}
                    >
                      {active && <View style={[styles.catDot, { backgroundColor: catColor }]} />}
                      <Text style={[styles.catChipText, active && { color: catColor }]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[formStyles.saveBtn, saving && formStyles.savingBtn]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.8}
        >
          <Ionicons name="checkmark-circle" size={20} color={COLORS.white} />
          <Text style={formStyles.saveBtnText}>{saving ? "Saving..." : "Save Changes"}</Text>
        </TouchableOpacity>

        <View style={formStyles.spacer} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  toggleLabelGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  catChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  catDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  catChipText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
});
