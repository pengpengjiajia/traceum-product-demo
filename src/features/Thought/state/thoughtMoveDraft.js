let pendingThoughtMoveDraft = null;

export const setThoughtMoveDraft = (draft) => {
  pendingThoughtMoveDraft = draft || null;
};

export const takeThoughtMoveDraft = () => {
  const draft = pendingThoughtMoveDraft;
  pendingThoughtMoveDraft = null;
  return draft;
};
