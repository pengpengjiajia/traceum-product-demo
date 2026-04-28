const childProcess = require("child_process");
const path = require("path");

const checks = [
  ["day-record-submit", "check_day_record_submit.js"],
  ["day-record-empty-close", "check_day_record_empty_close.js"],
  ["live-preview-edit", "check_live_preview_edit.js"],
  ["thought-home-move", "check_thought_home_move_contract.js"],
  ["warehouse-move", "check_warehouse_move_contract.js"],
  ["uncategorized-item-lifecycle", "check_uncategorized_item_lifecycle.js"],
  ["uncategorized-restore", "check_uncategorized_restore.js"],
];

for (const [label, relativePath] of checks) {
  try {
    childProcess.execFileSync(process.execPath, [path.join(__dirname, relativePath)], {
      stdio: "inherit",
    });
  } catch (error) {
    console.error(`Core experience aggregate failed at ${label}.`);
    process.exit(error.status || 1);
  }
}

console.log(
  "Core experience aggregate OK: all fixed smoke gates passed for DayRecord, Live Preview, thought home move, warehouse move, and uncategorized lifecycle.",
);
