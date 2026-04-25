import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { initDatabase } from "@shared/database/core";

export default function DatabaseReadyGate({ children }) {
  const [bootState, setBootState] = useState({ ready: false, error: null });

  useEffect(() => {
    let cancelled = false;

    initDatabase()
      .then(() => {
        if (!cancelled) {
          setBootState({ ready: true, error: null });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setBootState({ ready: false, error });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (bootState.ready) {
    return children;
  }

  return (
    <View style={styles.container}>
      {bootState.error ? (
        <>
          <Text style={styles.title}>数据库初始化失败</Text>
          <Text style={styles.message}>请重新打开 App，或导出日志排查数据文件。</Text>
        </>
      ) : (
        <ActivityIndicator color="#F5A623" size="small" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    backgroundColor: "#F4F5F9",
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  message: {
    color: "#8D9098",
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
    textAlign: "center",
  },
  title: {
    color: "#1C1D21",
    fontSize: 18,
    fontWeight: "700",
  },
});
