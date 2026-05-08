import * as FileSystem from "expo-file-system/legacy";

import { resolveCurrentDocumentFileUri } from "@shared/utils/documentFileUris";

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
