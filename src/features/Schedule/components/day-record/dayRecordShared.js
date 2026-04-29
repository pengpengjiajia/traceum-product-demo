import { syncMentionLinks } from "@shared/database";

export const DEBOUNCE_MS = 1500;
export const DIARY_ACCESSORY_ID = "dayRecordDiaryAccessory";

export const syncThoughtMentionsBestEffort = async (thoughtId, content) => {
  if (!thoughtId) return;

  try {
    await syncMentionLinks(thoughtId, "thought", content || "");
  } catch (error) {
    console.warn("DayRecordCard syncMentionLinks failed:", error);
  }
};
