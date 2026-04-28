const MENTION_BOUNDARY_CHARS = new Set([
  ",",
  ".",
  ";",
  ":",
  "!",
  "?",
  "，",
  "。",
  "；",
  "：",
  "！",
  "？",
  "、",
  "(",
  ")",
  "[",
  "]",
  "{",
  "}",
  "（",
  "）",
  "【",
  "】",
  "《",
  "》",
  "<",
  ">",
  "\"",
  "'",
  "“",
  "”",
  "‘",
  "’",
]);

export const isMentionBoundaryChar = (char?: string): boolean =>
  !char || /\s/.test(char) || MENTION_BOUNDARY_CHARS.has(char);

export const normalizeMentionTitle = (value: unknown): string => {
  const source = String(value || "");
  let start = 0;
  let end = source.length;

  while (start < end && isMentionBoundaryChar(source[start])) {
    start += 1;
  }
  while (end > start && isMentionBoundaryChar(source[end - 1])) {
    end -= 1;
  }

  return source.slice(start, end).trim();
};

export const extractMentionTitles = (content: unknown): string[] => {
  const source = String(content || "");
  const titles: string[] = [];
  const seen = new Set<string>();

  const pushTitle = (rawTitle: string) => {
    const title = normalizeMentionTitle(rawTitle);
    const key = title.toLowerCase();
    if (!title || seen.has(key)) return;
    seen.add(key);
    titles.push(title);
  };

  for (let index = 0; index < source.length; index += 1) {
    if (source[index] !== "@") continue;
    if (source[index + 1] === "@") continue;

    if (source.startsWith("@[[", index)) {
      const end = source.indexOf("]]", index + 3);
      if (end > index + 3) {
        pushTitle(source.slice(index + 3, end));
        index = end + 1;
        continue;
      }
    }

    if (source.startsWith("@[", index)) {
      const end = source.indexOf("]", index + 2);
      if (end > index + 2) {
        pushTitle(source.slice(index + 2, end));
        index = end;
        continue;
      }
    }

    let end = index + 1;
    while (
      end < source.length &&
      source[end] !== "@" &&
      !isMentionBoundaryChar(source[end])
    ) {
      end += 1;
    }

    if (end > index + 1) {
      pushTitle(source.slice(index + 1, end));
      index = end - 1;
    }
  }

  return titles;
};
