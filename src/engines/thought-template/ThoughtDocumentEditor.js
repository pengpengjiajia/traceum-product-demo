import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Image, StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";
import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";

import { READING } from "@shared/theme";
import { resolveReadableDocumentFileUri } from "@shared/utils/documentFileUris";
import { buildThoughtDocumentEditorHtml } from "./thoughtDocumentEditorHtml";
import { safeJson } from "./documentEditorSafeJson";
import useMentionBridge from "./useMentionBridge";

const MIN_EDITOR_HEIGHT = 180;
const MAX_EDITOR_HEIGHT = 12000;
const INLINE_IMAGE_DISPLAY_MAX_WIDTH = 1600;
const INLINE_IMAGE_DISPLAY_COPY_THRESHOLD_BYTES = 900 * 1024;
const INLINE_IMAGE_REGEX = /!\[[^\]]*\]\(([^)]+)\)/g;

const extractInlineImageUris = (markdown) => {
  const uris = [];
  const seen = new Set();
  const source = String(markdown || "");
  let match;
  INLINE_IMAGE_REGEX.lastIndex = 0;
  while ((match = INLINE_IMAGE_REGEX.exec(source)) !== null) {
    const uri = match[1];
    if (!uri || seen.has(uri)) continue;
    seen.add(uri);
    uris.push(uri);
  }
  return uris;
};

const mimeFromUri = (uri) => {
  const cleanUri = String(uri || "").split("?")[0].toLowerCase();
  if (cleanUri.endsWith(".png")) return "image/png";
  if (cleanUri.endsWith(".webp")) return "image/webp";
  if (cleanUri.endsWith(".gif")) return "image/gif";
  if (cleanUri.endsWith(".heic") || cleanUri.endsWith(".heif")) return "image/heic";
  return "image/jpeg";
};

const needsJpegDisplayCopy = (uri) => {
  const cleanUri = String(uri || "").split("?")[0].toLowerCase();
  return cleanUri.endsWith(".heic") || cleanUri.endsWith(".heif");
};

const isLocalFileUri = (uri) => typeof uri === "string" && uri.startsWith("file://");

const getLocalImageSize = (uri) =>
  new Promise((resolve) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      () => resolve(null),
    );
  });

const createDisplayImageCopy = async (uri) => {
  const size = await getLocalImageSize(uri);
  const actions =
    size?.width && size.width > INLINE_IMAGE_DISPLAY_MAX_WIDTH
      ? [{ resize: { width: INLINE_IMAGE_DISPLAY_MAX_WIDTH } }]
      : [];
  const result = await ImageManipulator.manipulateAsync(uri, actions, {
    compress: 0.86,
    format: ImageManipulator.SaveFormat.JPEG,
  });
  return result.uri;
};

