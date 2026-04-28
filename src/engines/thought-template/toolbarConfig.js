export const HEADING_LEVELS = [
  { id: "h1", label: "H1", sublabel: "大标题", syntax: "# ", size: 17, weight: "600" },
  { id: "h2", label: "H2", sublabel: "中标题", syntax: "## ", size: 15, weight: "600" },
  { id: "h3", label: "H3", sublabel: "小标题", syntax: "### ", size: 13, weight: "500" },
];

export const GROUPS = [
  {
    id: "inline",
    items: [
      {
        id: "bold",
        label: "B",
        type: "wrap",
        syntax: "**",
        color: "#1C1C1E",
        fontWeight: "600",
        fontSize: 15,
      },
      {
        id: "italic",
        label: "I",
        type: "wrap",
        syntax: "*",
        color: "#48484A",
        fontWeight: "600",
        fontStyle: "italic",
        fontSize: 15,
      },
      {
        id: "strikethrough",
        label: "S",
        type: "wrap",
        syntax: "~~",
        color: "#8E8E93",
        fontWeight: "600",
        textDecorationLine: "line-through",
        fontSize: 15,
      },
    ],
  },
  {
    id: "lists",
    items: [
      {
        id: "unorderedList",
        icon: "list-outline",
        type: "prefix",
        syntax: "- ",
        color: "#8E8E93",
      },
      {
        id: "orderedList",
        label: "1.",
        type: "prefix",
        syntax: "1. ",
        color: "#8E8E93",
        fontWeight: "600",
        fontSize: 13,
      },
    ],
  },
  {
    id: "extras",
    items: [
      {
        id: "blockquote",
        icon: "chatbox-outline",
        type: "prefix",
        syntax: "> ",
        color: "#8E8E93",
      },
      {
        id: "code",
        icon: "code-slash-outline",
        type: "wrap",
        syntax: "`",
        color: "#3C3C43",
      },
      {
        id: "mention",
        label: "@",
        type: "insert",
        syntax: "@",
        color: "#416A9B",
        fontWeight: "600",
        fontSize: 15,
      },
      {
        id: "divider",
        icon: "remove-outline",
        type: "insert",
        syntax: "\n---\n",
        color: "#8E8E93",
      },
    ],
  },
];
