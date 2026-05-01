export function buildThoughtDocumentEditorConfig({
  initialMarkdown = "",
  placeholder = "",
  colors = {},
  reading = {},
  readOnly = false,
} = {}) {
  return {
    initialMarkdown,
    placeholder,
    colors: {
      text: colors.text || "#2C2C2E",
      muted: colors.muted || "#8E8E93",
      syntax: colors.syntax || "#B8BDC7",
      link: colors.link || "#416A9B",
      surface: colors.surface || "#FFFFFF",
      softSurface: colors.softSurface || "#F4F5F9",
      border: colors.border || "rgba(60,60,67,0.10)",
    },
    reading: {
      titleSize: reading.titleSize || 26,
      titleLineHeight: reading.titleLineHeight || 33,
      leadSize: reading.leadSize || 22,
      leadLineHeight: reading.leadLineHeight || 30,
      bodySize: reading.bodySize || 20,
      bodyLineHeight: reading.bodyLineHeight || 28,
      editorBodyLineHeight:
        reading.editorBodyLineHeight ||
        Math.max(
          24,
          Math.min(reading.bodyLineHeight || 28, (reading.bodySize || 20) + 6),
        ),
      bodyWeight: reading.bodyWeight || "500",
    },
    readOnly: !!readOnly,
  };
}
