const requireInSource = (failures, source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

const requireNotInSource = (failures, source, snippet, label) => {
  if (source.includes(snippet)) {
    failures.push(label);
  }
};

const exitIfFailures = (auditName, failures, successMessage) => {
  if (failures.length > 0) {
    console.error(`${auditName} failed.`);
    failures.forEach((failure) => console.error(`- ${failure}`));
    process.exit(1);
  }

  console.log(successMessage);
};

module.exports = {
  requireInSource,
  requireNotInSource,
  exitIfFailures,
};
