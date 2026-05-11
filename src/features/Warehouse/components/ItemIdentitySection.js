import React from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import { useTheme } from "@shared/context/ThemeContext";
import { useLanguage } from "@shared/i18n";
import { SHADOW } from "@shared/theme";
import { ENTITY_DETAIL_SPACING } from "../screens/AddItemScreen.styles";

export default function ItemIdentitySection({
  name,
  setName,
  nameRef,
  subtitle,
  setSubtitle,
  subtitleInputRef,
  image,
  isStack,
  stackChildren,
  handleAddImage,
  secondaryTextColor,
}) {
  const [isNameFocused, setIsNameFocused] = React.useState(false);
  const { theme } = useTheme();
  const { t } = useLanguage();
  const colors = theme.colors;

  const titleColor = colors.primaryText;
  const subtitleColor = theme.dark ? colors.primaryText : "#3C3C43";
  const mutedTextColor = secondaryTextColor || colors.secondaryText;
  const selectionColor = colors.delete || colors.accent;
  const capsuleBackground = theme.dark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.82)";
  const capsuleBorderColor = theme.dark
    ? "rgba(255,255,255,0.12)"
    : "rgba(150,150,150,0.16)";
  const stackSurface = colors.inputBg || colors.background;
  const stackDividerColor = theme.dark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.6)";
  const stackOverlayBackground = theme.dark
    ? "rgba(0,0,0,0.6)"
    : "rgba(28,28,30,0.5)";
  const placeholderSurface = theme.dark
    ? "rgba(255,255,255,0.04)"
    : "rgba(0,0,0,0.02)";
  const placeholderBorder = theme.dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.07)";
  const placeholderGradient = [
    colors.inputBg || colors.background,
    colors.line || colors.background,
  ];
  const placeholderIconColor = theme.dark ? colors.secondaryText : "#C4C8CC";
  const namePlaceholder = t("warehouse.detail.namePlaceholder", "输入实体名称");

  return (
    <>
      <View style={styles.headerBlock}>
        <TextInput
          style={[styles.titleInput, { color: titleColor }]}
          placeholder={isNameFocused && !name ? "" : namePlaceholder}
          placeholderTextColor={mutedTextColor}
          value={name}
          onChangeText={(text) => {
            nameRef.current = text;
            setName(text);
          }}
          onFocus={() => setIsNameFocused(true)}
          onBlur={() => setIsNameFocused(false)}
          returnKeyType="done"
        />

        <View style={styles.subtitleOuter}>
          <View style={[styles.subtitleShadowShell, { shadowColor: titleColor }]}>
            <View
              style={[
                styles.subtitleCapsule,
                SHADOW.medium,
                {
                  backgroundColor: capsuleBackground,
                  borderColor: capsuleBorderColor,
                },
              ]}
            >
              <TextInput
                ref={subtitleInputRef}
                style={[styles.subtitleInput, { color: subtitleColor }]}
                placeholder={t("warehouse.detail.subtitlePlaceholder", "一句短语描述...")}
                placeholderTextColor={mutedTextColor}
                value={subtitle}
                onChangeText={setSubtitle}
                selectionColor={selectionColor}
              />
            </View>
          </View>
        </View>
      </View>

      <View style={styles.imageBlock}>
        {isStack ? (
          <Bounceable contentStyle={[styles.mediaShell, { backgroundColor: stackSurface }]} onPress={() => handleAddImage()}>
            {image ? (
              <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <View style={styles.stackGrid}>
                {[0, 1, 2, 3].map((idx) => {
                  const child = stackChildren[idx];
                  const isLeft = idx % 2 === 0;
                  const isTop = idx < 2;

                  return (
                    <View
                      key={child?.id || `empty_${idx}`}
                      style={[
                        styles.stackCell,
                        {
                          borderRightWidth: isLeft ? StyleSheet.hairlineWidth : 0,
                          borderBottomWidth: isTop ? StyleSheet.hairlineWidth : 0,
                          borderColor: stackDividerColor,
                        },
                      ]}
                    >
                      {child?.image ? (
                        <Image source={child.image} style={styles.fullSize} contentFit="cover" />
                      ) : (
                        <LinearGradient
                          colors={placeholderGradient}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={styles.placeholderGradient}
                        >
                          {child ? (
                            <Ionicons
                              name="cube-outline"
                              size={24}
                              color={placeholderIconColor}
                            />
                          ) : null}
                        </LinearGradient>
                      )}
                    </View>
                  );
                })}

                {stackChildren.length > 4 && (
                  <View
                    style={[
                      styles.stackCountBadge,
                      { backgroundColor: stackOverlayBackground },
                    ]}
                  >
                    <Text style={styles.stackCountText}>+{stackChildren.length - 4}</Text>
                  </View>
                )}
              </View>
            )}
          </Bounceable>
        ) : (
          <Bounceable
            contentStyle={[
              styles.mediaShell,
              styles.singleImageShell,
              {
                backgroundColor: image ? undefined : placeholderSurface,
                borderWidth: image ? 0 : 1.5,
                borderColor: image ? "transparent" : placeholderBorder,
              },
            ]}
            onPress={() => handleAddImage()}
          >
            {image ? (
              <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <View style={styles.uploadPlaceholder}>
                <Text style={[styles.uploadPlus, { color: mutedTextColor }]}>+</Text>
                <Text style={[styles.uploadText, { color: mutedTextColor }]}>
                  {t("warehouse.detail.uploadPhoto", "上传照片")}
                </Text>
              </View>
            )}
          </Bounceable>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    alignItems: "center",
    paddingHorizontal: 20,
    marginTop: ENTITY_DETAIL_SPACING.identityTop,
    marginBottom: ENTITY_DETAIL_SPACING.identityToMedia,
  },
  titleInput: {
    fontSize: 32,
    lineHeight: ENTITY_DETAIL_SPACING.identityTitleLine,
    textAlign: "center",
    marginBottom: ENTITY_DETAIL_SPACING.identityTitleBottom,
    paddingHorizontal: 20,
    width: "100%",
    padding: 0,
  },
  subtitleOuter: {
    alignItems: "center",
    marginTop: 4,
  },
  subtitleShadowShell: {
    borderRadius: 999,
    borderCurve: "continuous",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.021,
    shadowRadius: 8,
    elevation: 0,
  },
  subtitleCapsule: {
    borderRadius: 999,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
  },
  subtitleInput: {
    fontSize: 13,
    textAlign: "center",
    paddingVertical: 7,
    paddingHorizontal: 18,
    minWidth: 100,
  },
  imageBlock: {
    marginHorizontal: 35,
    marginBottom: ENTITY_DETAIL_SPACING.mediaToNextSection,
  },
  mediaShell: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 20,
    overflow: "hidden",
  },
  singleImageShell: {
    justifyContent: "center",
    alignItems: "center",
    borderStyle: "dashed",
  },
  stackGrid: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
  },
  stackCell: {
    width: "50%",
    height: "50%",
  },
  fullSize: {
    width: "100%",
    height: "100%",
  },
  placeholderGradient: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  stackCountBadge: {
    position: "absolute",
    bottom: 8,
    right: 8,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  stackCountText: {
    fontSize: 11,
    color: "#FFF",
    fontWeight: "600",
  },
  uploadPlaceholder: {
    alignItems: "center",
  },
  uploadPlus: {
    fontSize: 32,
    marginBottom: 8,
  },
  uploadText: {
    fontSize: 15,
  },
});
