import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../../src/context";
import { Todo } from "../../src/types";
import { parseDate, formatDate } from "../../src/dateUtils";
import { COLORS, CATEGORY_COLORS, CATEGORY_BG_COLORS } from "../../src/constants";
import { useMemo, useState } from "react";
import ConfirmDialog from "../../src/components/ConfirmDialog";

export default function TodoListScreen() {
  const { state, toggleTodoDone, deleteTodo } = useApp();
  const [deleteTarget, setDeleteTarget] = useState<Todo | null>(null);
  const insets = useSafeAreaInsets();

  const sortedTodos = useMemo(() => {
    const withDates = state.todos.filter((t): t is Todo & { dueDate: string } => !t.done && !!t.dueDate);
    const withoutDates = state.todos.filter((t) => !t.done && !t.dueDate);
    const completed = state.todos.filter((t) => t.done);

    withDates.sort((a, b) => parseDate(a.dueDate).getTime() - parseDate(b.dueDate).getTime());
    withoutDates.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    completed.sort((a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime());

    return [...withDates, ...withoutDates, ...completed];
  }, [state.todos]);

  const handleDelete = (todo: Todo) => {
    setDeleteTarget(todo);
  };

  const handleOpen = (todo: Todo) => {
    router.push(`/todo/${todo.id}`);
  };

  const activeCount = state.todos.filter((t) => !t.done).length;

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
              <Text style={styles.title}>To-Do</Text>
              <Text style={styles.subtitle}>
                {state.todos.length === 0
                  ? "No tasks yet"
                  : `${activeCount} active · ${state.todos.length - activeCount} done`}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.fab}
              onPress={() => router.push("/todo/new")}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={24} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </View>

        {state.todos.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIconBox}>
              <Ionicons name="checkbox-outline" size={36} color={COLORS.white} />
            </View>
            <Text style={styles.emptyTitle}>Nothing on your list</Text>
            <Text style={styles.emptyText}>
              Add a task to keep track of repairs, inspections, and more.
            </Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => router.push("/todo/new")}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={18} color={COLORS.white} />
              <Text style={styles.emptyBtnText}>Add Task</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={sortedTodos}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <TodoRow todo={item} onToggle={toggleTodoDone} onDelete={handleDelete} onOpen={handleOpen} />
            )}
          />
        )}
      </View>

      <ConfirmDialog
        visible={deleteTarget != null}
        title="Delete Task"
        message={`Delete "${deleteTarget?.title}"?`}
        onConfirm={() => {
          if (deleteTarget) deleteTodo(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}

function TodoRow({
  todo,
  onToggle,
  onDelete,
  onOpen,
}: {
  todo: Todo;
  onToggle: (t: Todo) => void;
  onDelete: (t: Todo) => void;
  onOpen: (t: Todo) => void;
}) {
  const categoryColor = (todo.category && CATEGORY_COLORS[todo.category]) || COLORS.textTertiary;
  const categoryBg = (todo.category && CATEGORY_BG_COLORS[todo.category]) || COLORS.surfaceAlt;

  return (
    <TouchableOpacity
      style={[styles.row, todo.done && styles.rowDone]}
      onPress={() => onOpen(todo)}
      onLongPress={() => onDelete(todo)}
      activeOpacity={0.7}
    >
      <TouchableOpacity
        style={[styles.checkbox, todo.done && styles.checkboxDone]}
        onPress={() => onToggle(todo)}
        activeOpacity={0.7}
      >
        {todo.done ? (
          <Ionicons name="checkmark" size={16} color={COLORS.white} />
        ) : null}
      </TouchableOpacity>

      <View style={styles.rowContent}>
        <Text style={[styles.rowTitle, todo.done && styles.rowTitleDone]} numberOfLines={1}>
          {todo.title}
        </Text>
        <View style={styles.rowMeta}>
          {todo.category && (
            <View style={[styles.catTag, { backgroundColor: categoryBg }]}>
              <View style={[styles.catDot, { backgroundColor: categoryColor }]} />
              <Text style={[styles.catText, { color: categoryColor }]}>{todo.category}</Text>
            </View>
          )}
          {todo.dueDate && (
            <View style={styles.dateGroup}>
              <Ionicons
                name="calendar-outline"
                size={12}
                color={todo.done ? COLORS.textTertiary : COLORS.textSecondary}
              />
              <Text style={[styles.rowDate, todo.done && styles.rowDateDone]}>
                {formatDate(parseDate(todo.dueDate))}
              </Text>
            </View>
          )}
        </View>
      </View>

      <TouchableOpacity
        style={styles.trashBtn}
        onPress={() => onDelete(todo)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
      </TouchableOpacity>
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
    gap: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    gap: 14,
    borderWidth: 2,
    borderColor: COLORS.borderLight,
  },
  rowDone: {
    opacity: 0.5,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2.5,
    borderColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxDone: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  rowContent: {
    flex: 1,
    gap: 6,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
  },
  rowTitleDone: {
    textDecorationLine: "line-through",
    color: COLORS.textTertiary,
  },
  rowMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  catTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  catDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  catText: {
    fontSize: 12,
    fontWeight: "700",
  },
  dateGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  rowDate: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  rowDateDone: {
    color: COLORS.textTertiary,
  },
  trashBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.redBg,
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
