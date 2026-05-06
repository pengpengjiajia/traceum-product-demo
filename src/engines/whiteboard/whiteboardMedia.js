export const WHITEBOARD_IMAGE_CARD_STATUS = "__whiteboard_image_card__";
export const WHITEBOARD_IMAGE_CARD_TAG = WHITEBOARD_IMAGE_CARD_STATUS;

const BLANK_TITLES = new Set(["", "无题", "未命名", "."]);

export const parseWhiteboardImageUris = (images) => {
  if (Array.isArray(images)) {
    return images.filter((uri) => typeof uri === "string" && uri.length > 0);
  }
  if (typeof images !== "string" || images.length === 0) {
    return [];
  }
  try {
    const parsed = JSON.parse(images);
    return Array.isArray(parsed)
      ? parsed.filter((uri) => typeof uri === "string" && uri.length > 0)
      : [];
  } catch {
    return images.length > 0 ? [images] : [];
  }
};

export const getWhiteboardTextPreview = (content) =>
  content
    ? String(content)
        .replace(/<[^>]*>/g, "")
        .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
        .replace(/[#*\n]/g, " ")
        .trim()
        .slice(0, 60)
    : "";

export const isWhiteboardImageOnlyCard = (item, imageUris, preview) => {
  const firstImageUri = imageUris?.[0] || null;
  if (!firstImageUri) return false;

  const explicitImageCard =
    item?.status === WHITEBOARD_IMAGE_CARD_STATUS ||
    item?.tag_label === WHITEBOARD_IMAGE_CARD_TAG ||
    item?.tagLabel === WHITEBOARD_IMAGE_CARD_TAG ||
    item?.board_card_kind === "image";
  if (explicitImageCard) return true;

  const title = String(item?.title || "").trim();
  const hasUserTitle = !BLANK_TITLES.has(title);
  return !hasUserTitle && !preview;
};
