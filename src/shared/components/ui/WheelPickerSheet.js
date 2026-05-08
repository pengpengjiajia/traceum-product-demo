import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { useLanguage } from "@shared/i18n";
import Bounceable from "./Bounceable";

const SHEET_HIDDEN_OFFSET = 420;

const WheelPickerSheet = ({
  visible,
  onClose,
  onConfirm,
  title,
  subtitle,
  confirmLabel,
  confirmingLabel,
  children,
  footer,
  contentStyle,
  footerStyle,
  disabled = false,
}) => {
  const ac = useAdaptiveColors("schedule");
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const overlayBackground = ac.isDark ? "rgba(0,0,0,0.42)" : "rgba(0,0,0,0.26)";
  const resolvedConfirmLabel = confirmLabel ?? t("common.done", "完成");
  const resolvedConfirmingLabel = confirmingLabel ?? t("common.saving", "保存中");

  const [isRendered, setIsRendered] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const isClosingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const onConfirmRef = useRef(onConfirm);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    onConfirmRef.current = onConfirm;
  }, [onConfirm]);

  const closeWithAnimation = useCallback(
    (notifyParent = true) => {
      if (isClosingRef.current) {
        return;
      }

      isClosingRef.current = true;
      Animated.timing(progress, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }).start(() => {
        isClosingRef.current = false;
        setIsRendered(false);
        setIsSubmitting(false);
        if (notifyParent) {
          onCloseRef.current?.();
        }
      });
    },
    [progress],
  );

  useEffect(() => {
    if (visible) {
      if (!isRendered) {
        isClosingRef.current = false;
        setIsRendered(true);
        setIsSubmitting(false);
        progress.setValue(0);
        Animated.spring(progress, {
          toValue: 1,
          damping: 28,
          stiffness: 300,
          mass: 0.8,
          useNativeDriver: true,
        }).start();
      }
      return;
    }

    if (isRendered) {
      closeWithAnimation(false);
    }
  }, [closeWithAnimation, isRendered, progress, visible]);

  const handleClose = useCallback(() => {
    if (isSubmitting) {
      return;
    }
    closeWithAnimation(true);
  }, [closeWithAnimation, isSubmitting]);

  const handleConfirm = useCallback(async () => {
    if (isSubmitting || disabled) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onConfirmRef.current?.();
      if (result === false) {
        setIsSubmitting(false);
        return;
      }
      closeWithAnimation(true);
    } catch (error) {
      console.error("[WheelPickerSheet] confirm failed:", error);
      setIsSubmitting(false);
    }
  }, [closeWithAnimation, disabled, isSubmitting]);

  if (!isRendered) {
    return null;
  }

  const sheetTranslateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [SHEET_HIDDEN_OFFSET, 0],
  });

  return (
    <Modal
      visible={isRendered}
      animationType="none"
      transparent
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.root}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
          disabled={isSubmitting}
        >
          <Animated.View
            style={[
              styles.backdrop,
              { opacity: progress, backgroundColor: overlayBackground },
            ]}
          />
        </Pressable>

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: ac.cardBg,
              shadowColor: ac.shadow,
              shadowOpacity: ac.shadowOpacity,
              paddingBottom: Math.max(insets.bottom || 0, 16),
              transform: [{ translateY: sheetTranslateY }],
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: ac.cardBorder }]}>
            <View style={styles.headerTextWrap}>
              {title ? (
                <Text style={[styles.title, { color: ac.text1 }]} numberOfLines={1}>
                  {title}
                </Text>
              ) : null}
              {subtitle ? (
                <Text style={[styles.subtitle, { color: ac.text2 }]} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <Bounceable
              onPress={handleConfirm}
              disabled={isSubmitting || disabled}
              contentStyle={styles.confirmButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text
                style={[
                  styles.confirmText,
                  { color: isSubmitting || disabled ? ac.text3 : ac.text1 },
                ]}
              >
                {isSubmitting ? resolvedConfirmingLabel : resolvedConfirmLabel}
              </Text>
            </Bounceable>
          </View>

          <View style={[styles.content, contentStyle]}>{children}</View>

          {footer ? <View style={[styles.footer, footerStyle]}>{footer}</View> : null}
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
    shadowOffset: { width: 0, height: -6 },
    shadowRadius: 16,
    elevation: 20,
  },
  header: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingLeft: 24,
    paddingRight: 18,
    paddingVertical: 12,
  },
  headerTextWrap: {
    flex: 1,
    paddingRight: 16,
  },
  title: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "600",
    letterSpacing: 0,
  },
  subtitle: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    letterSpacing: 0,
  },
  confirmButton: {
    minWidth: 48,
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmText: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "600",
    letterSpacing: 0,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 16,
  },
  footer: {
    paddingBottom: 12,
  },
});

export default WheelPickerSheet;
