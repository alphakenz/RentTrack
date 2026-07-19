import { useState, useRef } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, Platform,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../constants";
import { toISODate } from "../dateUtils";

interface DateFieldProps {
  value: Date;
  onChange: (date: Date) => void;
  label?: string;
}

export default function DateField({ value, onChange, label }: DateFieldProps) {
  const [show, setShow] = useState(false);
  const webInputRef = useRef<any>(null);

  const isIOS = Platform.OS === "ios";
  const isAndroid = Platform.OS === "android";
  const isWeb = Platform.OS === "web";

  const handleNativeChange = (_: any, selectedDate?: Date) => {
    if (isAndroid) {
      setShow(false);
    }
    if (selectedDate) {
      onChange(selectedDate);
    }
  };

  const handleDone = () => setShow(false);
  const handleCancel = () => setShow(false);

  const handleWebChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const d = new Date(e.target.value + "T00:00:00");
    if (!isNaN(d.getTime())) onChange(d);
  };

  if (isWeb) {
    return (
      <View>
        {label && <Text style={styles.fieldLabel}>{label}</Text>}
        <View style={styles.webDateWrap}>
          <View style={styles.dateInput} pointerEvents="none">
            <Ionicons name="calendar-outline" size={18} color={COLORS.primary} />
            <Text style={styles.dateText}>{toISODate(value)}</Text>
            <Ionicons name="chevron-down" size={16} color={COLORS.textTertiary} />
          </View>
          <input
            ref={webInputRef}
            type="date"
            value={toISODate(value)}
            onChange={handleWebChange}
            style={styles.webDateInput}
          />
        </View>
      </View>
    );
  }

  return (
    <View>
      {label && <Text style={styles.fieldLabel}>{label}</Text>}
      <TouchableOpacity
        style={styles.dateInput}
        onPress={() => setShow(true)}
        activeOpacity={0.7}
      >
        <Ionicons name="calendar-outline" size={18} color={COLORS.primary} />
        <Text style={styles.dateText}>{toISODate(value)}</Text>
        <Ionicons name="chevron-down" size={16} color={COLORS.textTertiary} />
      </TouchableOpacity>

      {show && isAndroid && (
        <DateTimePicker
          value={value}
          mode="date"
          display="default"
          onChange={handleNativeChange}
        />
      )}

      {show && isIOS && (
        <View style={styles.iosPickerWrap}>
          <View style={styles.iosPickerHeader}>
            <TouchableOpacity onPress={handleCancel}>
              <Text style={styles.iosPickerCancel}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDone}>
              <Text style={styles.iosPickerDone}>Done</Text>
            </TouchableOpacity>
          </View>
          <DateTimePicker
            value={value}
            mode="date"
            display="default"
            onChange={handleNativeChange}
            themeVariant="light"
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fieldLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 8,
  },
  dateInput: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 14,
    borderWidth: 2,
    borderColor: COLORS.borderLight,
  },
  dateText: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.text,
  },
  iosPickerWrap: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    overflow: "hidden",
    marginTop: 8,
    borderWidth: 2,
    borderColor: COLORS.borderLight,
  },
  iosPickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  webDateWrap: {
    position: "relative",
  },
  webDateInput: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    opacity: 0,
    cursor: "pointer",
  },
  iosPickerCancel: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  iosPickerDone: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.primary,
  },
});
