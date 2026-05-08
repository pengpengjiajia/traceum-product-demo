import * as FileSystem from "expo-file-system/legacy";

import { generateId } from "./idGen";
import { resolveReadableDocumentFileUri } from "./documentFileUris";

const DEFAULT_EXTENSION = "jpg";

const getFileExtension = (uri) => {
  const cleanUri = typeof uri === "string" ? uri.split("?")[0] : "";
  const match = cleanUri.match(/\.([a-zA-Z0-9]+)$/);
  return match?.[1]?.toLowerCase() || DEFAULT_EXTENSION;
};

export const persistImageUri = async (uri, prefix = "img") => {
  if (typeof uri !== "string" || uri.length === 0) {
    return uri;
  }

  const documentDirectory = FileSystem.documentDirectory;
  if (!documentDirectory) {
    throw new Error("FileSystem documentDirectory unavailable");
  }

  const readableUri = await resolveReadableDocumentFileUri(uri);

  if (readableUri.startsWith(documentDirectory)) {
    return readableUri;
  }

  const extension = getFileExtension(readableUri);
  const persistedUri = `${documentDirectory}${prefix}_${generateId()}.${extension}`;

  await FileSystem.copyAsync({ from: readableUri, to: persistedUri });

  const fileInfo = await FileSystem.getInfoAsync(persistedUri);
  if (!fileInfo.exists) {
    throw new Error(`Persisted image missing: ${persistedUri}`);
  }

  return persistedUri;
};

export const persistImageUris = async (uris, prefix = "img") => {
  if (!Array.isArray(uris) || uris.length === 0) {
    return [];
  }

  const persistedBySource = new Map();
  for (const uri of uris) {
    if (!persistedBySource.has(uri)) {
      persistedBySource.set(uri, await persistImageUri(uri, prefix));
    }
  }

  return uris.map((uri) => persistedBySource.get(uri) || uri);
};
