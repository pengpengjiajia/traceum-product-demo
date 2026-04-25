export const findClosestDropIndex = ({
  draggedId,
  dx,
  dy,
  orderedPills,
  pillLayouts,
  dragStartLayout,
}) => {
  const startLayout = dragStartLayout || pillLayouts[draggedId];
  if (!startLayout) {
    return orderedPills.findIndex((pill) => pill.id === draggedId);
  }

  const touchX = startLayout.x + startLayout.width / 2 + dx;
  const touchY = startLayout.y + startLayout.height / 2 + dy;

  let closestIdx = -1;
  let minDistance = Infinity;

  for (let i = 0; i < orderedPills.length; i += 1) {
    const pill = orderedPills[i];
    const layout = pillLayouts[pill.id];
    if (!layout) {
      continue;
    }

    const targetCenterX = layout.x + layout.width / 2;
    const targetCenterY = layout.y + layout.height / 2;
    const distance =
      Math.pow(touchX - targetCenterX, 2) + Math.pow(touchY - targetCenterY, 2);

    if (distance < minDistance) {
      minDistance = distance;
      closestIdx = i;
    }
  }

  return closestIdx !== -1 ? closestIdx : orderedPills.length - 1;
};

export const reorderPillsForDrop = ({ orderedPills, draggedId, dropIndex }) => {
  const nextPills = [...orderedPills];
  const currentIndex = nextPills.findIndex((pill) => pill.id === draggedId);

  if (currentIndex === -1 || currentIndex === dropIndex) {
    return null;
  }

  const [moved] = nextPills.splice(currentIndex, 1);
  nextPills.splice(dropIndex, 0, moved);
  return nextPills;
};

export const getDropAnimationTarget = ({
  draggedId,
  dragStartLayout,
  pillLayouts,
}) => {
  if (!draggedId || !dragStartLayout || !pillLayouts[draggedId]) {
    return { x: 0, y: 0 };
  }

  const finalLayout = pillLayouts[draggedId];
  return {
    x: finalLayout.x - dragStartLayout.x,
    y: finalLayout.y - dragStartLayout.y,
  };
};
