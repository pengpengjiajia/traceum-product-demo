import * as FileSystem from "expo-file-system/legacy";

const DOCUMENTS_MARKER = "/Documents/";

export const resolveCurrentDocumentFileUri = (uri) => {
  if (typeof uri !== "string" || !uri.startsWith("file://")) {
    return null;
  }

  const documentDirectory = FileSystem.documentDirectory;
  const markerIndex = uri.indexOf(DOCUMENTS_MARKER);
  if (!documentDirectory || markerIndex < 0) {
    return null;
  }

  const relativePath = uri.slice(markerIndex + DOCUMENTS_MARKER.length);
  return relativePath ? `${documentDirectory}${relativePath}` : null;
};

export const resolveReadableDocumentFileUri = async (uri) => {
  if (typeof uri !== "string" || !uri.startsWith("file://")) {
    return uri;
  }

  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists) {
      return uri;
    }
  } catch {
    // Fall through to current sandbox-relative Documents lookup.
  }

  const currentDocumentUri = resolveCurrentDocumentFileUri(uri);
  if (!currentDocumentUri || currentDocumentUri === uri) {
    return uri;
  }

  try {
    const info = await FileSystem.getInfoAsync(currentDocumentUri);
    return info.exists ? currentDocumentUri : uri;
  } catch {
    return uri;
  }
};
