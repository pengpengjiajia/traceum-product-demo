import React, { useRef, useEffect, useMemo } from 'react';
import { View, StyleSheet, Dimensions, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { useTheme } from '../../context/ThemeContext';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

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
        const safeNodes = nodes.map(n => ({
            id: String(n.id),
            title: n.title || '无题',
            type: n.type || 'default',
            connectionCount: n.connectionCount || 0,
        }));
        const safeLinks = links.map(l => ({
            source: typeof l.source === 'object' ? String(l.source.id) : String(l.source),
            target: typeof l.target === 'object' ? String(l.target.id) : String(l.target),
        }));
        return JSON.stringify({ nodes: safeNodes, links: safeLinks });
    }, [nodes, links]);

    const isDark = theme.dark;
    const bgColor = transparentBg ? 'transparent' : (isDark ? '#1C1C1E' : '#F5F5F7');

    // 构建完整的 HTML 页面（包含 d3-force + Canvas 渲染 + 手势处理）
    const htmlContent = useMemo(() => `
<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  html, body { width:100%; height:100%; overflow:hidden; background:${bgColor}; touch-action:none; }
  canvas { display:block; width:100%; height:100%; }
</style>
</head>
<body>
<canvas id="c"></canvas>
<script>
// =============================================
// d3-force 精简版（只用到的力模拟核心）
// 内嵌避免网络请求，保证离线可用
// =============================================
${D3_FORCE_MINI}

// =============================================
// 图谱渲染引擎
// =============================================
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const dpr = window.devicePixelRatio || 2;

let W = window.innerWidth;
let H = window.innerHeight;

function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
window.addEventListener('resize', resize);

// --- 颜色映射 ---
const COLORS = {
    item: '#E07A5F', category: '#E07A5F',
    thought: '#8E9EAB', diary: '#8E9EAB',
    habit: '#5C8EBC', goal: '#5C8EBC', stage: '#5C8EBC', project: '#5C8EBC',
    default: '#999999'
};
const BASE_R = {
    goal: 4, category: 2, stage: 2.5, project: 2.5,
    habit: 2.5, thought: 2, diary: 2, item: 1.5, default: 2
};

function getR(n) {
    const base = BASE_R[n.type] || BASE_R.default;
    // 每个连接 +0.3，上限 +5（避免巨大节点）
    return base + Math.min((n.connectionCount || 0) * 0.3, 5);
}

// --- 相机（平移 + 缩放）---
let camX = 0, camY = 0, camScale = 1;

// --- 数据 ---
let nodes = [];
let links = [];
let sim = null;
let simRunning = false;

// --- 径向圈层映射 ---
// 中心(0)：规划（goal/project/habit/stage）— 核心
// 内圈(100)：想法（thought/diary）— 围绕核心
// 外圈(220)：实体（item/category）— 最外层
function getRingRadius(type) {
    if (['goal', 'project', 'habit', 'stage'].includes(type)) return 40;
    if (['thought', 'diary'].includes(type)) return 120;
    return 240;
}

function initGraph(data) {
    // 构建邻接表
    const adj = {};
    data.nodes.forEach(n => { adj[n.id] = []; });
    data.links.forEach(l => {
        const s = typeof l.source === 'object' ? l.source.id : l.source;
        const t = typeof l.target === 'object' ? l.target.id : l.target;
        if (adj[s]) adj[s].push(t);
        if (adj[t]) adj[t].push(s);
    });

    // 按圈层分组
    const ringGroups = {};
    const nodeMap = {};
    data.nodes.forEach(n => {
        nodeMap[n.id] = n;
        const r = getRingRadius(n.type);
        if (!ringGroups[r]) ringGroups[r] = [];
        ringGroups[r].push(n);
    });

    // BFS 排序：在每个环内，从最多连接的节点开始 BFS，相连的节点排在一起
    function bfsOrder(ringNodes) {
        if (ringNodes.length === 0) return [];
        const ringIds = new Set(ringNodes.map(n => n.id));
        // 按连接数排序，最多连接的先开始
        const sorted = [...ringNodes].sort((a, b) => (adj[b.id]?.length || 0) - (adj[a.id]?.length || 0));
        const visited = new Set();
        const ordered = [];

        for (const startNode of sorted) {
            if (visited.has(startNode.id)) continue;
            const queue = [startNode];
            visited.add(startNode.id);
            while (queue.length > 0) {
                const curr = queue.shift();
                ordered.push(curr);
                // 优先遍历同环的邻居
                const neighbors = (adj[curr.id] || [])
                    .filter(nid => ringIds.has(nid) && !visited.has(nid));
                // 按连接数排序邻居（多连接的先）
                neighbors.sort((a, b) => (adj[b]?.length || 0) - (adj[a]?.length || 0));
                neighbors.forEach(nid => {
                    visited.add(nid);
                    queue.push(nodeMap[nid]);
                });
            }
        }
        return ordered;
    }

    // 处理跨圈对齐：计算每个节点的"目标角度"（基于其跨圈邻居的平均角度）
    const nodeAngles = {}; // id -> angle

    // 按环从内到外处理（内环先确定角度，外环对齐内环）
    const ringKeys = Object.keys(ringGroups).map(Number).sort((a, b) => a - b);

    nodes = [];
    for (const ringR of ringKeys) {
        const ordered = bfsOrder(ringGroups[ringR]);
        const count = ordered.length;

        // 如果内环已定位，计算每个节点应该对齐的角度
        const targetAngles = {};
        ordered.forEach(n => {
            const crossNeighbors = (adj[n.id] || []).filter(nid => nodeAngles[nid] != null);
            if (crossNeighbors.length > 0) {
                // 用跨圈邻居的平均角度作为目标
                let sinSum = 0, cosSum = 0;
                crossNeighbors.forEach(nid => {
                    sinSum += Math.sin(nodeAngles[nid]);
                    cosSum += Math.cos(nodeAngles[nid]);
                });
                targetAngles[n.id] = Math.atan2(sinSum, cosSum);
            }
        });

        // 有目标角度的节点：按目标角度排序，插入到 BFS 顺序里
        // 没有目标角度的：保持 BFS 顺序
        const withTarget = ordered.filter(n => targetAngles[n.id] != null);
        const withoutTarget = ordered.filter(n => targetAngles[n.id] == null);

        // 最终排序：有目标角度的按角度排，无目标角度的 BFS 穿插
        withTarget.sort((a, b) => targetAngles[a.id] - targetAngles[b.id]);
        const finalOrder = [];
        let wi = 0, woi = 0;
        // 简单策略：先放有目标角度的，再把无目标的均匀穿插
        for (const n of withTarget) finalOrder.push(n);
        for (const n of withoutTarget) finalOrder.push(n);

        finalOrder.forEach((n, i) => {
            const angle = (i / count) * Math.PI * 2;
            const radius = ringR + (Math.random() - 0.5) * 10;
            nodeAngles[n.id] = angle;
            nodes.push({
                ...n,
                x: Math.cos(angle) * radius,
                y: Math.sin(angle) * radius,
                vx: 0, vy: 0,
                ring: ringR,
            });
        });
    }

    links = data.links.map(l => ({...l}));
    sim = createSimulation(nodes, links);
    simRunning = true;
    camX = 0;
    camY = 0;
    camScale = 1;
}

// --- 力模拟（径向约束 + 强链接聚合）---
function createSimulation(nodes, links) {
    const nodeMap = {};
    nodes.forEach(n => { nodeMap[n.id] = n; });
    const resolvedLinks = links.map(l => ({
        source: nodeMap[typeof l.source === 'object' ? l.source.id : l.source],
        target: nodeMap[typeof l.target === 'object' ? l.target.id : l.target],
    })).filter(l => l.source && l.target);

    let alpha = 1;
    const alphaDecay = 0.015;
    const velDecay = 0.5;

    function tick() {
        if (alpha < 0.003) { simRunning = false; return; }
        alpha *= (1 - alphaDecay);

        // === 第 1 步：径向约束（维持圈层结构）===
        for (const n of nodes) {
            const targetR = n.ring;
            const dist = Math.sqrt(n.x * n.x + n.y * n.y) || 0.1;
            const diff = dist - targetR;
            const ux = n.x / dist;
            const uy = n.y / dist;
            n.vx = (n.vx||0) - ux * diff * 0.15;
            n.vy = (n.vy||0) - uy * diff * 0.15;
        }

        // === 第 2 步：同圈角度排斥（均匀分布）===
        for (let i = 0; i < nodes.length; i++) {
            if (nodes[i].ring === 0) continue;
            for (let j = i + 1; j < nodes.length; j++) {
                if (nodes[j].ring !== nodes[i].ring) continue;
                const dx = nodes[j].x - nodes[i].x;
                const dy = nodes[j].y - nodes[i].y;
                const d = Math.sqrt(dx*dx + dy*dy) || 0.1;
                const minDist = 25;
                if (d < minDist) {
                    const f = (minDist - d) / d * 0.5;
                    nodes[i].vx -= dx * f;
                    nodes[i].vy -= dy * f;
                    nodes[j].vx += dx * f;
                    nodes[j].vy += dy * f;
                }
            }
        }

        // === 第 3 步：全局排斥（防重叠）===
        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                const dx = nodes[j].x - nodes[i].x;
                const dy = nodes[j].y - nodes[i].y;
                const d2 = dx*dx + dy*dy;
                const d = Math.sqrt(d2) || 0.1;
                const minD = 12;
                if (d < minD) {
                    const f = (minD - d) / d * 0.3;
                    nodes[i].vx -= dx * f;
                    nodes[i].vy -= dy * f;
                    nodes[j].vx += dx * f;
                    nodes[j].vy += dy * f;
                } else {
                    const f = -40 * alpha / d2;
                    nodes[i].vx += (dx/d) * f;
                    nodes[i].vy += (dy/d) * f;
                    nodes[j].vx -= (dx/d) * f;
                    nodes[j].vy -= (dy/d) * f;
                }
            }
        }

        // === 第 4 步：链接力（加强版 — 让相关节点靠近）===
        for (const l of resolvedLinks) {
            const s = l.source, t = l.target;
            const dx = t.x - s.x;
            const dy = t.y - s.y;
            const d = Math.sqrt(dx*dx + dy*dy) || 0.1;

            if (s.ring === t.ring && s.ring > 0) {
                // 同圈：强力沿弧线拉近（比原来强 2.5 倍）
                const sAngle = Math.atan2(s.y, s.x);
                const tAngle = Math.atan2(t.y, t.x);
                let angleDiff = tAngle - sAngle;
                while (angleDiff > Math.PI) angleDiff -= 2*Math.PI;
                while (angleDiff < -Math.PI) angleDiff += 2*Math.PI;
                const f = angleDiff * 2.0 * alpha;
                s.vx += (-Math.sin(sAngle)) * f;
                s.vy += (Math.cos(sAngle)) * f;
                t.vx -= (-Math.sin(tAngle)) * f;
                t.vy -= (Math.cos(tAngle)) * f;
            } else {
                // 跨圈：中等拉力（让相关节点径向对齐）
                const f = (d - 60) * 0.02 * alpha;
                s.vx += (dx/d) * f;
                s.vy += (dy/d) * f;
                t.vx -= (dx/d) * f;
                t.vy -= (dy/d) * f;
            }
        }

        // === 积分 ===
        for (const n of nodes) {
            if (n.fx != null) { n.x = n.fx; n.vx = 0; }
            else {
                n.vx *= (1 - velDecay);
                n.x += n.vx;
            }
            if (n.fy != null) { n.y = n.fy; n.vy = 0; }
            else {
                n.vy *= (1 - velDecay);
                n.y += n.vy;
            }
        }
    }

    return { tick, restart: () => { alpha = 0.3; simRunning = true; }, setAlpha: (a) => { alpha = a; } };
}

// --- 渲染 ---
const isDark = ${isDark ? 'true' : 'false'};
const linkColor = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';
const labelColor = isDark ? '#AAA' : '#888';
const bgColor = '${bgColor}';

function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, W, H);

    // 应用相机变换
    ctx.save();
    ctx.translate(W/2 + camX, H/2 + camY);
    ctx.scale(camScale, camScale);

    // 画线
    ctx.strokeStyle = linkColor;
    ctx.lineWidth = 0.5 / camScale;
    const nodeMap = {};
    nodes.forEach(n => { nodeMap[n.id] = n; });
    for (const l of links) {
        const s = typeof l.source === 'object' ? l.source : nodeMap[l.source];
        const t = typeof l.target === 'object' ? l.target : nodeMap[l.target];
        if (!s || !t) continue;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(t.x, t.y);
        ctx.stroke();
    }

    // 画节点
    for (const n of nodes) {
        const r = getR(n);
        const color = COLORS[n.type] || COLORS.default;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.globalAlpha = n.connectionCount > 0 ? 1 : 0.6;
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    // 标签渐入渐出（Obsidian 风格）
    // camScale 1.0 → opacity 0（不可见）
    // camScale 1.5 → opacity 0.5（半透明）
    // camScale 2.0+ → opacity 1（完全可见）
    const labelFadeStart = 1.0;
    const labelFadeFull = 2.0;
    const labelOpacity = Math.max(0, Math.min(1,
        (camScale - labelFadeStart) / (labelFadeFull - labelFadeStart)
    ));
    if (labelOpacity > 0.01) {
        ctx.font = (10 / camScale) + 'px -apple-system, sans-serif';
        ctx.fillStyle = labelColor;
        ctx.textAlign = 'center';
        ctx.globalAlpha = labelOpacity;
        for (const n of nodes) {
            const r = getR(n);
            ctx.fillText(n.title, n.x, n.y + r + 10/camScale);
        }
        ctx.globalAlpha = 1;
    }

    ctx.restore();
}

// --- 动画循环 ---
function loop() {
    if (simRunning && sim) {
        sim.tick();
        sim.tick(); // 两步加速收敛
    }
    draw();
    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// --- 手势处理 ---
let touches = {};
let dragNode = null;
let dragStartX = 0, dragStartY = 0; // 记录拖动起始屏幕位置
let lastPanX = 0, lastPanY = 0;
let lastDist = 0;
let gestureType = null; // 'pan' | 'drag' | 'pinch'

function screenToWorld(sx, sy) {
    return {
        x: (sx - W/2 - camX) / camScale,
        y: (sy - H/2 - camY) / camScale
    };
}

function findNode(wx, wy) {
    for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
        const r = getR(n) + 15/camScale; // 增加触摸区域
        if (Math.hypot(wx - n.x, wy - n.y) < r) return n;
    }
    return null;
}

canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const ts = e.touches;

    if (ts.length === 2) {
        gestureType = 'pinch';
        lastDist = Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
        lastPanX = (ts[0].clientX + ts[1].clientX) / 2;
        lastPanY = (ts[0].clientY + ts[1].clientY) / 2;
        if (dragNode) { dragNode.fx = null; dragNode.fy = null; dragNode = null; }
        return;
    }

    const t = ts[0];
    const w = screenToWorld(t.clientX, t.clientY);

    // 缩小到阈值以下不拖节点
    if (camScale >= 0.8) {
        const hit = findNode(w.x, w.y);
        if (hit) {
            gestureType = 'drag';
            dragNode = hit;
            dragStartX = t.clientX;
            dragStartY = t.clientY;
            hit.fx = hit.x;
            hit.fy = hit.y;
            if (sim) { sim.restart(); simRunning = true; }
            return;
        }
    }

    gestureType = 'pan';
    lastPanX = t.clientX;
    lastPanY = t.clientY;
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const ts = e.touches;

    if (gestureType === 'pinch' && ts.length === 2) {
        const dist = Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
        const cx = (ts[0].clientX + ts[1].clientX) / 2;
        const cy = (ts[0].clientY + ts[1].clientY) / 2;

        // 缩放（固定焦点）
        const factor = dist / lastDist;
        const newScale = Math.max(0.1, Math.min(8, camScale * factor));

        // 焦点对齐
        const focalX = cx - W/2;
        const focalY = cy - H/2;
        camX = focalX + (camX - focalX) * (newScale / camScale) + (cx - lastPanX);
        camY = focalY + (camY - focalY) * (newScale / camScale) + (cy - lastPanY);
        camScale = newScale;

        lastDist = dist;
        lastPanX = cx;
        lastPanY = cy;
        return;
    }

    if (gestureType === 'drag' && dragNode && ts.length === 1) {
        const w = screenToWorld(ts[0].clientX, ts[0].clientY);
        dragNode.fx = w.x;
        dragNode.fy = w.y;
        return;
    }

    if (gestureType === 'pan' && ts.length === 1) {
        camX += ts[0].clientX - lastPanX;
        camY += ts[0].clientY - lastPanY;
        lastPanX = ts[0].clientX;
        lastPanY = ts[0].clientY;
    }
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
    e.preventDefault();

    if (gestureType === 'drag' && dragNode) {
        // 用屏幕像素距离判断：移动 < 10px = 点击，否则 = 拖拽
        if (e.changedTouches.length > 0) {
            const t = e.changedTouches[0];
            const screenDist = Math.hypot(t.clientX - dragStartX, t.clientY - dragStartY);
            if (screenDist < 10) {
                // 点击 → 通知 RN
                window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'nodePress',
                    nodeId: dragNode.id,
                    nodeType: dragNode.type
                }));
            }
        }
        dragNode.fx = null;
        dragNode.fy = null;
        dragNode = null;
        if (sim) sim.setAlpha(0);
    }

    gestureType = null;
    if (e.touches.length === 0) {
        dragNode = null;
    }
}, { passive: false });

// --- 接收数据 ---
window.initGraphData = function(json) {
    try {
        const data = JSON.parse(json);
        initGraph(data);
    } catch(e) { console.error(e); }
};

// 如果数据已经注入，初始化
if (window.__GRAPH_DATA__) {
    initGraph(window.__GRAPH_DATA__);
}
</script>
</body>
</html>
    `, [isDark, bgColor, transparentBg]);

    // 当 graphDataJson 变化时，注入到 WebView
    useEffect(() => {
        if (webviewRef.current && graphDataJson) {
            webviewRef.current.injectJavaScript(`
                try {
                    window.initGraphData('${graphDataJson.replace(/'/g, "\\'")}');
                } catch(e) { console.error(e); }
                true;
            `);
        }
    }, [graphDataJson]);

    // 处理节点点击
    const handleMessage = (event) => {
        try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === 'nodePress' && onNodePress) {
                // 找到完整的 node 数据传回去
                const fullNode = nodes.find(n => String(n.id) === String(data.nodeId));
                if (fullNode) {
                    onNodePress(fullNode);
                }
            }
        } catch (e) {
            console.warn('GraphView message parse error:', e);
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
                    <View style={{ alignItems: 'center', marginTop: SCREEN_H / 3 }}>
                    </View>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <WebView
                ref={webviewRef}
                originWhitelist={['*']}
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

// d3-force 精简内嵌版 — 空字符串（我们内嵌了自己的力模拟）
const D3_FORCE_MINI = '';

const styles = StyleSheet.create({
    container: {
        flex: 1,
        overflow: 'hidden',
    },
    webview: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default GraphView;