export default function ThoughtDocumentEditor({
  value = "",
  onChangeText,
  onMentionStateChange,
  onSelectionStateChange,
  methodsRef,
  onPreviewImage,
  onRequestDeleteImage,
  onFocus,
  onBlur,
  placeholder,
  ignoreTitle,
  autoFocus = false,
  readOnly = false,
  editable = true,
  style,
}) {
  const webviewRef = useRef(null);
  const initialValueRef = useRef(value || "");
  const lastEditorMarkdownRef = useRef(value || "");
  const loadedRef = useRef(false);
  const imageDisplaySourceCacheRef = useRef(new Map());
  const imageSourceSyncSeqRef = useRef(0);
  const lastImageSourceKeyRef = useRef(null);
  const [editorHeight, setEditorHeight] = useState(MIN_EDITOR_HEIGHT);
  const [isLoaded, setIsLoaded] = useState(false);
  const {
    handleMentionQuery,
    handleActiveLink,
    handleMentionCleared,
  } = useMentionBridge({ ignoreTitle, onMentionStateChange });

  const html = useMemo(
    () =>
      buildThoughtDocumentEditorHtml({
        initialMarkdown: initialValueRef.current,
        placeholder,
        reading: {
          titleSize: READING.title.fontSize,
          titleLineHeight: READING.title.lineHeight,
          leadSize: READING.lead.fontSize,
          leadLineHeight: READING.lead.lineHeight,
          bodySize: READING.body.fontSize,
          bodyLineHeight: READING.body.lineHeight,
          bodyWeight: READING.body.fontWeight,
        },
        readOnly,
      }),
    [placeholder, readOnly],
  );

  const sendCommand = useCallback((command, payload = {}) => {
    const message = safeJson({ command, payload });
    webviewRef.current?.injectJavaScript(
      `window.__ThoughtEditorCommand && window.__ThoughtEditorCommand(${message}); true;`,
    );
  }, []);

  const resolveImageDisplaySource = useCallback(async (uri) => {
    if (!isLocalFileUri(uri)) return uri;
    const cached = imageDisplaySourceCacheRef.current.get(uri);
    if (cached) return cached;

    const readableDocumentUri = await resolveReadableDocumentFileUri(uri);
    let readableUri = readableDocumentUri;
    let mime = mimeFromUri(readableDocumentUri);
    const fileInfo = await FileSystem.getInfoAsync(readableDocumentUri);
    const shouldCreateDisplayCopy =
      needsJpegDisplayCopy(readableDocumentUri) ||
      (Number(fileInfo.size) || 0) > INLINE_IMAGE_DISPLAY_COPY_THRESHOLD_BYTES;

    if (shouldCreateDisplayCopy) {
      readableUri = await createDisplayImageCopy(readableDocumentUri);
      mime = "image/jpeg";
    }

    const base64 = await FileSystem.readAsStringAsync(readableUri, {
      encoding: FileSystem.EncodingType?.Base64 || "base64",
    });
    const displaySource = `data:${mime};base64,${base64}`;
    imageDisplaySourceCacheRef.current.set(uri, displaySource);
    return displaySource;
  }, []);

  const syncInlineImageSources = useCallback(
    async (markdown, force = false) => {
      const uris = extractInlineImageUris(markdown);
      const sourceKey = uris.join("\n");
      if (!force && sourceKey === lastImageSourceKeyRef.current) return;
      lastImageSourceKeyRef.current = sourceKey;

      const requestId = imageSourceSyncSeqRef.current + 1;
      imageSourceSyncSeqRef.current = requestId;
      if (uris.length === 0) {
        sendCommand("setImageSourceMap", { imageSourceMap: {} });
        return;
      }

      const entries = await Promise.all(
        uris.map(async (uri) => {
          try {
            return [uri, await resolveImageDisplaySource(uri)];
          } catch (error) {
            console.warn("[ThoughtDocumentEditor] resolve image source error:", error);
            return [uri, uri];
          }
        }),
      );
      if (imageSourceSyncSeqRef.current !== requestId) return;
      sendCommand("setImageSourceMap", {
        imageSourceMap: Object.fromEntries(entries),
      });
    },
    [resolveImageDisplaySource, sendCommand],
  );

  const handleMessage = useCallback(
    (event) => {
      let message;
      try {
        message = JSON.parse(event.nativeEvent.data);
      } catch (error) {
        console.warn("[ThoughtDocumentEditor] message parse error:", error);
        return;
      }

      const { type, payload = {} } = message || {};
      if (type === "ready") {
        loadedRef.current = true;
        setIsLoaded(true);
        const readyMarkdown = payload.markdown ?? "";
        const currentMarkdown = value ?? "";
        const nextMarkdown = currentMarkdown !== readyMarkdown ? currentMarkdown : readyMarkdown;
        lastEditorMarkdownRef.current = nextMarkdown;
        if (currentMarkdown !== readyMarkdown) {
          sendCommand("setContent", { markdown: currentMarkdown });
        }
        syncInlineImageSources(nextMarkdown, true);
        if (autoFocus && editable) {
          setTimeout(() => sendCommand("focus"), 0);
        }
        if (!editable && !readOnly) {
          sendCommand("setEditable", { editable: false });
        }
        return;
      }

      if (type === "heightChanged") {
        const nextHeight = Math.max(
          MIN_EDITOR_HEIGHT,
          Math.min(MAX_EDITOR_HEIGHT, Number(payload.height) || MIN_EDITOR_HEIGHT),
        );
        setEditorHeight((prev) => (Math.abs(prev - nextHeight) > 2 ? nextHeight : prev));
        return;
      }

      if (type === "contentChanged") {
        if (readOnly) return;
        const nextMarkdown = payload.markdown || "";
        lastEditorMarkdownRef.current = nextMarkdown;
        onChangeText?.(nextMarkdown, { source: "thought-document-editor" });
        if (payload.selection) {
          onSelectionStateChange?.(payload.selection);
        }
        return;
      }

      if (type === "selectionChanged") {
        if (payload.selection) {
          onSelectionStateChange?.(payload.selection);
        }
        return;
      }

      if (type === "mentionQueryChanged") {
        handleMentionQuery(payload.query, payload);
        return;
      }

      if (type === "activeLinkChanged") {
        handleActiveLink(payload.activeLink, payload);
        return;
      }

      if (type === "mentionCleared") {
        handleMentionCleared(payload);
        return;
      }

      if (type === "imagePressed") {
        onPreviewImage?.(payload.uri, {
          kind: "inline",
          displayUri: payload.displayUri,
          raw: payload.raw,
          globalStart: payload.globalStart,
          globalEnd: payload.globalEnd,
          imageIndex: payload.imageIndex,
        });
        return;
      }

      if (type === "imageLongPressed") {
        if (readOnly) return;
        onRequestDeleteImage?.(payload.uri, {
          kind: "inline",
          raw: payload.raw,
          globalStart: payload.globalStart,
          globalEnd: payload.globalEnd,
          imageIndex: payload.imageIndex,
        });
        return;
      }

      if (type === "focused") {
        if (readOnly) return;
        onFocus?.();
        return;
      }

      if (type === "blurred") {
        onBlur?.();
        return;
      }

      if (type === "requestEdit") {
        onFocus?.();
        return;
      }

      if (type === "editorError") {
        console.warn("[ThoughtDocumentEditor] editor error:", payload.message);
      }
    },
    [
      autoFocus,
      handleActiveLink,
      handleMentionCleared,
      handleMentionQuery,
      onBlur,
      onChangeText,
      onFocus,
      onPreviewImage,
      onRequestDeleteImage,
      onSelectionStateChange,
      readOnly,
      sendCommand,
      syncInlineImageSources,
      value,
    ],
  );

  useEffect(() => {
    if (!isLoaded) return;
    const nextValue = value || "";
    if (nextValue === lastEditorMarkdownRef.current) return;
    lastEditorMarkdownRef.current = nextValue;
    sendCommand("setContent", { markdown: nextValue });
    syncInlineImageSources(nextValue);
  }, [isLoaded, sendCommand, syncInlineImageSources, value]);

  useEffect(() => {
    if (!isLoaded) return;
    syncInlineImageSources(value || lastEditorMarkdownRef.current || "");
  }, [isLoaded, syncInlineImageSources, value]);

  // Dynamic editable toggle
  useEffect(() => {
    if (!isLoaded || readOnly) return;
    sendCommand("setEditable", { editable });
  }, [editable, isLoaded, readOnly, sendCommand]);

  useEffect(() => {
    if (!methodsRef) return;
    methodsRef.current = {
      selectNode: (node) => {
        if (readOnly) return;
        if (!node?.title) return;
        sendCommand("selectNode", { title: node.title });
      },
      createNode: (node) => {
        if (readOnly) return;
        if (!node?.title) return;
        sendCommand("insertText", { text: `@${node.title} ` });
      },
      setSelection: (selection) => {
        sendCommand("setSelection", selection || { start: 0, end: 0 });
      },
      focus: () => sendCommand("focus"),
      blur: () => sendCommand("blur"),
      exitMarkdownEditing: () => sendCommand("exitSourceEditingMode"),
      applyMarkdownCommand: (command, payload) => {
        if (readOnly) return;
        sendCommand(command, payload);
      },
      insertInlineImage: (uri) => {
        if (readOnly) return;
        resolveImageDisplaySource(uri)
          .then((displayUri) => sendCommand("insertImage", { uri, displayUri }))
          .catch((error) => {
            console.warn("[ThoughtDocumentEditor] insert inline image source error:", error);
            sendCommand("insertImage", { uri });
          });
      },
      setMarkdown: (markdown) => {
        if (readOnly) return;
        sendCommand("setContent", { markdown: markdown || "" });
      },
    };
  }, [methodsRef, readOnly, resolveImageDisplaySource, sendCommand]);

  return (
    <View style={[styles.container, style, { minHeight: editorHeight }]}>
      <WebView
        ref={webviewRef}
        originWhitelist={["*"]}
        source={{ html, baseUrl: FileSystem.documentDirectory || "" }}
        onMessage={handleMessage}
        style={[styles.webview, { height: editorHeight }]}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        javaScriptEnabled={true}
        domStorageEnabled={false}
        androidLayerType="hardware"
        androidHardwareAccelerationDisabled={false}
        allowFileAccess={true}
        allowFileAccessFromFileURLs={true}
        allowUniversalAccessFromFileURLs={true}
        allowingReadAccessToURL={FileSystem.documentDirectory || "file://"}
        keyboardDisplayRequiresUserAction={false}
        hideKeyboardAccessoryView={true}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: "transparent",
  },
  webview: {
    width: "100%",
    backgroundColor: "transparent",
  },
});
