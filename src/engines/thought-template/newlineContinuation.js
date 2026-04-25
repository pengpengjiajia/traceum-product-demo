const CONTINUATION_PATTERNS = [
  { regex: /^(\s*)- \[ \] $/, next: null },
  { regex: /^(\s*)- \[[ x]\] (.+)/, next: (match) => `${match[1]}- [ ] ` },
  { regex: /^(\s*)- $/, next: null },
  { regex: /^(\s*)- (.+)/, next: (match) => `${match[1]}- ` },
  { regex: /^(\s*)(\d+)\. $/, next: null },
  {
    regex: /^(\s*)(\d+)\. (.+)/,
    next: (match) => `${match[1]}${parseInt(match[2], 10) + 1}. `,
  },
  { regex: /^(\s*)> $/, next: null },
  { regex: /^(\s*)> (.+)/, next: (match) => `${match[1]}> ` },
];

const unchanged = (text) => ({
  text,
  selection: null,
  changed: false,
});

function resolveInsertedNewlinePosition(oldText, nextText, selectionBefore) {
  if (selectionBefore?.start === selectionBefore?.end) {
    const cursor = selectionBefore.start;
    if (
      cursor >= 0 &&
      cursor <= oldText.length &&
      nextText ===
        `${oldText.substring(0, cursor)}\n${oldText.substring(cursor)}`
    ) {
      return cursor;
    }
  }

  let diffPos = -1;
  for (let i = 0; i < nextText.length; i += 1) {
    if (i >= oldText.length || nextText[i] !== oldText[i]) {
      diffPos = i;
      break;
    }
  }

  if (diffPos < 0 || nextText[diffPos] !== "\n") {
    return -1;
  }

  if (nextText.substring(diffPos + 1) !== oldText.substring(diffPos)) {
    return -1;
  }

  return diffPos;
}

export function resolveMarkdownNewlineEdit(
  oldText = "",
  nextText = "",
  selectionBefore = null,
) {
  if (nextText.length !== oldText.length + 1) {
    return unchanged(nextText);
  }

  const diffPos = resolveInsertedNewlinePosition(oldText, nextText, selectionBefore);
  if (diffPos < 0) {
    return unchanged(nextText);
  }

  const lineStart = nextText.lastIndexOf("\n", diffPos - 1) + 1;
  const prevLine = nextText.substring(lineStart, diffPos);

  for (const { regex, next } of CONTINUATION_PATTERNS) {
    const match = prevLine.match(regex);
    if (!match) continue;

    if (next === null) {
      const text = nextText.substring(0, lineStart) + nextText.substring(diffPos + 1);
      return {
        text,
        selection: { start: lineStart, end: lineStart },
        changed: true,
      };
    }

    const prefix = next(match);
    const text =
      nextText.substring(0, diffPos + 1) +
      prefix +
      nextText.substring(diffPos + 1);
    const cursor = diffPos + 1 + prefix.length;

    return {
      text,
      selection: { start: cursor, end: cursor },
      changed: true,
    };
  }

  return unchanged(nextText);
}
