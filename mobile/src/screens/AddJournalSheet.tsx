import { useEffect, useState } from "react";
import { CheckCircle } from "phosphor-react-native";
import { Pressable, StyleSheet, View } from "react-native";
import type { EmotionLabel, GoalLogOut, GoalOut } from "../api";
import { AppText, Button, ErrorText, Field, FieldLabel, Segmented, Sheet } from "../components/ui";
import { EMOTION_OPTIONS } from "../lib/format";
import { useAppState } from "../state/AppState";
import { fonts, radius, useTheme } from "../theme";

type Meaning = "yes" | "unsure" | "no";

const MEANING_TO_SOULFUL: Record<Meaning, boolean | null> = { yes: true, unsure: null, no: false };

/**
 * Screen 6: Add journal entry. A reflection is "how did it go this time";
 * it never completes the task. Completing is its own control (the status
 * circle on Today, Mark complete in the task journal), which then opens this
 * sheet with `justCompleted` so the reflection can be skipped.
 */
export function AddJournalSheet({
  goal,
  justCompleted = false,
  onClose,
  onSaved,
}: {
  goal: GoalOut | null;
  justCompleted?: boolean;
  onClose: () => void;
  onSaved?: (log: GoalLogOut) => void;
}) {
  const { colors } = useTheme();
  const { addReflection, loading, error, setError } = useAppState();
  const [reflection, setReflection] = useState("");
  const [emotion, setEmotion] = useState<EmotionLabel | null>(null);
  const [meaningful, setMeaningful] = useState<Meaning>("yes");

  useEffect(() => {
    if (!goal) return;
    setError("");
    setReflection("");
    setEmotion(null);
    setMeaningful("yes");
  }, [goal, setError]);

  async function save() {
    if (!goal) return;
    const log = await addReflection(goal, {
      reflection,
      soulful: MEANING_TO_SOULFUL[meaningful],
      emotionLabel: emotion,
    });
    if (log) {
      onSaved?.(log);
      onClose();
    }
  }

  return (
    <Sheet
      visible={goal !== null}
      onClose={onClose}
      title={justCompleted ? "Want to reflect on it?" : "Add journal entry"}
      subtitle={goal?.title}
      footer={
        <>
          {justCompleted ? <Button label="Skip" variant="secondary" onPress={onClose} style={styles.flex} /> : null}
          <Button label="Save entry" onPress={save} loading={loading} disabled={!reflection.trim()} style={styles.flex} />
        </>
      }
    >
      {justCompleted ? (
        <View style={styles.doneBanner}>
          <CheckCircle size={20} color={colors.low} weight="fill" />
          <AppText variant="label" color={colors.low}>
            Marked complete
          </AppText>
        </View>
      ) : null}
      <Field
        journal
        multiline
        value={reflection}
        onChangeText={setReflection}
        placeholder="Add the latest detail, obstacle, decision, or reflection..."
        style={styles.textarea}
        accessibilityLabel="Journal entry"
      />

      <FieldLabel>How did this feel?</FieldLabel>
      <View style={styles.chips}>
        {EMOTION_OPTIONS.map((option) => {
          const selected = option.value === emotion;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setEmotion(selected ? null : option.value)}
              style={[
                styles.chip,
                { borderColor: selected ? colors.accent : colors.line, backgroundColor: selected ? colors.accentSoft : colors.raised },
              ]}
            >
              <AppText variant="label" color={selected ? colors.accentText : colors.muted} style={selected && styles.bold}>
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <FieldLabel>Does this still feel meaningful?</FieldLabel>
      <Segmented
        options={[
          { label: "Yes", value: "yes" },
          { label: "Unsure", value: "unsure" },
          { label: "No", value: "no" },
        ]}
        value={meaningful}
        onChange={setMeaningful}
      />

      <ErrorText>{error}</ErrorText>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontFamily: fonts.semibold },
  textarea: { minHeight: 150 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: radius.full, borderWidth: 1, justifyContent: "center" },
  doneBanner: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
});
