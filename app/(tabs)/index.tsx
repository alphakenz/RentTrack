import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../../src/context";
import { Tenant } from "../../src/types";
import { formatDate, parseDate, getUrgency, daysUntil } from "../../src/dateUtils";
import { COLORS } from "../../src/constants";
import { useMemo, useState } from "react";
import ConfirmDialog from "../../src/components/ConfirmDialog";

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

const URGENCY_CONFIG = {
  red: {
    accent: COLORS.red,
    bg: COLORS.redBg,
    dot: COLORS.red,
    label: "Overdue",
    icon: "alert-circle" as const,
  },
  amber: {
    accent: COLORS.amber,
    bg: COLORS.amberBg,
    dot: COLORS.amber,
    label: "Due soon",
    icon: "time-outline" as const,
  },
  green: {
    accent: COLORS.green,
    bg: COLORS.greenBg,
    dot: COLORS.green,
    label: "On track",
    icon: "checkmark-circle-outline" as const,
  },
};

function safeDateSort(a: string, b: string): number {
  const aTime = parseDate(a).getTime();
  const bTime = parseDate(b).getTime();
  if (isNaN(aTime)) return 1;
  if (isNaN(bTime)) return -1;
  return aTime - bTime;
}

export default function TenantListScreen() {
  const { state, deleteTenant } = useApp();
  const [deleteTarget, setDeleteTarget] = useState<Tenant | null>(null);
  const insets = useSafeAreaInsets();

  const sortedTenants = useMemo(() => {
    const overdue: Tenant[] = [];
    const upcoming: Tenant[] = [];
    let overdueCount = 0;

    for (const t of state.tenants) {
      if (daysUntil(t.nextDueDate) < 0) {
        overdue.push(t);
        overdueCount++;
      } else {
        upcoming.push(t);
      }
    }

    overdue.sort((a, b) => safeDateSort(a.nextDueDate, b.nextDueDate));
    upcoming.sort((a, b) => safeDateSort(a.nextDueDate, b.nextDueDate));

    return { list: [...overdue, ...upcoming], overdueCount };
  }, [state.tenants]);

  const handleDeleteTenant = (tenant: Tenant) => {
    setDeleteTarget(tenant);
  };

  if (!state.loaded) {
    return (
      <View style={[styles.container, styles.loadingWrap]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <>
      <View style={styles.container}>
        <View style={[styles.headerBlock, { paddingTop: insets.top + 16 }]}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.title}>Rent</Text>
              <Text style={styles.subtitle}>
                {state.tenants.length === 0
                  ? "No tenants yet"
                  : `${state.tenants.length} tenant${state.tenants.length === 1 ? "" : "s"}${sortedTenants.overdueCount > 0 ? ` · ${sortedTenants.overdueCount} overdue` : ""}`}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.fab}
              onPress={() => router.push("/tenant/new")}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={24} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </View>

        {state.tenants.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIconBox}>
              <Ionicons name="home-outline" size={36} color={COLORS.white} />
            </View>
            <Text style={styles.emptyTitle}>No tenants yet</Text>
            <Text style={styles.emptyText}>
              Add your first tenant to start tracking rent and getting reminders.
            </Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => router.push("/tenant/new")}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={18} color={COLORS.white} />
              <Text style={styles.emptyBtnText}>Add Tenant</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={sortedTenants.list}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <TenantCard tenant={item} onDelete={handleDeleteTenant} />
            )}
          />
        )}
      </View>

      <ConfirmDialog
        visible={deleteTarget != null}
        title="Delete Tenant"
        message={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        onConfirm={() => {
          if (deleteTarget) deleteTenant(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}

function TenantCard({ tenant, onDelete }: { tenant: Tenant; onDelete: (t: Tenant) => void }) {
  const urgency = getUrgency(tenant.nextDueDate);
  const diffDays = daysUntil(tenant.nextDueDate);
  const dueDate = parseDate(tenant.nextDueDate);
  const config = URGENCY_CONFIG[urgency];

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/tenant/${tenant.id}`)}
      onLongPress={() => onDelete(tenant)}
      activeOpacity={0.7}
    >
      <View style={[styles.cardAccent, { backgroundColor: config.accent }]} />
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <View style={[styles.avatarBox, { backgroundColor: config.bg }]}>
            <Text style={[styles.avatarText, { color: config.accent }]}>
              {getInitials(tenant.name)}
            </Text>
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.cardName} numberOfLines={1}>
              {tenant.name}
            </Text>
            {tenant.propertyLabel && (
              <View style={styles.cardPropRow}>
                <Ionicons name="location-outline" size={12} color={COLORS.textTertiary} />
                <Text style={styles.cardProperty} numberOfLines={1}>
                  {tenant.propertyLabel}
                </Text>
              </View>
            )}
          </View>
          {tenant.rentAmount != null && (
            <View style={styles.amountBlock}>
              <Text style={styles.amountText}>£{tenant.rentAmount}</Text>
            </View>
          )}
        </View>
        <View style={styles.cardDivider} />
        <View style={styles.cardBottom}>
          <View style={styles.dueGroup}>
            <Ionicons name={config.icon} size={16} color={config.accent} />
            <Text style={[styles.dueText, { color: config.accent }]}>
              {diffDays < 0
                ? `Overdue ${Math.abs(diffDays)}d`
                : diffDays === 0
                  ? "Due today"
                  : formatDate(dueDate)}
            </Text>
          </View>
          <View style={styles.cardBottomRight}>
            <View style={[styles.tag, { backgroundColor: config.bg }]}>
              <View style={[styles.tagDot, { backgroundColor: config.dot }]} />
              <Text style={[styles.tagText, { color: config.accent }]}>{config.label}</Text>
            </View>
            <TouchableOpacity
              style={styles.cardTrash}
              onPress={() => onDelete(tenant)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="trash-outline" size={15} color={COLORS.danger} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerBlock: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.borderLight,
    paddingBottom: 16,
    paddingHorizontal: 20,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: COLORS.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textSecondary,
    marginTop: 2,
    letterSpacing: 0.2,
  },
  fab: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  list: {
    padding: 16,
    paddingBottom: 24,
    gap: 12,
  },
  card: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: COLORS.borderLight,
  },
  cardAccent: {
    width: 5,
  },
  cardBody: {
    flex: 1,
    padding: 16,
    gap: 0,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 16,
    fontWeight: "800",
  },
  cardInfo: {
    flex: 1,
    gap: 3,
  },
  cardName: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.text,
  },
  cardPropRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  cardProperty: {
    fontSize: 13,
    fontWeight: "500",
    color: COLORS.textSecondary,
  },
  amountBlock: {
    backgroundColor: COLORS.primaryGhost,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.borderLight,
  },
  amountText: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.primary,
  },
  cardDivider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: 12,
  },
  cardBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dueGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dueText: {
    fontSize: 14,
    fontWeight: "700",
  },
  cardBottomRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  cardTrash: {
    width: 30,
    height: 30,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  tagDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  tagText: {
    fontSize: 12,
    fontWeight: "700",
  },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
    gap: 10,
  },
  emptyIconBox: {
    width: 72,
    height: 72,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: "500",
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    maxWidth: 280,
  },
  emptyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 12,
  },
  emptyBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "700",
  },
  loadingWrap: {
    justifyContent: "center",
    alignItems: "center",
  },
});
