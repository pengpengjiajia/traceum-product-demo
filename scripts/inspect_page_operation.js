const { readSource } = require("./lib/sqliteRuntimeHarness");

const registry = JSON.parse(readSource("docs/release/page_operation_registry.json"));
const query = process.argv.slice(2).join(" ").trim().toLowerCase();
const operations = Array.isArray(registry.operations) ? registry.operations : [];

const matches = query
  ? operations.filter((operation) =>
    JSON.stringify(operation).toLowerCase().includes(query),
  )
  : operations;

if (matches.length === 0) {
  console.error(`No page operation matched query: ${query}`);
  process.exit(1);
}

matches.forEach((operation, index) => {
  if (index > 0) {
    console.log("");
  }

  console.log(`[${operation.id}] ${operation.priority} ${operation.page} / ${operation.surface}`);
  console.log(`Control: ${operation.control}`);
  console.log(`Trigger: ${operation.trigger}`);
  console.log(`Data impact: ${operation.dataImpact}`);
  console.log(`Success: ${operation.successState}`);
  console.log(`Cancel: ${operation.cancelState}`);
  console.log(`Failure: ${operation.failureState}`);
  console.log(`Auto gates: ${(operation.autoGates || []).join(", ")}`);
  console.log(`Manual evidence: ${(operation.manualEvidence || []).join(", ")}`);
  console.log("Source anchors:");
  (operation.sourceAnchors || []).forEach((anchor) => {
    console.log(`- ${anchor.path}`);
    (anchor.snippets || []).forEach((snippet) => {
      console.log(`  - ${snippet}`);
    });
  });
});
