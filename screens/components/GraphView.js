import React, { useEffect, useState, useRef } from 'react';
import { View, Dimensions, StyleSheet, PanResponder, Animated, Text } from 'react-native';
import Svg, { Circle, Line, Text as SvgText, G } from 'react-native-svg';
import * as d3 from 'd3-force';
import { useTheme } from '../../context/ThemeContext';

const { width, height } = Dimensions.get('window');

// --- Giant Canvas Settings ---
const CANVAS_MULTIPLIER = 5;
const CANVAS_WIDTH = width * CANVAS_MULTIPLIER;
const CANVAS_HEIGHT = height * CANVAS_MULTIPLIER;
// Center of the giant canvas
const CENTER_X = CANVAS_WIDTH / 2;
const CENTER_Y = CANVAS_HEIGHT / 2;
// Initial offset to center the giant canvas on the screen
const INITIAL_OFFSET_X = (width - CANVAS_WIDTH) / 2;
const INITIAL_OFFSET_Y = (height - CANVAS_HEIGHT) / 2;

const NODE_COLORS = {
    item: '#4A90E2',       // 物品 - 蓝色
    thought: '#F5A623',    // 想法 - 橙色
    diary: '#F5A623',      // 日记 (兼容旧数据)
    habit: '#7ED321',      // 行动 - 绿色
    goal: '#BD10E0',       // 长期目标 - 紫色
    stage: '#9B59B6',      // 目标阶段 - 淡紫色
    project: '#E74C3C',    // 个人项目 - 红色
    concept: '#9013FE',
    category: '#FFD700',   // 分类 - 金色
    default: '#999999'
};

const NODE_RADIUS = {
    goal: 14,
    category: 12,          // 分类比物品大，比目标小
    stage: 10,
    project: 9,
    default: 7
};
const FONT_SIZE = 9;

