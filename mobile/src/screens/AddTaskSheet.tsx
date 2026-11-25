import DateTimePicker from "@react-native-community/datetimepicker";
import { CalendarBlank, Clock } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, View } from "react-native";
import type { GoalOut, Priority } from "../api";
import { AppText, Button, ErrorText, Field, FieldLabel, Sheet } from "../components/ui";
import { DEFAULT_TASK_ICON, PRIORITIES, PRIORITY_META, TASK_ICONS, TASK_ICON_KEYS, taskIconKey } from "../icons";
import {
  formatDateInput,
  formatScheduledFor,
  formatTimeInput,
  getTaskScheduledDate,
  getTaskScheduledTime,
  parseDateInput,
  parseTimeInput,
} from "../lib/format";
import { useAppState } from "../state/AppState";
import { fonts, hitTarget, radius, useTheme } from "../theme";

/** Screen 4: Add action item. Also edits an existing task when `goal` is set. */
export function AddTaskSheet({
  visible,
  onClose,
  goal,
  presetDate,
  onSaved,
  onDeleted,
}: {
  visible: boolean;
  onClose: () => void;
  goal?: GoalOut | null;
  /** YYYY-MM-DD, used by "Add to this day". */
  presetDate?: string;
  onSaved?: (goal: GoalOut) => void;
  onDeleted?: () => void;
}) {
  const { colors, name } = useTheme();
  const { createGoal, updateGoal, deleteGoal, loading, error, setError } = useAppState();
  const [title, setTitle] = useState("");
  const [icon, setIcon] = useState(DEFAULT_TASK_ICON);
  const [notes, setNotes] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");
  const [picker, setPicker] = useState<"date" | "time" | null>(null);
  // Once the person picks a time themselves, choosing another day keeps it.
  const [timeTouched, setTimeTouched] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setError("");
    setPicker(null);
    setTitle(goal?.title ?? "");
    setIcon(taskIconKey(goal?.emoji));
    setNotes(goal?.notes ?? "");
    setPriority(goal?.priority ?? "medium");
    setDate(goal ? getTaskScheduledDate(goal) : (presetDate ?? ""));
    setTime(goal ? getTaskScheduledTime(goal) : "09:00");
    setTimeTouched(Boolean(goal?.is_timed));
  }, [visible, goal, presetDate, setError]);

  const dayChoice = getDayChoice(date);

  function chooseDay(choice: DayChoice) {
    if (choice === "none") {
      setDate("");
      setPicker(null);
      return;
    }
    const day = new Date();
    if (choice === "tomorrow") day.setDate(day.getDate() + 1);
    if (choice === "other") {
      // Keep a day already picked; otherwise start two days out so it reads
      // as "another day" and the calendar opens near it.
      if (dayChoice === "other") return;
      day.setDate(day.getDate() + 2);
    }
    setDate(formatDateInput(day));
    if (!timeTouched) setTime(choice === "today" ? nextWholeHour() : "09:00");
    if (choice === "other" && Platform.OS !== "ios") setPicker("date");
  }

  async function save() {
    if (!title.trim()) return;
    const data = {
      title: title.trim(),
      emoji: icon,
      notes: notes.trim() || null,
      is_timed: Boolean(date),
      scheduled_for: date ? formatScheduledFor(date, time) : null,
      priority,
    };
    const saved = goal ? await updateGoal(goal, data) : await createGoal(data);
    if (saved) {
      onSaved?.(saved);
      onClose();
    }
  }

  function confirmDelete() {
    if (!goal) return;
    Alert.alert("Delete this task?", "Its journal entries will be deleted too.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          if (await deleteGoal(goal)) {
            onClose();
            onDeleted?.();
          }
        },
      },
    ]);
  }

  const pickerProps = {
    themeVariant: name === "night" ? ("dark" as const) : ("light" as const),
    accentColor: colors.accent,
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={goal ? "Edit Action Item" : "Add Action Item"}
      subtitle={goal ? "Update or remove this action item." : "Capture a task or moment you want to revisit."}
      footer={
        <View style={styles.footer}>
          <Button
            label={goal ? "Save changes" : "Add action item"}
            onPress={save}
            loading={loading}
            disabled={!title.trim()}
          />
          {goal ? <Button label="Delete task" variant="destructive" onPress={confirmDelete} disabled={loading} /> : null}
        </View>
      }
    >
      <FieldLabel>Task title</FieldLabel>
      <Field value={title} onChangeText={setTitle} placeholder="Task title" returnKeyType="done" />

      <FieldLabel>When</FieldLabel>
      <View style={styles.dayRow} accessibilityRole="radiogroup">
        {DAY_CHOICES.map((choice) => {
          const selected = choice.value === dayChoice;
          return (
            <Pressable
              key={choice.value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => chooseDay(choice.value)}
              style={[
                styles.dayChip,
                { backgroundColor: selected ? colors.accentSoft : colors.raised, borderColor: selected ? colors.accent : colors.line },
              ]}
            >
              <AppText variant="label" color={selected ? colors.accentText : colors.muted} style={selected && styles.bold}>
                {choice.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {date ? (
        Platform.OS === "ios" ? (
          // Compact native pickers open their calendar / wheel in place, so
          // nothing appears at the bottom of the form.
          <View style={styles.dateRow}>
            <View style={styles.flex}>
              <AppText variant="meta" style={styles.pickerLabel}>
                Date
              </AppText>
              <View style={[styles.whenRow, styles.noTopMargin, { backgroundColor: colors.raised, borderColor: colors.line }]}>
                <CalendarBlank size={18} color={colors.muted} />
                <DateTimePicker
                  {...pickerProps}
                  mode="date"
                  display="compact"
                  value={parseDateInput(date)}
                  onValueChange={(_, selected) => setDate(formatDateInput(selected))}
                  style={styles.compactPicker}
                />
              </View>
            </View>
            <View style={styles.flex}>
              <AppText variant="meta" style={styles.pickerLabel}>
                Reminder time
              </AppText>
              <View style={[styles.whenRow, styles.noTopMargin, { backgroundColor: colors.raised, borderColor: colors.line }]}>
                <Clock size={18} color={colors.muted} />
                <DateTimePicker
                  {...pickerProps}
                  mode="time"
                  display="compact"
                  value={parseTimeInput(time)}
                  onValueChange={(_, selected) => {
                    setTime(formatTimeInput(selected));
                    setTimeTouched(true);
                  }}
                  style={styles.compactPicker}
                />
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.dateRow}>
            <View style={styles.flex}>
              <PickerField
                icon="date"
                value={parseDateInput(date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                placeholder="Date"
                onPress={() => setPicker("date")}
              />
            </View>
            <View style={styles.flex}>
              <PickerField
                icon="time"
                value={parseTimeInput(time).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                placeholder="Time"
                onPress={() => setPicker("time")}
              />
            </View>
          </View>
        )
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => chooseDay("today")}
          style={({ pressed }) => [
            styles.whenRow,
            styles.addWhen,
            { borderColor: colors.lineStrong },
            pressed && styles.pressed,
          ]}
        >
          <Clock size={18} color={colors.accentText} />
          <AppText variant="label" color={colors.accentText} style={styles.bold}>
            Add a date and time
          </AppText>
        </Pressable>
      )}
      {Platform.OS !== "ios" && picker ? (
        // Android shows these as dialogs, so their place in the layout does not matter.
        <DateTimePicker
          {...pickerProps}
          mode={picker}
          value={picker === "date" ? parseDateInput(date) : parseTimeInput(time)}
          onDismiss={() => setPicker(null)}
          onValueChange={(_, selected) => {
            setPicker(null);
            if (picker === "date") setDate(formatDateInput(selected));
            else {
              setTime(formatTimeInput(selected));
              setTimeTouched(true);
            }
          }}
        />
      ) : null}

      <FieldLabel>Icon</FieldLabel>
      <View style={styles.iconGrid} accessibilityRole="radiogroup">
        {TASK_ICON_KEYS.map((key) => {
          const Glyph = TASK_ICONS[key];
          const selected = key === icon;
          return (
            <Pressable
              key={key}
              accessibilityRole="radio"
              accessibilityLabel={key}
              accessibilityState={{ selected }}
              onPress={() => setIcon(key)}
              style={[
                styles.iconTile,
                { backgroundColor: selected ? colors.accentSoft : colors.raised, borderColor: selected ? colors.accent : colors.line },
                selected && styles.iconTileSelected,
              ]}
            >
              <Glyph size={22} color={selected ? colors.accentText : colors.muted} weight={selected ? "fill" : "regular"} />
            </Pressable>
          );
        })}
      </View>

      <FieldLabel>Specific notes</FieldLabel>
      <Field value={notes} onChangeText={setNotes} placeholder="Specific notes" multiline />

      <FieldLabel>Priority</FieldLabel>
      <View style={styles.priorityRow} accessibilityRole="radiogroup">
        {PRIORITIES.map((value) => {
          const meta = PRIORITY_META[value];
          const selected = value === priority;
          const tone = colors[meta.color] as string;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => setPriority(value)}
              style={[
                styles.priorityOption,
                {
                  borderColor: selected ? tone : colors.line,
                  backgroundColor: selected ? (colors[meta.bg] as string) : colors.raised,
                },
              ]}
            >
              <meta.icon size={18} color={selected ? tone : colors.muted} weight={selected ? "fill" : "regular"} />
              <AppText variant="label" color={selected ? tone : colors.muted} style={selected && styles.bold}>
                {meta.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <ErrorText>{error}</ErrorText>
    </Sheet>
  );
}

type DayChoice = "none" | "today" | "tomorrow" | "other";

const DAY_CHOICES: Array<{ label: string; value: DayChoice }> = [
  { label: "No time", value: "none" },
  { label: "Today", value: "today" },
  { label: "Tomorrow", value: "tomorrow" },
  { label: "Other day", value: "other" },
];

function getDayChoice(date: string): DayChoice {
  if (!date) return "none";
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  if (date === formatDateInput(today)) return "today";
  if (date === formatDateInput(tomorrow)) return "tomorrow";
  return "other";
}

/** "HH:00" for the next full hour, so "Today" never defaults to a time already past. */
function nextWholeHour() {
  const hour = Math.min(new Date().getHours() + 1, 23);
  return `${String(hour).padStart(2, "0")}:00`;
}

function PickerField({
  icon,
  value,
  placeholder,
  onPress,
}: {
  icon: "date" | "time";
  value: string;
  placeholder: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const Glyph = icon === "date" ? CalendarBlank : Clock;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.pickerField, { backgroundColor: colors.raised, borderColor: colors.line }]}
    >
      <Glyph size={18} color={colors.muted} />
      <AppText variant="body" color={value ? colors.ink : colors.subtle} numberOfLines={1} style={styles.flex}>
        {value || placeholder}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontFamily: fonts.semibold },
  footer: { flex: 1, gap: 4 },
  iconGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  iconTile: {
    width: hitTarget,
    height: hitTarget,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  iconTileSelected: { borderWidth: 1.5 },
  priorityRow: { flexDirection: "row", gap: 8 },
  priorityOption: {
    flex: 1,
    minHeight: hitTarget,
    borderRadius: radius.control,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  dayRow: { flexDirection: "row", gap: 6 },
  dayChip: {
    flex: 1,
    minHeight: hitTarget,
    borderRadius: radius.control,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  whenRow: {
    marginTop: 10,
    minHeight: 52,
    borderRadius: radius.control,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  addWhen: { justifyContent: "center", borderStyle: "dashed" },
  pressed: { opacity: 0.7 },
  pickerLabel: { marginBottom: 6 },
  noTopMargin: { marginTop: 0 },
  // Compact iOS pickers size themselves, but in a flex row they can collapse
  // to zero width; give them room explicitly.
  compactPicker: { minWidth: 100, flexShrink: 0 },
  dateRow: { flexDirection: "row", gap: 10, marginTop: 10 },
  pickerField: {
    minHeight: 52,
    borderRadius: radius.control,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
