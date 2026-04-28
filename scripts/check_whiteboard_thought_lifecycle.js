const { readSource } = require("./lib/sqliteRuntimeHarness");

const failures = [];

const requireInSource = (source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

const requireNotInSource = (source, snippet, label) => {
  if (source.includes(snippet)) {
    failures.push(label);
  }
};

const ddlSource = readSource("src/shared/database/schema/databaseDdl.js");
const backupSchemaSource = readSource("src/shared/database/backupSchema.js");
const boardThoughtsSource = readSource("src/shared/database/board/boardThoughts.js");
const dragHandlersSource = readSource(
  "src/features/Thought/hooks/useWhiteboardDragHandlers.ts",
);
const importModalSource = readSource("src/features/Thought/components/ImportCardModal.js");
const graphNodesSource = readSource("src/shared/database/graphNodes.ts");
const thoughtQueriesSource = readSource("src/shared/database/thoughts/thoughtQueries.js");

[
  "CREATE TABLE IF NOT EXISTS board_thought_items",
  "PRIMARY KEY (board_id, thought_id)",
].forEach((snippet) =>
  requireInSource(
    ddlSource,
    snippet,
    `DDL missing whiteboard thought projection contract: ${snippet}`,
  ),
);

[
  '"board_thought_items"',
].forEach((snippet) =>
  requireInSource(
    backupSchemaSource,
    snippet,
    `backupSchema missing board_thought_items coverage: ${snippet}`,
  ),
);

[
  "INSERT INTO board_thought_items",
  "ON CONFLICT(board_id, thought_id) DO UPDATE",
  "removeThoughtFromBoard",
  "DELETE FROM board_thought_items WHERE board_id = ? AND thought_id = ?",
  "board_item_origin",
].forEach((snippet) =>
  requireInSource(
    boardThoughtsSource,
    snippet,
    `boardThoughts missing projection lifecycle snippet: ${snippet}`,
  ),
);

requireNotInSource(
  boardThoughtsSource,
  "UPDATE thoughts SET parent_id = ?, board_x = ?, board_y = ?",
  "importCardToBoard must not move imported source thoughts into the board",
);

[
  "updateThoughtBoardProjection(board?.id",
  "removeThoughtFromBoard(board?.id, cardId)",
  "deleteThought(cardId)",
].forEach((snippet) =>
  requireInSource(
    dragHandlersSource,
    snippet,
    `drag handlers missing private-vs-imported branch snippet: ${snippet}`,
  ),
);

requireNotInSource(
  importModalSource,
  "!t.parent_id",
  "ImportCardModal must allow categorized thoughts and must not encode root-only import",
);

[
  "board_parent.type = 'board'",
].forEach((snippet) => {
  requireInSource(
    graphNodesSource,
    snippet,
    `graphNodes missing board-private thought filter: ${snippet}`,
  );
  requireInSource(
    thoughtQueriesSource,
    snippet,
    `thoughtQueries missing board-private thought filter: ${snippet}`,
  );
});

if (failures.length > 0) {
  console.error("Whiteboard thought lifecycle audit failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Whiteboard thought lifecycle OK: private cards stay board-local, imported thoughts stay source-owned, and delete removes only projections.",
);
