import * as FileSystem from "expo-file-system/legacy";

const DOCUMENTS_MARKER = "/Documents/";

const resolveCurrentDocumentFileUri = (uri: string): string | null => {
  if (!uri.startsWith("file://")) {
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

export const resolveReadableFileUriForBackup = async (
  uri: string,
): Promise<string> => {
  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists) {
      return uri;
    }
  } catch {
    // Fall back to the current sandbox-relative Documents path below.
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
