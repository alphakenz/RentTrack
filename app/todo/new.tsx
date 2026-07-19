import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../../src/context";
import { COLORS, CATEGORY_COLORS } from "../../src/constants";
import { toISODate } from "../../src/dateUtils";
import DateField from "../../src/components/DateField";

const CATEGORIES = ["Tax", "Repairs", "Admin", "Other"];

export default function NewTodoScreen() {
  const { addTodo } = useApp();

  const [title, setTitle] = useState("");
  const [hasDueDate, setHasDueDate] = useState(false);
  const [dueDate, setDueDate] = useState(new Date());
  const [category, setCategory] = useState("");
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
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.screenHead}>
          <Text style={styles.screenTitle}>New Task</Text>
          <Text style={styles.screenSub}>Add a to-do item to your list.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Task Details</Text>
          <View style={styles.card}>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Title *</Text>
              <TextInput
                style={[styles.input, focusedField === "title" && styles.inputActive]}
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

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Schedule</Text>
          <View style={styles.card}>
            <View style={styles.field}>
              <View style={styles.toggleRow}>
                <View style={styles.toggleLabelGroup}>
                  <Ionicons name="calendar-outline" size={18} color={COLORS.text} />
                  <Text style={styles.fieldLabel}>Due Date</Text>
                </View>
                <TouchableOpacity
                  style={[styles.toggle, hasDueDate && styles.toggleOn]}
                  onPress={() => setHasDueDate(!hasDueDate)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.toggleThumb, hasDueDate && styles.toggleThumbOn]} />
                </TouchableOpacity>
              </View>
            </View>
            {hasDueDate && (
              <>
                <View style={styles.divider} />
                <View style={styles.field}>
                  <DateField
                    value={dueDate}
                    onChange={setDueDate}
                  />
                </View>
              </>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Category</Text>
          <View style={styles.card}>
            <View style={styles.field}>
              <View style={styles.chipRow}>
                {CATEGORIES.map((cat) => {
                  const catColor = CATEGORY_COLORS[cat] || COLORS.textTertiary;
                  const active = category === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.catChip,
                        active && {
                          backgroundColor: catColor + "1A",
                          borderColor: catColor,
                        },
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
          style={[styles.saveBtn, saving && styles.savingBtn]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.8}
        >
          <Ionicons name="checkmark-circle" size={20} color={COLORS.white} />
          <Text style={styles.saveBtnText}>{saving ? "Saving..." : "Save Task"}</Text>
        </TouchableOpacity>

        <View style={styles.spacer} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingBottom: 40,
  },
  screenHead: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 8,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.borderLight,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: COLORS.text,
    letterSpacing: -0.5,
  },
  screenSub: {
    fontSize: 14,
    fontWeight: "500",
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: 4,
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: COLORS.borderLight,
  },
  field: {
    padding: 16,
    gap: 8,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.text,
  },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    fontWeight: "500",
    color: COLORS.text,
    borderWidth: 2,
    borderColor: COLORS.borderLight,
  },
  inputActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginHorizontal: 16,
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  toggleLabelGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.border,
    justifyContent: "center",
    paddingHorizontal: 3,
    borderWidth: 2,
    borderColor: COLORS.borderLight,
  },
  toggleOn: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.white,
  },
  toggleThumbOn: {
    alignSelf: "flex-end",
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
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
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 20,
    marginTop: 32,
    borderWidth: 2,
    borderColor: COLORS.primaryDark,
  },
  savingBtn: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "800",
  },
  spacer: {
    height: 60,
  },
});
