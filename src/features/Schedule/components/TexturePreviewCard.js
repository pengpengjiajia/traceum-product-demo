import React from "react";
import { View, Text, StyleSheet } from "react-native";

import Bounceable from "@shared/components/ui/Bounceable";

export default function TexturePreviewCard({
  texturePreview,
  onClose,
  onOpenThought,
  onOpenDiary,
}) {
  if (!texturePreview) return null;

  return (
    <Bounceable
      onPress={onClose}
      style={{
        backgroundColor: "#FEFEFE",
        borderRadius: 20,
        marginTop: 6,
        marginHorizontal: 4,
        paddingVertical: 12,
        paddingHorizontal: 16,
        shadowColor: "#1C1C1E",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: "rgba(150, 150, 150, 0.12)",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginBottom: 8,
        }}
      >
        <Text style={{ fontSize: 13, fontWeight: "600", color: "#8E8E93" }}>
          {texturePreview.date}
        </Text>
        <Text style={{ fontSize: 11, color: "#C7C7CC" }}>轻触关闭</Text>
      </View>

      {texturePreview.thoughts.length > 0 && (
        <View style={{ marginBottom: texturePreview.diaries.length > 0 ? 8 : 0 }}>
          {texturePreview.thoughts.map((thought) => (
            <Bounceable
              key={thought.id}
              onPress={() => onOpenThought(thought)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 5,
              }}
            >
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: "#5AC8FA",
                  marginRight: 8,
                }}
              />
              <Text numberOfLines={1} style={{ fontSize: 15, color: "#1C1C1E", flex: 1 }}>
                {thought.title || "无题"}
              </Text>
            </Bounceable>
          ))}
        </View>
      )}

      {texturePreview.diaries.length > 0 && (
        <View>
          {texturePreview.diaries.map((diary) => (
            <Bounceable
              key={diary.id}
              onPress={() => onOpenDiary(diary)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 5,
              }}
            >
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: "#8E8E93",
                  marginRight: 8,
                }}
              />
              <Text numberOfLines={1} style={{ fontSize: 15, color: "#1C1C1E", flex: 1 }}>
                {diary.title || "无题日记"}
              </Text>
            </Bounceable>
          ))}
        </View>
      )}
    </Bounceable>
  );
}
