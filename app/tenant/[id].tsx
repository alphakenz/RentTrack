import { useCallback, useEffect, useRef, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../../src/context";
import { RentCycle, Tenant } from "../../src/types";
import { COLORS, DEFAULT_REMINDER_OFFSETS } from "../../src/constants";
import { toISODate, parseDate, formatDate } from "../../src/dateUtils";
import DateField from "../../src/components/DateField";
import { formStyles } from "../../src/styles";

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
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    const t = state.tenants.find((t) => t.id === id);
    if (!t) return;
    initializedRef.current = true;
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

  const toggleOffset = useCallback((value: number) => {
    setReminderOffsets((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }, []);

  const validate = (): string | null => {
    if (!name.trim()) return "Tenant name is required";
    if (cycle === "custom") {
      const n = parseInt(customDays, 10);
      if (!n || n < 1 || n > 365) return "Custom cycle must be between 1 and 365 days";
    }
    if (rentAmount) {
      const n = parseFloat(rentAmount);
      if (isNaN(n) || n < 0) return "Rent amount must be a non-negative number";
    }
    if (reminderOffsets.length === 0) return "At least one reminder offset is required";
    if (hasEndDate && endDate.getTime() <= startDate.getTime()) return "End date must be after start date";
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
      setTenant(updated);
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

  if (!state.loaded) {
    return (
      <View style={[formStyles.flex, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!tenant) {
    return (
      <View style={[formStyles.flex, { justifyContent: "center", alignItems: "center", padding: 32 }]}>
        <Ionicons name="home-outline" size={48} color={COLORS.textTertiary} />
        <Text style={{ fontSize: 18, fontWeight: "700", color: COLORS.textSecondary, marginTop: 12 }}>
          Tenant not found
        </Text>
      </View>
    );
  }

  const nextDate = parseDate(tenant.nextDueDate);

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
          <Text style={formStyles.screenTitle}>Edit Tenant</Text>
          <Text style={formStyles.screenSub}>{tenant.name}</Text>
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

        <View style={formStyles.section}>
          <Text style={formStyles.sectionLabel}>Tenant Details</Text>
          <View style={formStyles.card}>
            <View style={formStyles.field}>
              <Text style={formStyles.fieldLabel}>Full Name *</Text>
              <TextInput
                style={[formStyles.input, focusedField === "name" && formStyles.inputActive]}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Susan Okafor"
                placeholderTextColor={COLORS.textTertiary}
                onFocus={() => setFocusedField("name")}
                onBlur={() => setFocusedField(null)}
              />
            </View>
            <View style={formStyles.divider} />
            <View style={formStyles.field}>
              <Text style={formStyles.fieldLabel}>Property / House</Text>
              <TextInput
                style={[formStyles.input, focusedField === "property" && formStyles.inputActive]}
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

        <View style={formStyles.section}>
          <Text style={formStyles.sectionLabel}>Rent Setup</Text>
          <View style={formStyles.card}>
            <View style={formStyles.field}>
              <DateField
                value={startDate}
                onChange={setStartDate}
                label="Start Date *"
              />
            </View>
            <View style={formStyles.divider} />
            <View style={formStyles.field}>
              <View style={formStyles.toggleRow}>
                <Text style={formStyles.fieldLabel}>End Date</Text>
                <TouchableOpacity
                  style={[formStyles.toggle, hasEndDate && formStyles.toggleOn]}
                  onPress={() => setHasEndDate(!hasEndDate)}
                  activeOpacity={0.7}
                >
                  <View style={[formStyles.toggleThumb, hasEndDate && formStyles.toggleThumbOn]} />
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
            <View style={formStyles.divider} />
            <View style={formStyles.field}>
              <Text style={formStyles.fieldLabel}>Rent Cycle *</Text>
              <View style={formStyles.chipRow}>
                {CYCLE_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt.value}
                    style={[formStyles.chip, cycle === opt.value && formStyles.chipActive]}
                    onPress={() => setCycle(opt.value)}
                    activeOpacity={0.7}
                  >
                    <Text style={[formStyles.chipText, cycle === opt.value && formStyles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            {cycle === "custom" && (
              <>
                <View style={formStyles.divider} />
                <View style={formStyles.field}>
                  <Text style={formStyles.fieldLabel}>Every N Days *</Text>
                  <TextInput
                    style={[formStyles.input, focusedField === "customDays" && formStyles.inputActive]}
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
            <View style={formStyles.divider} />
            <View style={formStyles.field}>
              <Text style={formStyles.fieldLabel}>Rent Amount (£)</Text>
              <TextInput
                style={[formStyles.input, focusedField === "amount" && formStyles.inputActive]}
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

        <View style={formStyles.section}>
          <Text style={formStyles.sectionLabel}>Reminders</Text>
          <View style={formStyles.card}>
            <View style={formStyles.field}>
              <Text style={formStyles.fieldLabel}>Remind me *</Text>
              <View style={formStyles.chipRow}>
                {OFFSET_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      formStyles.reminderChip,
                      reminderOffsets.includes(opt.value) && formStyles.reminderChipActive,
                    ]}
                    onPress={() => toggleOffset(opt.value)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        formStyles.reminderChipText,
                        reminderOffsets.includes(opt.value) && formStyles.reminderChipTextActive,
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

        <View style={formStyles.section}>
          <Text style={formStyles.sectionLabel}>Notes</Text>
          <View style={formStyles.card}>
            <View style={formStyles.field}>
              <TextInput
                style={[formStyles.input, formStyles.textArea, focusedField === "notes" && formStyles.inputActive]}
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
          style={[formStyles.saveBtn, saving && formStyles.savingBtn]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.8}
        >
          <Ionicons name="checkmark-circle" size={20} color={COLORS.white} />
          <Text style={formStyles.saveBtnText}>{saving ? "Saving..." : "Save Changes"}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete} activeOpacity={0.7}>
          <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
          <Text style={styles.deleteBtnText}>Delete Tenant</Text>
        </TouchableOpacity>

        <View style={formStyles.spacer} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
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
    borderColor: COLORS.primaryFaded,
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
});
