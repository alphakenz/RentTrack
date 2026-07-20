import { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Platform, StyleSheet } from "react-native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../constants";
import { toISODate } from "../dateUtils";

interface DateFieldProps {
  value: Date;
  onChange: (date: Date) => void;
  label?: string;
}

function parseISODate(str: string): Date | null {
  const match = str.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const d = new Date(parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]));
  return isNaN(d.getTime()) ? null : d;
}

export default function DateField({ value, onChange, label }: DateFieldProps) {
  const [show, setShow] = useState(false);
  const [inputText, setInputText] = useState(() => toISODate(value));
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) {
      setInputText(toISODate(value));
    }
    initializedRef.current = true;
  }, [value]);

  const commitText = (text: string) => {
    const parsed = parseISODate(text);
    if (parsed) {
      onChange(parsed);
      setInputText(toISODate(parsed));
    } else {
      setInputText(toISODate(value));
    }
  };

  const handleNativeChange = (_event: DateTimePickerEvent, selectedDate?: Date) => {
    setShow(false);
    if (selectedDate) {
      onChange(selectedDate);
      setInputText(toISODate(selectedDate));
    }
  };

  const handleTextChange = (text: string) => {
    setInputText(text);
    if (Platform.OS === "web") {
      const parsed = parseISODate(text);
      if (parsed) {
        onChange(parsed);
      }
    }
  };

  const isWeb = Platform.OS === "web";

  return (
    <View style={styles.wrap}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={handleTextChange}
          onBlur={() => commitText(inputText)}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={COLORS.textTertiary}
          {...(isWeb ? { type: "date" as const } : { keyboardType: "numbers-and-punctuation" as const })}
        />
        {!isWeb && (
          <TouchableOpacity
            style={styles.button}
            onPress={() => setShow(true)}
            activeOpacity={0.7}
            accessibilityLabel={label ? `Pick ${label}` : "Pick date"}
            accessibilityHint="Opens date picker"
          >
            <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        )}
      </View>
      {show && !isWeb && (
        <>
          <DateTimePicker
            value={value}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={handleNativeChange}
          />
          {Platform.OS === "ios" && (
            <TouchableOpacity style={styles.doneBtn} onPress={() => setShow(false)} activeOpacity={0.7}>
              <Text style={styles.doneText}>Done</Text>
            </TouchableOpacity>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.text,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    fontWeight: "500",
    color: COLORS.text,
    borderWidth: 2,
    borderColor: COLORS.borderLight,
  },
  button: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: COLORS.primaryGhost,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.borderLight,
  },
  doneBtn: {
    alignSelf: "center",
    paddingVertical: 8,
    paddingHorizontal: 24,
  },
  doneText: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.primary,
  },
});
