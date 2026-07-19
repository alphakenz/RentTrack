import { useState, useEffect } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../../src/context";
import { RentCycle, Tenant } from "../../src/types";
import { COLORS, DEFAULT_REMINDER_OFFSETS } from "../../src/constants";
import { toISODate, parseDate, formatDate } from "../../src/dateUtils";
import DateField from "../../src/components/DateField";

const CYCLE_OPTIONS: { label: string; value: RentCycle }[] = [
  { label: "Weekly", value: "weekly" },
  { label: "4-Weekly", value: "4weekly" },
  { label: "Monthly", value: "monthly" },
  { label: "Custom", value: "custom" },
];

const OFFSET_OPTIONS = [
  { label: "7 days", value: 7 },
  { label: "2 days", value: 2 },
  { label: "1 day", value: 1 },
  { label: "On due date", value: 0 },
];

export default function EditTenantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, updateTenant, deleteTenant, markTenantAsPaid } = useApp();

  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [name, setName] = useState("");
  const [propertyLabel, setPropertyLabel] = useState("");
  const [startDate, setStartDate] = useState(new Date());
  const [hasEndDate, setHasEndDate] = useState(false);
  const [endDate, setEndDate] = useState(new Date());
  const [cycle, setCycle] = useState<RentCycle>("monthly");
  const [customDays, setCustomDays] = useState("");
  const [rentAmount, setRentAmount] = useState("");
  const [reminderOffsets, setReminderOffsets] = useState<number[]>([...DEFAULT_REMINDER_OFFSETS]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  useEffect(() => {
    const t = state.tenants.find((t) => t.id === id);
    if (!t) return;
    setTenant(t);
    setName(t.name);
    setPropertyLabel(t.propertyLabel || "");
    setStartDate(parseDate(t.startDate));
    setHasEndDate(!!t.endDate);
    setEndDate(t.endDate ? parseDate(t.endDate) : new Date());
    setCycle(t.cycle);
    setCustomDays(t.customCycleDays?.toString() || "");
    setRentAmount(t.rentAmount?.toString() || "");
    setReminderOffsets(t.reminderOffsets);
    setNotes(t.notes || "");
  }, [id, state.tenants]);

  const toggleOffset = (value: number) => {
    setReminderOffsets((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  };

  const validate = (): string | null => {
    if (!name.trim()) return "Tenant name is required";
    if (cycle === "custom") {
      const n = parseInt(customDays, 10);
      if (!n || n < 1) return "Custom cycle must be a positive number";
    }
    if (rentAmount) {
      const n = parseFloat(rentAmount);
      if (isNaN(n) || n < 0) return "Rent amount must be a non-negative number";
    }
    if (reminderOffsets.length === 0) return "At least one reminder offset is required";
    if (hasEndDate && endDate <= startDate) return "End date must be after start date";
    return null;
  };

  const handleSave = async () => {
    if (!tenant) return;
    const error = validate();
    if (error) {
      Alert.alert("Validation Error", error);
      return;
    }
    setSaving(true);
    try {
      await updateTenant({
        ...tenant,
        name: name.trim(),
        propertyLabel: propertyLabel.trim() || undefined,
        startDate: toISODate(startDate),
        endDate: hasEndDate ? toISODate(endDate) : undefined,
        cycle,
        customCycleDays: cycle === "custom" ? parseInt(customDays, 10) : undefined,
        rentAmount: rentAmount ? parseFloat(rentAmount) : undefined,
        reminderOffsets,
        notes: notes.trim() || undefined,
      });
      router.back();
    } catch (e) {
      console.error("updateTenant failed:", e);
      Alert.alert("Error", "Failed to save tenant");
    } finally {
      setSaving(false);
    }
  };

  const handleMarkAsPaid = async () => {
    if (!tenant) return;
    try {
      const updated = await markTenantAsPaid(tenant);
      Alert.alert("Marked as Paid", `Next due date: ${formatDate(parseDate(updated.nextDueDate))}`);
    } catch {
      Alert.alert("Error", "Failed to mark as paid");
    }
  };

  const handleDelete = () => {
    if (!tenant) return;
    Alert.alert("Delete Tenant", `Delete "${tenant.name}"? This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteTenant(tenant.id);
          router.back();
        },
      },
    ]);
  };

  if (!tenant) return null;

  const nextDate = parseDate(tenant.nextDueDate);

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
          <Text style={styles.screenTitle}>Edit Tenant</Text>
          <Text style={styles.screenSub}>{tenant.name}</Text>
        </View>

        <TouchableOpacity
          style={styles.markPaidBlock}
          onPress={handleMarkAsPaid}
          activeOpacity={0.8}
        >
          <View style={styles.markPaidLeft}>
            <View style={styles.markPaidIconBox}>
              <Ionicons name="checkmark-circle" size={24} color={COLORS.white} />
            </View>
            <View>
              <Text style={styles.markPaidTitle}>Mark as Paid</Text>
              <Text style={styles.markPaidSub}>Next: {formatDate(nextDate)}</Text>
            </View>
          </View>
          <Ionicons name="arrow-forward" size={20} color={COLORS.primary} />
        </TouchableOpacity>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Tenant Details</Text>
          <View style={styles.card}>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Full Name *</Text>
              <TextInput
                style={[styles.input, focusedField === "name" && styles.inputActive]}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Susan Okafor"
                placeholderTextColor={COLORS.textTertiary}
                onFocus={() => setFocusedField("name")}
                onBlur={() => setFocusedField(null)}
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Property / House</Text>
              <TextInput
                style={[styles.input, focusedField === "property" && styles.inputActive]}
                value={propertyLabel}
                onChangeText={setPropertyLabel}
                placeholder="e.g. 12 Elm Street"
                placeholderTextColor={COLORS.textTertiary}
                onFocus={() => setFocusedField("property")}
                onBlur={() => setFocusedField(null)}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Rent Setup</Text>
          <View style={styles.card}>
            <View style={styles.field}>
              <DateField
                value={startDate}
                onChange={setStartDate}
                label="Start Date *"
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.field}>
              <View style={styles.toggleRow}>
                <Text style={styles.fieldLabel}>End Date</Text>
                <TouchableOpacity
                  style={[styles.toggle, hasEndDate && styles.toggleOn]}
                  onPress={() => setHasEndDate(!hasEndDate)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.toggleThumb, hasEndDate && styles.toggleThumbOn]} />
                </TouchableOpacity>
              </View>
              {hasEndDate && (
                <View style={{ marginTop: 8 }}>
                  <DateField
                    value={endDate}
                    onChange={setEndDate}
                  />
                </View>
              )}
            </View>
            <View style={styles.divider} />
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Rent Cycle *</Text>
              <View style={styles.chipRow}>
                {CYCLE_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt.value}
                    style={[styles.chip, cycle === opt.value && styles.chipActive]}
                    onPress={() => setCycle(opt.value)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.chipText, cycle === opt.value && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            {cycle === "custom" && (
              <>
                <View style={styles.divider} />
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Every N Days *</Text>
                  <TextInput
                    style={[styles.input, focusedField === "customDays" && styles.inputActive]}
                    value={customDays}
                    onChangeText={setCustomDays}
                    keyboardType="number-pad"
                    placeholder="e.g. 14"
                    placeholderTextColor={COLORS.textTertiary}
                    onFocus={() => setFocusedField("customDays")}
                    onBlur={() => setFocusedField(null)}
                  />
                </View>
              </>
            )}
            <View style={styles.divider} />
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Rent Amount (£)</Text>
              <TextInput
                style={[styles.input, focusedField === "amount" && styles.inputActive]}
                value={rentAmount}
                onChangeText={setRentAmount}
                keyboardType="decimal-pad"
                placeholder="e.g. 650"
                placeholderTextColor={COLORS.textTertiary}
                onFocus={() => setFocusedField("amount")}
                onBlur={() => setFocusedField(null)}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Reminders</Text>
          <View style={styles.card}>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Remind me *</Text>
              <View style={styles.chipRow}>
                {OFFSET_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.reminderChip,
                      reminderOffsets.includes(opt.value) && styles.reminderChipActive,
                    ]}
                    onPress={() => toggleOffset(opt.value)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.reminderChipText,
                        reminderOffsets.includes(opt.value) && styles.reminderChipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Notes</Text>
          <View style={styles.card}>
            <View style={styles.field}>
              <TextInput
                style={[styles.input, styles.textArea, focusedField === "notes" && styles.inputActive]}
                value={notes}
                onChangeText={setNotes}
                placeholder="Optional notes about this tenant..."
                placeholderTextColor={COLORS.textTertiary}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                onFocus={() => setFocusedField("notes")}
                onBlur={() => setFocusedField(null)}
              />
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
          <Text style={styles.saveBtnText}>{saving ? "Saving..." : "Save Changes"}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete} activeOpacity={0.7}>
          <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
          <Text style={styles.deleteBtnText}>Delete Tenant</Text>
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
  markPaidBlock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surface,
    marginHorizontal: 16,
    marginTop: 20,
    padding: 16,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.primary + "40",
  },
  markPaidLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  markPaidIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  markPaidTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.primary,
  },
  markPaidSub: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
    opacity: 0.7,
    marginTop: 1,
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
  textArea: {
    minHeight: 80,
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
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.white,
  },
  reminderChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  reminderChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  reminderChipText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  reminderChipTextActive: {
    color: COLORS.white,
    fontWeight: "700",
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
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
    marginTop: 12,
    marginHorizontal: 20,
    borderRadius: 12,
    backgroundColor: COLORS.redBg,
    borderWidth: 2,
    borderColor: COLORS.redBg,
  },
  deleteBtnText: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: "700",
  },
  spacer: {
    height: 60,
  },
});
