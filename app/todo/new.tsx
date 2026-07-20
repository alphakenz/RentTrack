import { useCallback, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../../src/context";
import { Category } from "../../src/types";
import { COLORS, CATEGORY_COLORS, CATEGORY_BG_COLORS, CATEGORIES } from "../../src/constants";
import { toISODate } from "../../src/dateUtils";
import DateField from "../../src/components/DateField";
import { formStyles } from "../../src/styles";

export default function NewTodoScreen() {
  const { addTodo } = useApp();

  const [title, setTitle] = useState("");
  const [hasDueDate, setHasDueDate] = useState(false);
  const [dueDate, setDueDate] = useState(new Date());
  const [category, setCategory] = useState<Category | "">("");
  const [saving, setSaving] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const validate = (): string | null => {
    if (!title.trim()) return "Title is required";
    return null;
  };

  const handleSave = async () => {
    const error = validate();
    if (error) {
      Alert.alert("Validation Error", error);
      return;
    }
    setSaving(true);
    try {
      await addTodo({
        title: title.trim(),
        dueDate: hasDueDate ? toISODate(dueDate) : undefined,
        category: category || undefined,
      });
      router.back();
    } catch (e) {
      console.error("addTodo failed:", e);
      Alert.alert("Error", "Failed to save task");
    } finally {
      setSaving(false);
    }
  };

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
          <Text style={formStyles.screenTitle}>New Task</Text>
          <Text style={formStyles.screenSub}>Add a to-do item to your list.</Text>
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
          <Text style={formStyles.saveBtnText}>{saving ? "Saving..." : "Save Task"}</Text>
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
