import React, { useRef, useEffect, useMemo } from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import { WebView } from "react-native-webview";
import { useTheme } from "../../context/ThemeContext";
import { buildGraphHtml } from "./graphViewHtml";

const { height: SCREEN_H } = Dimensions.get("window");

/**
 * GraphView — 基于 WebView + HTML5 Canvas 的关系图谱
 *
 * 为什么不用 SVG？
 * - SVG 每个节点都是原生 View，经过 JS Bridge → 极慢
 * - Canvas 直接 GPU 渲染，60fps 无压力
 * - 真正的无限画布，不存在白色边界
 *
 * 架构：
 * - d3-force 模拟 + Canvas 渲染全部在 WebView 内部运行
 * - 外部传入 nodes/links 数据（通过 injectedJavaScript）
 * - 节点点击通过 postMessage 回传给 React Native
 */
const GraphView = ({ nodes = [], links = [], onNodePress, transparentBg = false }) => {
  const { theme } = useTheme();
  const webviewRef = useRef(null);

  // 序列化数据给 WebView（只在 nodes/links 变化时重新构建）
  const graphDataJson = useMemo(() => {
    // 确保 id 都是字符串
    const safeNodes = nodes.map((n) => ({
      id: String(n.id),
      title: n.title || "无题",
      type: n.type || "default",
      connectionCount: n.connectionCount || 0,
      parent_id: n.parent_id == null ? null : String(n.parent_id),
      stage_id: n.stage_id == null ? null : String(n.stage_id),
      category_depth: n.category_depth ?? n.categoryDepth ?? null,
      categoryDepth: n.categoryDepth ?? n.category_depth ?? null,
      isUncategorizedEmergent: !!n.is_uncategorized_emergent,
      uncategorizedProgress: n.uncategorized_progress || 0,
    }));
    const safeLinks = links.map((l) => ({
      source: typeof l.source === "object" ? String(l.source.id) : String(l.source),
      target: typeof l.target === "object" ? String(l.target.id) : String(l.target),
      linkOrigin: l.link_origin || l.linkOrigin || null,
      relationKind: l.relation_kind || l.relationKind || "related",
      weight: l.weight || 1,
      createdAt: l.created_at || l.createdAt || null,
    }));
    return JSON.stringify({ nodes: safeNodes, links: safeLinks });
  }, [nodes, links]);

  const isDark = theme.dark;
  const bgColor = transparentBg ? "transparent" : isDark ? "#1C1C1E" : "#F5F5F7";

  const htmlContent = useMemo(
    () => buildGraphHtml({ bgColor, isDark }),
    [bgColor, isDark],
  );

  // Track the full dataset for init vs lightweight filter
  const fullDataRef = useRef(null);

  // When graphDataJson changes, decide: full init or lightweight filter
  useEffect(() => {
    if (!webviewRef.current || !graphDataJson) return;
    const currentData = JSON.parse(graphDataJson);

    // First load or structural change → full init
    if (!fullDataRef.current ||
        currentData.nodes.length > fullDataRef.current.nodeCount) {
      fullDataRef.current = {
        nodeCount: currentData.nodes.length,
        linkCount: currentData.links.length,
      };
      webviewRef.current.injectJavaScript(`
        try {
          window.initGraphData(${JSON.stringify(graphDataJson)});
        } catch(e) { console.error(e); }
        true;
      `);
    } else {
      // Timeline filtering → lightweight visibility update
      const visibleIds = currentData.nodes.map(n => n.id);
      webviewRef.current.injectJavaScript(`
        try {
          window.updateTimeFilter(${JSON.stringify(JSON.stringify(visibleIds))});
        } catch(e) { console.error(e); }
        true;
      `);
    }
  }, [graphDataJson]);

  // 处理节点点击
  const handleMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === "nodePress" && onNodePress) {
        // 找到完整的 node 数据传回去
        const fullNode = nodes.find((n) => String(n.id) === String(data.nodeId));
        if (fullNode) {
          onNodePress(fullNode);
        }
      }
    } catch (e) {
      console.warn("GraphView message parse error:", e);
    }
  };

  // 在加载时直接注入数据（避免竞态）
  const injectedJS = `
        window.__GRAPH_DATA__ = ${graphDataJson};
        if (window.initGraphData) {
            window.initGraphData(JSON.stringify(window.__GRAPH_DATA__));
        }
        true;
    `;

  if (!nodes || nodes.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: bgColor }]}>
        <View style={styles.emptyContainer}>
          <View style={{ alignItems: "center", marginTop: SCREEN_H / 3 }}></View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView
        ref={webviewRef}
        originWhitelist={["*"]}
        source={{ html: htmlContent }}
        injectedJavaScript={injectedJS}
        onMessage={handleMessage}
        style={styles.webview}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        javaScriptEnabled={true}
        domStorageEnabled={false}
        // 性能优化
        androidLayerType="hardware"
        androidHardwareAccelerationDisabled={false}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: "hidden",
  },
  webview: {
    flex: 1,
    backgroundColor: "transparent",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});

export default GraphView;
