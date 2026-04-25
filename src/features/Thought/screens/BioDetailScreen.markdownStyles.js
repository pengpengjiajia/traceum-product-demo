import { StyleSheet, Dimensions } from "react-native";
import { READING } from "@shared/theme";
import { platformMonospaceFontFamily } from "@shared/platform/platformCapabilities";

const { width } = Dimensions.get("window");

const markdownStyles = StyleSheet.create({
  body: {
    fontSize: READING.body.fontSize,
    fontWeight: READING.body.fontWeight,
    lineHeight: READING.body.lineHeight,
    color: READING.body.color,
    letterSpacing: READING.body.letterSpacing,
  },
  heading1: {
    fontSize: READING.title.fontSize,
    lineHeight: READING.title.lineHeight,
    fontWeight: READING.title.fontWeight,
    color: READING.title.color,
    marginTop: 32,
    marginBottom: 14,
    letterSpacing: READING.title.letterSpacing,
  },
  heading2: {
    fontSize: READING.lead.fontSize,
    lineHeight: READING.lead.lineHeight,
    fontWeight: READING.lead.fontWeight,
    color: READING.lead.color,
    marginTop: 28,
    marginBottom: 12,
    letterSpacing: READING.lead.letterSpacing,
  },
  heading3: {
    fontSize: READING.signature.fontSize,
    lineHeight: READING.signature.lineHeight,
    fontWeight: READING.signature.fontWeight,
    color: READING.signature.color,
    marginTop: 24,
    marginBottom: 10,
    letterSpacing: READING.signature.letterSpacing,
  },
  strong: {
    fontWeight: "600",
    color: "#1C1C1E",
  },
  em: {
    fontStyle: "italic",
    color: "#48484A",
  },
  s: {
    textDecorationLine: "line-through",
    color: "#AEAEB2",
  },
  blockquote: {
    backgroundColor: "rgba(60,60,67,0.035)",
    borderLeftWidth: 3,
    borderLeftColor: "rgba(60,60,67,0.18)",
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginVertical: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(60,60,67,0.08)",
  },
  code_inline: {
    backgroundColor: "#F3F4F6",
    color: "#2C2C2E",
    fontSize: 13,
    fontFamily: platformMonospaceFontFamily,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(60,60,67,0.08)",
  },
  code_block: {
    backgroundColor: "#1F2024",
    padding: 16,
    borderRadius: 20,
    fontFamily: platformMonospaceFontFamily,
    fontSize: 13,
    lineHeight: 22,
    color: "#F3F4F6",
    marginVertical: 12,
  },
  fence: {
    backgroundColor: "#1F2024",
    padding: 16,
    borderRadius: 20,
    fontFamily: platformMonospaceFontFamily,
    fontSize: 13,
    lineHeight: 22,
    color: "#F3F4F6",
    marginVertical: 12,
  },
  list_item: {
    flexDirection: "row",
    marginVertical: 2,
    alignItems: "flex-start",
  },
  bullet_list: {
    marginVertical: 8,
  },
  bullet_list_icon: {
    fontSize: 15,
    lineHeight: 26,
    marginRight: 10,
    color: "#B0B7C3",
    fontWeight: "500",
  },
  ordered_list: {
    marginVertical: 8,
  },
  ordered_list_icon: {
    fontSize: 13,
    lineHeight: 26,
    marginRight: 10,
    color: "#8E8E93",
    fontWeight: "500",
  },
  hr: {
    backgroundColor: "#E5E7EB",
    height: 1,
    marginVertical: 24,
    borderRadius: 1,
  },
  link: {
    color: READING.linkColor,
    textDecorationLine: "none",
    fontWeight: "500",
  },
  paragraph: {
    marginTop: 0,
    marginBottom: 10,
  },
  image: {
    width: width - 40,
    height: 220,
    borderRadius: 20,
    marginVertical: 8,
  },
});

export default markdownStyles;
