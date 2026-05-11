import React, { useEffect, useState } from "react";
import { Keyboard, StyleSheet, Text, TextInput, View } from "react-native";

import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { useLanguage } from "@shared/i18n";
import { isAndroid } from "@shared/platform/platformCapabilities";
import {
  getPromptSubmitButton,
  registerPlatformDialogHost,
} from "@shared/services/platformDialogs";

import Bounceable from "./Bounceable";
import DialogModal from "./DialogModal";

const primaryButtonWeight = isAndroid ? "500" : "600";

function PromptDialog({ request, onClose }) {
  const ac = useAdaptiveColors("system");
  const { t } = useLanguage();
  const [inputValue, setInputValue] = useState(request?.defaultValue || "");

  useEffect(() => {
    setInputValue(request?.defaultValue || "");
  }, [request]);

  if (!request) {
    return null;
  }

  const isSecure =
    request.type === "secure-text" || request.type === "login-password";

  return (
    <DialogModal visible={Boolean(request)} onClose={onClose}>
      <Text style={[styles.title, { color: ac.text1 }]}>{request.title}</Text>
      {request.message ? (
        <Text style={[styles.message, { color: ac.text3 }]}>{request.message}</Text>
      ) : null}

      <TextInput
        style={[
          styles.input,
          {
            color: ac.text1,
            backgroundColor: ac.isDark ? "rgba(255,255,255,0.06)" : "#F4F5F9",
            borderColor: ac.divider,
          },
        ]}
        value={inputValue}
        onChangeText={setInputValue}
        placeholderTextColor={ac.text3}
        autoFocus
        returnKeyType="done"
        secureTextEntry={isSecure}
        keyboardType={request.keyboardType}
        onSubmitEditing={() => {
          const submitButton =
            getPromptSubmitButton(request.buttons) ||
            request.buttons[request.buttons.length - 1];
          onClose();
          submitButton?.onPress?.(inputValue);
        }}
      />

      <View style={styles.buttonColumn}>
        {request.buttons.map((button, index) => {
          const isDestructive = button.style === "destructive";
          const isCancel = button.style === "cancel";
          return (
            <Bounceable
              key={`${button.text || "button"}_${index}`}
              onPress={() => {
                Keyboard.dismiss();
                onClose();
                button.onPress?.(inputValue);
              }}
              contentStyle={[
                styles.button,
                {
                  backgroundColor: ac.isDark
                    ? "rgba(255,255,255,0.08)"
                    : "#F4F5F9",
                },
              ]}
            >
              <Text
                style={[
                  styles.buttonText,
                  {
                    color: isDestructive
                      ? "#FF453A"
                      : isCancel
                        ? ac.text3
                        : ac.text1,
                    fontWeight: isCancel ? "500" : primaryButtonWeight,
                  },
                ]}
              >
                {button.text || t("common.confirm", "确定")}
              </Text>
            </Bounceable>
          );
        })}
      </View>
    </DialogModal>
  );
}

function ActionSheetDialog({ request, onClose }) {
  const ac = useAdaptiveColors("system");

  if (!request) {
    return null;
  }

  const { options, callback } = request;
  const labels = options.options || [];

  const handleSelect = (index) => {
    onClose();
    requestAnimationFrame(() => {
      callback?.(index);
    });
  };

  return (
    <DialogModal
      visible={Boolean(request)}
      onClose={() => {
        onClose();
        if (typeof options.cancelButtonIndex === "number") {
          callback?.(options.cancelButtonIndex);
        }
      }}
    >
      {options.title ? (
        <Text style={[styles.title, { color: ac.text1 }]}>{options.title}</Text>
      ) : null}
      {options.message ? (
        <Text style={[styles.message, { color: ac.text3 }]}>{options.message}</Text>
      ) : null}

      <View style={styles.buttonColumn}>
        {labels.map((label, index) => {
          const isCancel = index === options.cancelButtonIndex;
          const isDestructive = index === options.destructiveButtonIndex;

          return (
            <Bounceable
              key={`${label}_${index}`}
              onPress={() => handleSelect(index)}
              contentStyle={[
                styles.button,
                {
                  backgroundColor: isCancel
                    ? "transparent"
                    : ac.isDark
                      ? "rgba(255,255,255,0.08)"
                      : "#F4F5F9",
                  borderWidth: isCancel ? 0 : StyleSheet.hairlineWidth,
                  borderColor: ac.divider,
                },
              ]}
            >
              <Text
                style={[
                  styles.buttonText,
                  {
                    color: isDestructive
                      ? "#FF453A"
                      : isCancel
                        ? ac.text3
                        : ac.text1,
                    fontWeight: isCancel ? "500" : primaryButtonWeight,
                  },
                ]}
              >
                {label}
              </Text>
            </Bounceable>
          );
        })}
      </View>
    </DialogModal>
  );
}

export default function PlatformDialogHost() {
  const [promptRequest, setPromptRequest] = useState(null);
  const [actionSheetRequest, setActionSheetRequest] = useState(null);
  const { t } = useLanguage();

  useEffect(() => {
    return registerPlatformDialogHost({
      getLabels: () => ({
        cancel: t("common.cancel", "取消"),
        confirm: t("common.confirm", "确定"),
        operation: t("common.operation", "操作"),
      }),
      showPrompt: (request) => {
        setPromptRequest(request);
      },
      showActionSheet: (request) => {
        setActionSheetRequest(request);
      },
    });
  }, [t]);

  return (
    <>
      <PromptDialog request={promptRequest} onClose={() => setPromptRequest(null)} />
      <ActionSheetDialog
        request={actionSheetRequest}
        onClose={() => setActionSheetRequest(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: isAndroid ? 17 : 18,
    fontWeight: primaryButtonWeight,
    textAlign: "center",
  },
  message: {
    fontSize: isAndroid ? 13 : 14,
    lineHeight: isAndroid ? 19 : 20,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 16,
  },
  input: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 16,
  },
  buttonColumn: {
    gap: 8,
  },
  button: {
    minHeight: isAndroid ? 42 : 44,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: isAndroid ? 10 : 12,
  },
  buttonText: {
    fontSize: 15,
    includeFontPadding: false,
  },
});
