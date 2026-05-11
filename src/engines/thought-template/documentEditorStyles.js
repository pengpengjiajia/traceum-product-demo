export function buildDocumentEditorStyles(config) {
  return `
    :root {
      --text: ${config.colors.text};
      --muted: ${config.colors.muted};
      --syntax: ${config.colors.syntax};
      --link: ${config.colors.link};
      --surface: ${config.colors.surface};
      --soft-surface: ${config.colors.softSurface};
      --border: ${config.colors.border};
      --title-size: ${config.reading.titleSize}px;
      --title-line: ${config.reading.titleLineHeight}px;
      --lead-size: ${config.reading.leadSize}px;
      --lead-line: ${config.reading.leadLineHeight}px;
      --body-size: ${config.reading.bodySize}px;
      --body-line: ${config.reading.bodyLineHeight}px;
      --edit-body-line: ${config.reading.editorBodyLineHeight}px;
      --body-weight: ${config.reading.bodyWeight};
    }

    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      min-height: 100%;
      background: transparent;
      overflow: hidden;
      -webkit-text-size-adjust: 100%;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      color: var(--text);
    }

    #editor {
      position: relative;
      box-sizing: border-box;
      width: 100%;
      min-height: 180px;
      padding: 0 0 28px;
      outline: none;
      color: var(--text);
      font-size: var(--body-size);
      line-height: var(--edit-body-line);
      font-weight: var(--body-weight);
      letter-spacing: 0;
      word-break: break-word;
      overflow-wrap: anywhere;
      -webkit-user-select: text;
      user-select: text;
      caret-color: #2F6FED;
    }

    #editor.empty::before {
      content: attr(data-placeholder);
      position: absolute;
      left: 0;
      top: 0;
      color: #C7C7CC;
      pointer-events: none;
      font-size: var(--body-size);
      line-height: var(--edit-body-line);
      font-weight: var(--body-weight);
    }

    p, div, h1, h2, h3, h4, h5, h6, blockquote, pre, ul, ol, figure {
      box-sizing: border-box;
    }

    p, div {
      margin: 0 0 14px;
      min-height: var(--edit-body-line);
      font-size: var(--body-size);
      line-height: var(--edit-body-line);
      font-weight: var(--body-weight);
      letter-spacing: 0;
    }

    h1, h2, h3, h4, h5, h6 {
      position: relative;
      margin: 24px 0 12px;
      color: #111111;
      font-weight: 600;
      letter-spacing: 0;
    }

    h1 {
      font-size: var(--title-size);
      line-height: var(--title-line);
    }

    h2 {
      font-size: var(--lead-size);
      line-height: var(--lead-line);
    }

    h3 {
      font-size: var(--body-size);
      line-height: 27px;
      font-weight: 500;
    }

    h4 {
      font-size: var(--body-size);
      line-height: 24px;
      font-weight: 500;
    }

    h5 {
      font-size: calc(var(--body-size) - 1px);
      line-height: 22px;
      font-weight: 500;
    }

    h6 {
      font-size: calc(var(--body-size) - 2px);
      line-height: 22px;
      font-weight: 500;
      color: var(--muted);
    }

    .md-source-block {
      white-space: pre-wrap;
    }

    p.md-source-block-h1,
    li.md-source-block-h1 {
      font-size: var(--title-size);
      line-height: var(--title-line);
      font-weight: 600;
    }

    p.md-source-block-h2,
    li.md-source-block-h2 {
      font-size: var(--lead-size);
      line-height: var(--lead-line);
      font-weight: 600;
    }

    p.md-source-block-h3,
    li.md-source-block-h3 {
      font-size: var(--body-size);
      line-height: 27px;
      font-weight: 500;
    }

    p.md-source-block-h4,
    li.md-source-block-h4 {
      font-size: var(--body-size);
      line-height: 24px;
      font-weight: 500;
    }

    p.md-source-block-h5,
    li.md-source-block-h5 {
      font-size: calc(var(--body-size) - 1px);
      line-height: 22px;
      font-weight: 500;
    }

    p.md-source-block-h6,
    li.md-source-block-h6 {
      font-size: calc(var(--body-size) - 2px);
      line-height: 22px;
      font-weight: 500;
      color: var(--muted);
    }

    p.md-source-block-quote,
    li.md-source-block-quote {
      color: var(--syntax);
    }

    strong, b {
      font-weight: 600;
      color: #1C1C1E;
    }

    em, i {
      font-style: italic;
      color: #48484A;
      padding-right: 2px;
    }

    s, strike {
      color: #AEAEB2;
    }

    mark {
      border-radius: 4px;
      background: rgba(255, 214, 10, 0.30);
      color: inherit;
      padding: 1px 3px;
    }

    code {
      padding: 2px 6px;
      border-radius: 7px;
      background: #F3F4F6;
      color: #2C2C2E;
      font-size: 0.82em;
      font-family: "SF Mono", Menlo, Consolas, monospace;
    }

    pre {
      margin: 12px 0;
      padding: 14px;
      border-radius: 20px;
      background: #1F2024;
      color: #F3F4F6;
      white-space: pre-wrap;
      font: 13px/22px "SF Mono", Menlo, Consolas, monospace;
    }

    pre code {
      padding: 0;
      background: transparent;
      color: inherit;
      font: inherit;
    }

    blockquote {
      margin: 12px 0;
      padding: 12px 14px;
      border-left: 3px solid rgba(60,60,67,0.18);
      border-radius: 12px;
      background: rgba(60,60,67,0.035);
    }

    ul, ol {
      margin: 8px 0 16px;
      padding: 0;
    }

    ol {
      counter-reset: ordered-item;
    }

    li {
      position: relative;
      list-style: none;
      min-height: var(--edit-body-line);
      padding-left: 30px;
      margin: 4px 0;
      font-size: var(--body-size);
      line-height: var(--edit-body-line);
      font-weight: var(--body-weight);
    }

    ul > li::before {
      content: "•";
      position: absolute;
      left: 0;
      top: 0;
      width: 24px;
      color: #B0B7C3;
      text-align: center;
      font-weight: 500;
    }

    ol > li {
      counter-increment: ordered-item;
    }

    ol > li::before {
      content: counter(ordered-item) ".";
      position: absolute;
      left: 0;
      top: 0;
      width: 24px;
      color: #8E8E93;
      font-size: 0.86em;
      font-weight: 500;
      text-align: left;
    }

    ul > li.md-source-block::before,
    ol > li.md-source-block::before {
      content: "";
    }

    li.task-item {
      padding-left: 30px;
    }

    li.task-item::before {
      content: "";
      position: absolute;
      left: 1px;
      top: 6px;
      width: 15px;
      height: 15px;
      border-radius: 5px;
      border: 1.5px solid #C7C7CC;
      background: rgba(255,255,255,0.75);
      box-sizing: border-box;
    }

    li.task-item.task-checked::before {
      border-color: #2F6FED;
      background: #2F6FED;
    }

    li.task-item.task-checked {
      text-decoration: line-through;
      color: var(--muted);
    }

    li.task-item.task-checked::after {
      content: "";
      position: absolute;
      left: 5px;
      top: 9px;
      width: 7px;
      height: 4px;
      border-left: 2px solid white;
      border-bottom: 2px solid white;
      transform: rotate(-45deg);
    }

    li.task-item.active-block::before,
    li.task-item.md-source-block::before,
    li.task-item.active-block::after,
    li.task-item.md-source-block::after {
      content: "";
      border: 0;
      background: transparent;
    }

    hr {
      height: 1px;
      margin: 24px 0;
      border: 0;
      border-radius: 1px;
      background: #E5E7EB;
    }

    .mention {
      color: var(--link);
      font-weight: 500;
      white-space: nowrap;
      -webkit-user-select: text;
      user-select: text;
    }

    .image-block {
      display: block;
      width: 100%;
      margin: 14px 0 18px;
      padding: 0;
      border-radius: 20px;
      overflow: hidden;
      background: var(--soft-surface);
      border: 1px solid var(--border);
    }

    .image-block img {
      display: block;
      width: 100%;
      height: auto;
      max-height: none;
      object-fit: contain;
      background: var(--soft-surface);
    }
  `;
}
