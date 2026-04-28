import {
  THOUGHT_UNCATEGORIZED_ID,
  insertThought,
  syncMentionLinks,
} from "@shared/database";

export const DEBOUNCE_MS = 1500;
export const DIARY_ACCESSORY_ID = "dayRecordDiaryAccessory";

export const buildThoughtTitleFromExcerpt = (text) => {
  const firstMeaningfulLine = (text || "")
    .split("\n")
    .map((line) => line.trim())
    .find(Boolean);

  if (!firstMeaningfulLine) return "摘录想法";

  const normalized = firstMeaningfulLine
    .replace(/^#{1,6}\s+/, "")
    .replace(/^[-*]\s+/, "")
    .replace(/^\d+\.\s+/, "")
    .replace(/^>\s+/, "")
    .replace(/\s+/g, " ")
    .trim();

  return (normalized || "摘录想法").slice(0, 40);
};

export const syncThoughtMentionsBestEffort = async (thoughtId, content) => {
  if (!thoughtId) return;

  try {
    await syncMentionLinks(thoughtId, "thought", content || "");
  } catch (error) {
    console.warn("DayRecordCard syncMentionLinks failed:", error);
  }
};

export const createDayRecordThought = async (text, selectedDate) => {
  const thoughtId = await insertThought(
    buildThoughtTitleFromExcerpt(text),
    text,
    selectedDate,
    [],
    "seed",
    "thought",
    THOUGHT_UNCATEGORIZED_ID,
  );
  await syncThoughtMentionsBestEffort(thoughtId, text);
  return thoughtId;
};
