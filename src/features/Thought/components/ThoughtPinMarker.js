import React from "react";
import { StyleSheet, View } from "react-native";

export default function ThoughtPinMarker({ style }) {
  return (
    <View style={[styles.marker, style]} pointerEvents="none">
      <View style={styles.needle} />
      <View style={styles.head}>
        <View style={styles.dot} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  marker: {
    width: 7,
    height: 22,
    alignItems: "center",
    flexShrink: 0,
  },
  needle: {
    position: "absolute",
    top: 6,
    width: 1.4,
    height: 16,
    borderRadius: 1,
    backgroundColor: "#3C3C43",
  },
  head: {
    position: "absolute",
    top: 0,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#3C3C43",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.14,
    shadowRadius: 1.5,
    elevation: 2,
  },
  dot: {
    width: 1.8,
    height: 1.8,
    borderRadius: 0.9,
    backgroundColor: "#F4F5F9",
    opacity: 0.9,
  },
});
