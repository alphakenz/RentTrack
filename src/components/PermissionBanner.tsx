import { View, Text, TouchableOpacity, Linking, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../constants";

interface PermissionBannerProps {
  visible: boolean;
}

export default function PermissionBanner({ visible }: PermissionBannerProps) {
  if (!visible) return null;

  const handleOpenSettings = () => {
    Linking.openSettings();
  };

  return (
    <View style={styles.banner}>
      <View style={styles.content}>
        <View style={styles.iconBox}>
          <Ionicons name="notifications-off-outline" size={20} color={COLORS.amber} />
        </View>
        <View style={styles.textGroup}>
          <Text style={styles.title}>Notifications disabled</Text>
          <Text style={styles.message}>
            Reminders won't fire until you enable notification permission.
          </Text>
        </View>
        <TouchableOpacity style={styles.btn} onPress={handleOpenSettings} activeOpacity={0.7}>
          <Text style={styles.btnText}>Settings</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: COLORS.amberBg,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.amber,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
  },
  textGroup: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.amberDark,
  },
  message: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.amberDark,
    opacity: 0.8,
    lineHeight: 16,
  },
  btn: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.amber,
  },
  btnText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.amberDark,
  },
});