const GraphView = ({ nodes = [], links = [], onNodePress }) => {
    const { theme } = useTheme();
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const graphDataRef = useRef({ nodes: [], links: [] }); // Ref to access latest data in PanResponder
    const [tick, setTick] = useState(0);

    // Sync Ref
    useEffect(() => {
        graphDataRef.current = graphData;
    }, [graphData]);


    // --- Animation Values ---
    // pan: The Top-Left coordinate of the Giant Canvas relative to the Container
    const pan = useRef(new Animated.ValueXY({ x: INITIAL_OFFSET_X, y: INITIAL_OFFSET_Y })).current;
    // scale: The zoom level
    const scale = useRef(new Animated.Value(1)).current;

    // --- Transform Compensation (Fix Center Origin) ---
    // RN scales from center (CW/2, CH/2). We want Top-Left (0,0) origin logic.
    // Shift = (Size / 2) * (Scale - 1)
    // We ADD this shift to TranslateX/Y to push the logic back to Top-Left.
    const compensateX = Animated.multiply(
        Animated.add(scale, -1),
        CANVAS_WIDTH / 2
    );
    const compensateY = Animated.multiply(
        Animated.add(scale, -1),
        CANVAS_HEIGHT / 2
    );

    // The actual values passed to style transform
    const translateX = Animated.add(pan.x, compensateX);
    const translateY = Animated.add(pan.y, compensateY);

    // Trackers for math execution
    const _pan = useRef({ x: INITIAL_OFFSET_X, y: INITIAL_OFFSET_Y });
    const _scale = useRef(1);

    useEffect(() => {
        const panListener = pan.addListener((value) => _pan.current = value);
        const scaleListener = scale.addListener((value) => _scale.current = value.value);
        return () => {
            pan.removeAllListeners();
            scale.removeAllListeners();
        };
    }, []);

    // --- D3 Simulation ---
    const simulation = useRef(null);
    useEffect(() => {
        if (!nodes) return;
        const simNodes = nodes.map(n => ({ ...n }));
        const simLinks = links.map(l => ({ ...l }));

        simulation.current = d3.forceSimulation(simNodes)
            .force("link", d3.forceLink(simLinks).id(d => d.id).distance(50))
            .force("charge", d3.forceManyBody().strength(-100))
            .force("center", d3.forceCenter(CENTER_X, CENTER_Y))
            .force("collide", d3.forceCollide(18));

        simulation.current.on("tick", () => setTick(t => t + 1));
        setGraphData({ nodes: simNodes, links: simLinks });

        return () => simulation.current && simulation.current.stop();
    }, [nodes, links]);


    // --- View Measurement (Fix for Coordinate Drift) ---
    const containerRef = useRef(null);
    const viewOffset = useRef({ x: 0, y: 0 });

    const measureContainer = () => {
        containerRef.current?.measure((x, y, width, height, pageX, pageY) => {
            viewOffset.current = { x: pageX || 0, y: pageY || 0 };
        });
    };

    const getLocalPoint = (e) => {
        return {
            x: e.pageX - viewOffset.current.x,
            y: e.pageY - viewOffset.current.y
        };
    };

    // --- Gesture Handling ---
    const isDraggingNode = useRef(false);
    const draggedNodeId = useRef(null);

    // Pinch trackers
    const initialPinchDist = useRef(null);
    const initialPinchCenter = useRef(null); // {x, y} in Container Space
    const startScale = useRef(1);
    const startPan = useRef({ x: 0, y: 0 });

    const getPinchInfo = (touches) => {
        const [t1, t2] = touches;
        const dist = Math.sqrt(Math.pow(t1.pageX - t2.pageX, 2) + Math.pow(t1.pageY - t2.pageY, 2));
        // We need center relative to the CONTAINER (this view).
        // pageX includes header. locationX is simpler if attached to this View.
        // But locationX behaves oddly on Android sometimes.
        // Let's rely on locationX/Y from the nativeEvent of the *Container*.
        // NOTE: touches[0].locationX is not reliable in all RN versions.
        // Safest: Use PageX and treat the GraphView container as filling the screen (or calculate offset).
        // For now, let's use locationX/Y from the gesture event which usually matches touch center.

        // Actually, just approximating center using pageX is fine if we only care about relative movement,
        // BUT for "Zoom to Point", we need the exact point on the Canvas.

        const p1 = getLocalPoint(t1);
        const p2 = getLocalPoint(t2);

        const cx = (p1.x + p2.x) / 2;
        const cy = (p1.y + p2.y) / 2;
        return { dist, cx, cy };
    };

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,

            onPanResponderGrant: (evt, gestureState) => {
                measureContainer(); // Ensure offset is up-to-date
                const touchCount = evt.nativeEvent.touches.length;

                if (touchCount === 2) {
                    // Pinch Start
                    const { dist, cx, cy } = getPinchInfo(evt.nativeEvent.touches);
                    initialPinchDist.current = dist;
                    initialPinchCenter.current = { x: cx, y: cy };
                    startScale.current = _scale.current;
                    startPan.current = { x: _pan.current.x, y: _pan.current.y };
                    isDraggingNode.current = false;
                    return;
                }

                // Single Touch
                const { x: localX, y: localY } = getLocalPoint(evt.nativeEvent);

                // Coordinate Transform to Canvas Space for Hit Testing
                // CanvasPoint = (ScreenPoint - Pan) / Scale
                const canvasX = (localX - _pan.current.x) / _scale.current;
                const canvasY = (localY - _pan.current.y) / _scale.current;

                let hitNode = null;
                // Use ref to get latest nodes
                const currentNodes = graphDataRef.current.nodes;

                for (const n of currentNodes) {
                    // Use a slightly larger hit radius for better UX
                    const r = ((NODE_RADIUS[n.type] || NODE_RADIUS.default) + 20);
                    if (Math.hypot(canvasX - n.x, canvasY - n.y) < r) {
                        hitNode = n;
                        break;
                    }
                }

                if (hitNode) {
                    isDraggingNode.current = true;
                    draggedNodeId.current = hitNode.id;
                    // Lock node position
                    hitNode.fx = hitNode.x;
                    hitNode.fy = hitNode.y;
                    if (simulation.current) simulation.current.alphaTarget(0.3).restart();
                } else {
                    isDraggingNode.current = false;
                    draggedNodeId.current = null;
                    startPan.current = { x: _pan.current.x, y: _pan.current.y };
                }
            },

            onPanResponderMove: (evt, gestureState) => {
                const touchCount = evt.nativeEvent.touches.length;

                if (touchCount === 2 && initialPinchDist.current) {
                    // --- Zooming ---
                    const { dist, cx, cy } = getPinchInfo(evt.nativeEvent.touches);
                    const scaleFactor = dist / initialPinchDist.current;
                    const newScale = Math.max(0.1, Math.min(5, startScale.current * scaleFactor));

                    // Fixed Point Zoom Math
                    // P_canvas = (Center_screen - Pan_old) / Scale_old
                    // Pan_new = Center_screen - P_canvas * Scale_new
                    const focalX = initialPinchCenter.current.x;
                    const focalY = initialPinchCenter.current.y;

                    const Px = (focalX - startPan.current.x) / startScale.current;
                    const Py = (focalY - startPan.current.y) / startScale.current;

                    const newPanX = focalX - Px * newScale;
                    const newPanY = focalY - Py * newScale;

                    // Add translation from pinch center movement
                    const pinchMoveX = cx - focalX;
                    const pinchMoveY = cy - focalY;

                    scale.setValue(newScale);
                    pan.setValue({ x: newPanX + pinchMoveX, y: newPanY + pinchMoveY });
                    return;
                }

                if (isDraggingNode.current && draggedNodeId.current) {
                    // --- Drag Node ---
                    const { x: localX, y: localY } = getLocalPoint(evt.nativeEvent);
                    const node = graphDataRef.current.nodes.find(n => n.id === draggedNodeId.current);
                    if (node) {
                        const canvasX = (localX - _pan.current.x) / _scale.current;
                        const canvasY = (localY - _pan.current.y) / _scale.current;
                        node.fx = canvasX;
                        node.fy = canvasY;
                    }
                } else if (touchCount === 1) {
                    // --- Pan Canvas ---
                    pan.setValue({
                        x: startPan.current.x + gestureState.dx,
                        y: startPan.current.y + gestureState.dy
                    });
                }
            },

            // Re-implementing Release to be cleaner for Tap
            onPanResponderRelease: (evt, gestureState) => {
                if (isDraggingNode.current && draggedNodeId.current) {
                    const node = graphDataRef.current.nodes.find(n => n.id === draggedNodeId.current);
                    if (node) {
                        node.fx = null;
                        node.fy = null;
                        if (simulation.current) simulation.current.alphaTarget(0);

                        // Tap logic: If minimal movement
                        if (Math.hypot(gestureState.dx, gestureState.dy) < 5) {
                            onNodePress && onNodePress(node);
                        }
                    }
                }
                isDraggingNode.current = false;
                draggedNodeId.current = null;
                initialPinchDist.current = null;
            },

            onPanResponderTerminate: () => {
                isDraggingNode.current = false;
                draggedNodeId.current = null;
            }
        })
    ).current;


    if (!nodes || nodes.length === 0) {
        return (
            <View style={styles.container}>
                <SvgText x={width / 2} y={height / 3} fill="#999" textAnchor="middle">
                    暂无关联数据
                </SvgText>
            </View>
        );
    }

    return (
        <View
            ref={containerRef}
            style={styles.container}
            {...panResponder.panHandlers}
            onLayout={measureContainer}
        >
            <Animated.View
                style={[
                    styles.canvas,
                    {
                        transform: [
                            { translateX: translateX },
                            { translateY: translateY },
                            { scale: scale }
                        ]
                    }
                ]}
            >
                <Svg width={CANVAS_WIDTH} height={CANVAS_HEIGHT} style={{ overflow: 'visible' }}>
                    {/* Links */}
                    {graphData.links.map((link, index) => (
                        <Line
                            key={`link-${index}`}
                            x1={link.source.x}
                            y1={link.source.y}
                            x2={link.target.x}
                            y2={link.target.y}
                            stroke={theme.dark ? '#555' : '#BBB'}
                            strokeWidth={Math.max(1, 1 / _scale.current)}
                        />
                    ))}

                    {/* Nodes */}
                    {graphData.nodes.map((node) => (
                        <G
                            key={`node-${node.id}`}
                            x={node.x}
                            y={node.y}
                        >
                            <Circle
                                r={NODE_RADIUS[node.type] || NODE_RADIUS.default}
                                fill={NODE_COLORS[node.type] || NODE_COLORS.default}
                                stroke="#FFF"
                                strokeWidth="1.5"
                            />
                            <SvgText
                                y={(NODE_RADIUS[node.type] || NODE_RADIUS.default) + 10}
                                fontSize={FONT_SIZE}
                                fill={theme.dark ? '#EEE' : '#333'}
                                textAnchor="middle"
                                fontWeight="600"
                            >
                                {node.title || node.id}
                            </SvgText>
                        </G>
                    ))}
                </Svg>
            </Animated.View>

            <View style={styles.controls}>
                <View style={[styles.hintBadge, { backgroundColor: theme.colors.card }]}>
                    <Text style={{ fontSize: 10, color: theme.colors.secondaryText }}>无限画布 · 双指缩放 · 拖拽自由布局</Text>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'transparent',
        overflow: 'hidden',
    },
    canvas: {
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
        // Ensure origin is top-left so our Translate/Scale math is simple
        // By default RN View origin is center for Transforms. 
        // BUT PanResponder math above assumed top-left.
        // We probably need to set origin? 
        // Actually, Animated.View style transform functions typically work around the center.
        // If we use `left`, `top` instead of translateX it changes layout.
        // Let's force origin to 0,0 via wrapping if needed, but 'transform' prop in style has no easy origin.
        // TRICK: We center content in CANVAS, but we want the View itself to pivot from 0,0?
        // No, standard Pinch logic usually assumes we compensate.
        // The logic `newPan = cx - P * newScale` IS the compensation for any pivot, provided Pan matches the Canvas Origin.
    },
    controls: {
        position: 'absolute',
        bottom: 10,
        right: 10,
        flexDirection: 'row',
    },
    hintBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 1,
    }
});

export default GraphView;
