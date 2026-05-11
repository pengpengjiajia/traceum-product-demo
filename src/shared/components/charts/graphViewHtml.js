const D3_FORCE_MINI = "";

export const buildGraphHtml = ({ bgColor, isDark }) => `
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
${D3_FORCE_MINI}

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

const NODE_COLORS = {
    item: '#CCD5DA', category: '#CCD5DA',
    thought: '#B5C5CD', diary: '#B5C5CD',
    goal: '#2C7BAF',
    project: '#5EA0CB',
    habit: '#92C2E0',
    stage: '#5EA0CB',
    default: '#AAAAAA'
};
const NODE_R = 2.8;
const CATEGORY_LEVEL_1_R = 3.6;
const CATEGORY_LEVEL_2_R = 3.4;
const CATEGORY_LEVEL_3_R = 3.2;
const GOAL_R = 4.2;
const PROJECT_R = 3.2;
const STAGE_R = 3.4;
const CATEGORY_ROOT_RING_OFFSET = 18;
const CATEGORY_DEPTH_RING_STEP = 12;
const CATEGORY_INNER_RING_OFFSET_MAX = 18;
const RINGS = {
    goalCore: 22,
    projectRing: 46,
    habitRing: 74,
    thoughtFirst: 125,
    itemSecond: 158,
};

function getCategoryDepth(n) {
    const rawDepth = Number(n.categoryDepth ?? n.category_depth ?? (n.parent_id ? 1 : 0));
    return Number.isFinite(rawDepth) ? Math.max(0, rawDepth) : 0;
}

function getCategoryRingRadius(node) {
    const depth = getCategoryDepth(node);
    const offset = Math.max(
        -CATEGORY_INNER_RING_OFFSET_MAX,
        CATEGORY_ROOT_RING_OFFSET - depth * CATEGORY_DEPTH_RING_STEP,
    );
    return RINGS.itemSecond + offset;
}

function getR(n = {}) {
    if (n.type === 'goal') return GOAL_R;
    if (n.type === 'project') return PROJECT_R;
    if (n.type === 'stage') return STAGE_R;
    if (n.type === 'category') {
        const depth = getCategoryDepth(n);
        if (depth === 0) return CATEGORY_LEVEL_1_R;
        if (depth === 1) return CATEGORY_LEVEL_2_R;
        if (depth === 2) return CATEGORY_LEVEL_3_R;
    }
    return NODE_R;
}

function getNodeColor(n) {
    return NODE_COLORS[n.type] || NODE_COLORS.default;
}

let camX = 0, camY = 0, camScale = 1;
let nodes = [];
let links = [];
let graphAdj = {};
let sim = null;
let simRunning = false;
let hasGraphInitialized = false;
const RING_START_ANGLE = -Math.PI / 2;
const RING_UNIFORM_TETHER = 1.05;
const GRAPH_INITIAL_SETTLE_ALPHA = 0.42;
const GRAPH_INITIAL_SETTLE_TICKS = 24;
const GRAPH_REFRESH_SETTLE_ALPHA = 0.18;
const GRAPH_REFRESH_SETTLE_TICKS = 12;
const GRAPH_ENTRY_ALPHA = 0.28;
const GRAPH_REFRESH_ALPHA = 0.14;
const GRAPH_DRAG_RESTART_ALPHA = 0.3;
const NODE_INITIAL_DRIFT_VELOCITY = 1.4;
const SAME_RING_LINK_PULL = 0.003;
const PLANNING_HIERARCHY_LINK_PULL = 0.03;
const CROSS_RING_LINK_PULL = 0.012;
const LAYOUT_EDGE_LENGTH_WEIGHT = 2;
const LAYOUT_CROSSING_PENALTY = 320;
const LAYOUT_NODE_INTRUSION_CLEARANCE = 12;
const LAYOUT_NODE_INTRUSION_PENALTY = 520;
const LAYOUT_STABILITY_WEIGHT = 0.02;
const LAYOUT_OPTIMIZATION_PASSES = 8;
const LAYOUT_MAX_SWAP_PAIRS = 600;
const HIERARCHY_RELATION_KINDS = ['plan_parent', 'stage_parent', 'stage_project', 'auto_goal_project'];

function getRingRadius(type, node) {
    if (type === 'category') {
        return getCategoryRingRadius(node);
    }
    if (type === 'goal') return RINGS.goalCore;
    if (type === 'project') return RINGS.projectRing;
    if (type === 'habit' || type === 'stage') return RINGS.habitRing;
    if (['thought', 'diary'].includes(type)) return RINGS.thoughtFirst;
    return RINGS.itemSecond;
}

function normalizeGraphAngle(angle) {
    while (angle > Math.PI) angle -= Math.PI * 2;
    while (angle < -Math.PI) angle += Math.PI * 2;
    return angle;
}

function shortestGraphAngle(from, to) {
    return normalizeGraphAngle(to - from);
}

function stableHash(value) {
    const str = String(value);
    let hash = 2166136261;
    for (let i = 0; i < str.length; i++) {
        hash ^= str.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
}

function initGraph(data) {
    const adj = {};
    graphAdj = adj;
    const nodeMap = {};
    const directedChildren = {};
    const directedParents = {};
    data.nodes.forEach(n => {
        adj[n.id] = [];
        nodeMap[n.id] = n;
    });
    data.links.forEach(l => {
        const s = typeof l.source === 'object' ? l.source.id : l.source;
        const t = typeof l.target === 'object' ? l.target.id : l.target;
        if (adj[s]) adj[s].push(t);
        if (adj[t]) adj[t].push(s);
        const relationKind = l.relationKind || l.relation_kind || l.linkOrigin || l.link_origin;
        if (HIERARCHY_RELATION_KINDS.includes(relationKind)) {
            if (!directedChildren[s]) directedChildren[s] = [];
            if (!directedParents[t]) directedParents[t] = [];
            directedChildren[s].push(t);
            directedParents[t].push(s);
        }
    });

    function normalizeAngle(angle) {
        return normalizeGraphAngle(angle);
    }

    function compareNodeIds(a, b) {
        const nodeA = nodeMap[a] || { id: a };
        const nodeB = nodeMap[b] || { id: b };
        const degreeDiff = (adj[b]?.length || 0) - (adj[a]?.length || 0);
        if (degreeDiff !== 0) return degreeDiff;
        return String(nodeA.title || nodeA.id).localeCompare(String(nodeB.title || nodeB.id));
    }

    function getHierarchyOrder(ringNodes) {
        if (ringNodes.length <= 1) return null;
        const ringIds = new Set(ringNodes.map(n => n.id));
        const hasHierarchyEdge = ringNodes.some(n =>
            (directedChildren[n.id] || []).some(id => ringIds.has(id))
            || (directedParents[n.id] || []).some(id => ringIds.has(id)),
        );
        if (!hasHierarchyEdge) return null;

        const visited = new Set();
        const ordered = [];
        const subtreeSizeMemo = {};
        const typeRank = { goal: 0, stage: 1, project: 2, habit: 3 };
        const rankNode = id => typeRank[nodeMap[id]?.type] ?? 9;
        const getSubtreeSize = (id, visiting = new Set()) => {
            if (subtreeSizeMemo[id] != null) return subtreeSizeMemo[id];
            if (visiting.has(id)) return 0;
            visiting.add(id);
            let size = 1;
            (directedChildren[id] || [])
                .filter(childId => ringIds.has(childId))
                .forEach(childId => { size += getSubtreeSize(childId, visiting); });
            visiting.delete(id);
            subtreeSizeMemo[id] = size;
            return size;
        };
        const sortHierarchyIds = ids => [...ids].sort((a, b) => {
            const rankDiff = rankNode(a) - rankNode(b);
            if (rankDiff !== 0) return rankDiff;
            const sizeDiff = getSubtreeSize(b) - getSubtreeSize(a);
            if (sizeDiff !== 0) return sizeDiff;
            return compareNodeIds(a, b);
        });
        const buildCenteredSequence = id => {
            if (visited.has(id) || !ringIds.has(id)) return [];
            visited.add(id);
            const children = sortHierarchyIds(
                (directedChildren[id] || []).filter(childId => ringIds.has(childId)),
            );
            const splitIndex = Math.floor(children.length / 2);
            return [
                ...children.slice(0, splitIndex).flatMap(buildCenteredSequence),
                nodeMap[id],
                ...children.slice(splitIndex).flatMap(buildCenteredSequence),
            ];
        };

        const rootIds = sortHierarchyIds(
            ringNodes
                .map(n => n.id)
                .filter(id => !(directedParents[id] || []).some(parentId => ringIds.has(parentId))),
        );
        rootIds.forEach(id => { ordered.push(...buildCenteredSequence(id)); });
        sortHierarchyIds(ringNodes.map(n => n.id))
            .forEach(id => { ordered.push(...buildCenteredSequence(id)); });
        return ordered.length === ringNodes.length ? ordered : null;
    }

    function circularMeanAngle(angles) {
        let sinSum = 0;
        let cosSum = 0;
        angles.forEach(angle => {
            sinSum += Math.sin(angle);
            cosSum += Math.cos(angle);
        });
        return Math.atan2(sinSum, cosSum);
    }

    function getStableRingOrder(ringNodes) {
        return [...ringNodes].sort((a, b) => {
            const typeRank = { goal: 0, project: 1, habit: 2, thought: 3, diary: 4, item: 5 };
            const rankDiff = (typeRank[a.type] ?? 9) - (typeRank[b.type] ?? 9);
            if (rankDiff !== 0) return rankDiff;
            const titleDiff = String(a.title || '').localeCompare(String(b.title || ''));
            if (titleDiff !== 0) return titleDiff;
            return compareNodeIds(a.id, b.id);
        });
    }

    // BFS traversal that groups connected nodes together on the ring.
    // Nodes in the same connected component are placed adjacent, preventing
    // long cross-graph lines between distant ring positions.
    function bfsComponentOrder(ringNodes) {
        if (ringNodes.length <= 1) return ringNodes;
        const ringIds = new Set(ringNodes.map(n => n.id));
        // Sort seeds by degree (hubs first) for stable deterministic ordering
        const sorted = [...ringNodes].sort((a, b) => {
            const degreeDiff = (adj[b.id]?.length || 0) - (adj[a.id]?.length || 0);
            if (degreeDiff !== 0) return degreeDiff;
            return String(a.title || a.id).localeCompare(String(b.title || b.id));
        });
        const visited = new Set();
        const ordered = [];

        for (const startNode of sorted) {
            if (visited.has(startNode.id)) continue;
            const queue = [startNode];
            visited.add(startNode.id);
            while (queue.length > 0) {
                const curr = queue.shift();
                ordered.push(curr);
                const neighbors = (adj[curr.id] || [])
                    .filter(nid => ringIds.has(nid) && !visited.has(nid));
                // Sort neighbors by degree for deterministic BFS order
                neighbors.sort((a, b) => (adj[b]?.length || 0) - (adj[a]?.length || 0));
                neighbors.forEach(nid => {
                    visited.add(nid);
                    queue.push(nodeMap[nid]);
                });
            }
        }
        return ordered;
    }

    function getRingOrder(ringNodes) {
        return getHierarchyOrder(ringNodes) || bfsComponentOrder(ringNodes);
    }

    function getRingStartAngle(ringR) {
        const stableOffset = ((stableHash('ring:' + ringR) % 1000) / 1000 - 0.5) * 0.08;
        return normalizeAngle(RING_START_ANGLE + stableOffset);
    }

    function positiveAngleDelta(angle, startAngle) {
        const delta = normalizeAngle(angle - startAngle);
        return delta < 0 ? delta + Math.PI * 2 : delta;
    }

    function getSlotsForRing(ringR, count) {
        const startAngle = getRingStartAngle(ringR);
        const step = Math.PI * 2 / Math.max(count, 1);
        return Array.from({ length: count }, (_, index) => {
            const angle = normalizeAngle(startAngle + index * step);
            return {
                angle,
                x: Math.cos(angle) * ringR,
                y: Math.sin(angle) * ringR,
            };
        });
    }

    function getNaturalRingBandWidth(ringR) {
        if (ringR <= RINGS.habitRing) return 8;
        if (ringR <= RINGS.thoughtFirst) return 16;
        return 14;
    }

    function getNaturalSlotPlacement(node, slot, ringR, count, index) {
        const step = Math.PI * 2 / Math.max(count, 1);
        const angleSpread = Math.min(0.34, step * 0.62);
        const bandWidth = getNaturalRingBandWidth(ringR);
        const angleSeed = (stableHash(node.id + ':angle') % 10000) / 10000;
        const radiusSeed = (stableHash(node.id + ':radius') % 10000) / 10000;
        const wave = Math.sin(index * 2.399963229728653 + angleSeed * Math.PI * 2) * bandWidth * 0.2;
        const angleJitter = (angleSeed - 0.5) * angleSpread;
        const radiusJitter = (radiusSeed - 0.5) * bandWidth + wave;
        const angle = normalizeAngle(slot.angle + angleJitter);
        const radius = Math.max(18, ringR + radiusJitter);
        return {
            angle,
            radius,
            x: Math.cos(angle) * radius,
            y: Math.sin(angle) * radius,
        };
    }

    function getNearestSlotIndex(angle, ringR, count) {
        if (count <= 1) return 0;
        const startAngle = getRingStartAngle(ringR);
        const step = Math.PI * 2 / count;
        return Math.max(0, Math.min(count - 1, Math.round(positiveAngleDelta(angle, startAngle) / step) % count));
    }

    function circularIndexDistance(a, b, count) {
        const raw = Math.abs(a - b);
        return Math.min(raw, count - raw);
    }

    function getLinkEndId(value) {
        return String(value && typeof value === 'object' ? value.id : value);
    }

    function buildPositionsFromRingOrders(ringOrders) {
        const positions = {};
        Object.keys(ringOrders).forEach(ringKey => {
            const ringR = Number(ringKey);
            const ordered = ringOrders[ringKey] || [];
            const slots = getSlotsForRing(ringR, ordered.length);
            ordered.forEach((node, index) => {
                const slot = slots[index];
                positions[node.id] = {
                    node,
                    ring: ringR,
                    index,
                    count: ordered.length,
                    angle: slot.angle,
                    x: slot.x,
                    y: slot.y,
                };
            });
        });
        return positions;
    }

    function segmentDirection(a, b, c) {
        return (c.x - a.x) * (b.y - a.y) - (b.x - a.x) * (c.y - a.y);
    }

    function segmentsCross(a, b, c, d) {
        const d1 = segmentDirection(c, d, a);
        const d2 = segmentDirection(c, d, b);
        const d3 = segmentDirection(a, b, c);
        const d4 = segmentDirection(a, b, d);
        return d1 * d2 < 0 && d3 * d4 < 0;
    }

    function projectPointToSegment(point, a, b) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const lenSq = dx * dx + dy * dy;
        if (!Number.isFinite(lenSq) || lenSq <= 0.0001) {
            return { distance: Infinity, t: 0 };
        }
        const rawT = ((point.x - a.x) * dx + (point.y - a.y) * dy) / lenSq;
        const t = Math.max(0, Math.min(1, rawT));
        const closestX = a.x + dx * t;
        const closestY = a.y + dy * t;
        const distX = point.x - closestX;
        const distY = point.y - closestY;
        return {
            distance: Math.sqrt(distX * distX + distY * distY),
            t,
        };
    }

    function getResolvedLayoutLinks(positions) {
        return data.links
            .map(link => {
                const sourceId = getLinkEndId(link.source);
                const targetId = getLinkEndId(link.target);
                return {
                    sourceId,
                    targetId,
                    source: positions[sourceId],
                    target: positions[targetId],
                };
            })
            .filter(link => link.source && link.target);
    }

    function getLinkNodeIntrusionCost(positions, layoutLinks) {
        let cost = 0;
        layoutLinks.forEach(link => {
            data.nodes.forEach(node => {
                const nodeId = String(node.id);
                if (nodeId === link.sourceId || nodeId === link.targetId) return;
                const point = positions[nodeId];
                if (!point) return;
                const projection = projectPointToSegment(point, link.source, link.target);
                if (projection.t <= 0.08 || projection.t >= 0.92) return;
                const clearance = LAYOUT_NODE_INTRUSION_CLEARANCE + getR(point.node);
                if (projection.distance >= clearance) return;
                const overlap = clearance - projection.distance;
                cost += LAYOUT_NODE_INTRUSION_PENALTY + overlap * overlap * 8;
            });
        });
        return cost;
    }

    function getLayoutCost(positions, ringOrders) {
        const layoutLinks = getResolvedLayoutLinks(positions);
        let cost = 0;

        layoutLinks.forEach(link => {
            const dx = link.target.x - link.source.x;
            const dy = link.target.y - link.source.y;
            cost += Math.sqrt(dx * dx + dy * dy) * LAYOUT_EDGE_LENGTH_WEIGHT;
        });

        for (let i = 0; i < layoutLinks.length; i++) {
            for (let j = i + 1; j < layoutLinks.length; j++) {
                const first = layoutLinks[i];
                const second = layoutLinks[j];
                if (
                    first.sourceId === second.sourceId
                    || first.sourceId === second.targetId
                    || first.targetId === second.sourceId
                    || first.targetId === second.targetId
                ) {
                    continue;
                }
                if (segmentsCross(first.source, first.target, second.source, second.target)) {
                    cost += LAYOUT_CROSSING_PENALTY;
                }
            }
        }

        cost += getLinkNodeIntrusionCost(positions, layoutLinks);

        Object.keys(ringOrders).forEach(ringKey => {
            const ordered = ringOrders[ringKey];
            const count = ordered.length;
            ordered.forEach((node, index) => {
                const stableIndex = node.__stableRingIndex;
                if (!Number.isFinite(stableIndex) || count <= 1) return;
                const shift = circularIndexDistance(index, stableIndex, count);
                cost += shift * shift * LAYOUT_STABILITY_WEIGHT;
            });
        });

        return cost;
    }

    function addSwapPair(pairs, seen, a, b, count) {
        if (a === b || a < 0 || b < 0 || a >= count || b >= count) return;
        const first = Math.min(a, b);
        const second = Math.max(a, b);
        const key = first + ':' + second;
        if (seen.has(key)) return;
        seen.add(key);
        pairs.push([first, second]);
    }

    function buildCandidateSwapPairs(order, ringR, positions) {
        const pairs = [];
        const seen = new Set();
        const count = order.length;

        for (let i = 0; i < count; i++) {
            addSwapPair(pairs, seen, i, (i + 1) % count, count);
        }

        order.forEach((node, index) => {
            const neighborAngles = (adj[node.id] || [])
                .map(id => positions[id])
                .filter(Boolean)
                .map(pos => pos.angle);
            if (neighborAngles.length === 0) return;
            const targetAngle = circularMeanAngle(neighborAngles);
            const targetIndex = getNearestSlotIndex(targetAngle, ringR, count);
            [-1, 0, 1].forEach(offset => {
                const candidate = (targetIndex + offset + count) % count;
                addSwapPair(pairs, seen, index, candidate, count);
            });
        });

        if (count <= 24) {
            for (let i = 0; i < count; i++) {
                for (let j = i + 1; j < count; j++) {
                    addSwapPair(pairs, seen, i, j, count);
                }
            }
        }

        return pairs.slice(0, LAYOUT_MAX_SWAP_PAIRS);
    }

    function optimizeRingOrders(initialRingOrders, ringKeys) {
        const ringOrders = {};
        Object.keys(initialRingOrders).forEach(ringKey => {
            ringOrders[ringKey] = [...initialRingOrders[ringKey]];
            ringOrders[ringKey].forEach((node, index) => {
                node.__stableRingIndex = index;
            });
        });

        let positions = buildPositionsFromRingOrders(ringOrders);
        let currentCost = getLayoutCost(positions, ringOrders);

        for (let pass = 0; pass < LAYOUT_OPTIMIZATION_PASSES; pass++) {
            let changed = false;

            ringKeys.forEach(ringR => {
                const ringKey = String(ringR);
                const order = ringOrders[ringKey];
                if (!order || order.length <= 1) return;

                const pairs = buildCandidateSwapPairs(order, ringR, positions);
                pairs.forEach(([a, b]) => {
                    const tmp = order[a];
                    order[a] = order[b];
                    order[b] = tmp;
                    const nextPositions = buildPositionsFromRingOrders(ringOrders);
                    const nextCost = getLayoutCost(nextPositions, ringOrders);
                    if (nextCost + 0.01 < currentCost) {
                        positions = nextPositions;
                        currentCost = nextCost;
                        changed = true;
                    } else {
                        order[b] = order[a];
                        order[a] = tmp;
                    }
                });
            });

            if (!changed) break;
        }

        Object.keys(ringOrders).forEach(ringKey => {
            ringOrders[ringKey].forEach(node => {
                delete node.__stableRingIndex;
            });
        });

        return ringOrders;
    }

    const ringGroups = {};
    data.nodes.forEach(n => {
        const r = getRingRadius(n.type, n);
        if (!ringGroups[r]) ringGroups[r] = [];
        ringGroups[r].push(n);
    });
    const ringKeys = Object.keys(ringGroups).map(Number).sort((a, b) => a - b);
    const initialRingOrders = {};
    ringKeys.forEach(ringR => {
        initialRingOrders[String(ringR)] = getRingOrder(ringGroups[ringR]);
    });

    // ═══ Connectivity-aware pre-ordering (inside-out) ═══
    // Inner rings are placed first; outer rings reorder their nodes
    // so that each node sits near its already-placed cross-ring neighbors.
    const placedAngles = {};
    ringKeys.forEach(ringR => {
        const ringKey = String(ringR);
        const ordered = initialRingOrders[ringKey];
        const count = ordered.length;
        if (count === 0) return;

        if (Object.keys(placedAngles).length > 0 && count > 1) {
            const withTarget = [];
            const withoutTarget = [];

            ordered.forEach(node => {
                const neighborAngles = (adj[node.id] || [])
                    .filter(id => placedAngles[id] !== undefined)
                    .map(id => placedAngles[id]);

                if (neighborAngles.length > 0) {
                    withTarget.push({ node, target: circularMeanAngle(neighborAngles) });
                } else {
                    withoutTarget.push(node);
                }
            });

            if (withTarget.length > 0) {
                const startAngle = getRingStartAngle(ringR);
                withTarget.sort((a, b) =>
                    positiveAngleDelta(a.target, startAngle) - positiveAngleDelta(b.target, startAngle)
                );

                const newOrder = new Array(count).fill(null);
                const usedSlots = new Set();

                withTarget.forEach(({ node, target }) => {
                    const preferred = getNearestSlotIndex(target, ringR, count);
                    let best = -1;
                    for (let d = 0; d < count; d++) {
                        const s1 = (preferred + d) % count;
                        if (!usedSlots.has(s1)) { best = s1; break; }
                        if (d > 0) {
                            const s2 = (preferred - d + count) % count;
                            if (!usedSlots.has(s2)) { best = s2; break; }
                        }
                    }
                    if (best >= 0) {
                        newOrder[best] = node;
                        usedSlots.add(best);
                    }
                });

                let ui = 0;
                for (let i = 0; i < count; i++) {
                    if (newOrder[i] === null && ui < withoutTarget.length) {
                        newOrder[i] = withoutTarget[ui++];
                    }
                }

                const finalOrder = newOrder.filter(Boolean);
                if (finalOrder.length === count) {
                    initialRingOrders[ringKey] = finalOrder;
                }
            }
        }

        const currentSlots = getSlotsForRing(ringR, initialRingOrders[ringKey].length);
        initialRingOrders[ringKey].forEach((node, i) => {
            placedAngles[node.id] = currentSlots[i].angle;
        });
    });

    const optimizedRingOrders = optimizeRingOrders(initialRingOrders, ringKeys);

    nodes = [];
    for (const ringR of ringKeys) {
        const ordered = optimizedRingOrders[String(ringR)] || [];
        const count = ordered.length;
        if (count === 0) continue;
        const slots = getSlotsForRing(ringR, count);

        ordered.forEach((node, i) => {
            const slot = slots[i];
            const placement = getNaturalSlotPlacement(node, slot, ringR, count, i);
            nodes.push({
                ...node,
                x: placement.x,
                y: placement.y,
                vx: 0,
                vy: 0,
                ring: ringR,
                baseRing: ringR,
                restRing: placement.radius,
                uniformRingAngle: placement.angle,
            });
        });
    }

    links = data.links.map(l => ({...l}));
    sim = createSimulation(nodes, links);
    if (sim) {
        settleSimulation(
            sim,
            hasGraphInitialized ? GRAPH_REFRESH_SETTLE_TICKS : GRAPH_INITIAL_SETTLE_TICKS,
            hasGraphInitialized ? GRAPH_REFRESH_SETTLE_ALPHA : GRAPH_INITIAL_SETTLE_ALPHA,
        );
    }
    const graphAlpha = hasGraphInitialized ? GRAPH_REFRESH_ALPHA : GRAPH_ENTRY_ALPHA;
    if (sim) {
        sim.setAlpha(graphAlpha);
    }
    simRunning = graphAlpha > 0;
    if (!hasGraphInitialized) {
        camX = 0;
        camY = 0;
        camScale = 1;
        hasGraphInitialized = true;
    }
}

function settleSimulation(simulation, ticks, alpha) {
    simulation.setAlpha(alpha);
    for (let i = 0; i < ticks; i++) {
        simulation.tick();
    }
    nodes.forEach(n => {
        n.vx = (n.vx || 0) * 0.45;
        n.vy = (n.vy || 0) * 0.45;
        if (n.fx == null && n.fy == null) {
            const driftSeed = (stableHash(n.id + ':drift') % 10000) / 10000;
            const driftAngle = driftSeed * Math.PI * 2;
            n.vx += Math.cos(driftAngle) * NODE_INITIAL_DRIFT_VELOCITY;
            n.vy += Math.sin(driftAngle) * NODE_INITIAL_DRIFT_VELOCITY;
        }
    });
}

function createSimulation(nodes, links) {
    const nodeMap = {};
    nodes.forEach(n => { nodeMap[n.id] = n; });
    const resolvedLinks = links.map(l => ({
        source: nodeMap[typeof l.source === 'object' ? l.source.id : l.source],
        target: nodeMap[typeof l.target === 'object' ? l.target.id : l.target],
        relationKind: l.relationKind || l.relation_kind || l.linkOrigin || l.link_origin,
    })).filter(l => l.source && l.target);

    let alpha = 0;
    const alphaDecay = 0.004;
    const velDecay = 0.5;

    function tick() {
        if (alpha < 0.003) { simRunning = false; return; }
        alpha *= (1 - alphaDecay);

        for (const n of nodes) {
            const targetR = n.restRing || n.ring;
            const dist = Math.sqrt(n.x * n.x + n.y * n.y) || 0.1;
            const diff = dist - targetR;
            const ux = n.x / dist;
            const uy = n.y / dist;
            n.vx = (n.vx||0) - ux * diff * 0.15 * alpha;
            n.vy = (n.vy||0) - uy * diff * 0.15 * alpha;
        }

        for (const n of nodes) {
            if (n.uniformRingAngle == null || n.fx != null || n.fy != null) continue;
            const currentAngle = Math.atan2(n.y, n.x);
            const angleDiff = shortestGraphAngle(currentAngle, n.uniformRingAngle);
            const f = angleDiff * RING_UNIFORM_TETHER * alpha;
            n.vx += -Math.sin(currentAngle) * f;
            n.vy += Math.cos(currentAngle) * f;
        }

        for (let i = 0; i < nodes.length; i++) {
            if (nodes[i].ring === 0) continue;
            for (let j = i + 1; j < nodes.length; j++) {
                if (nodes[j].ring !== nodes[i].ring) continue;
                const dx = nodes[j].x - nodes[i].x;
                const dy = nodes[j].y - nodes[i].y;
                const d = Math.sqrt(dx*dx + dy*dy) || 0.1;
                const minDist = 25;
                if (d < minDist) {
                    const f = (minDist - d) / d * 0.5 * alpha;
                    nodes[i].vx -= dx * f;
                    nodes[i].vy -= dy * f;
                    nodes[j].vx += dx * f;
                    nodes[j].vy += dy * f;
                }
            }
        }

        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                const dx = nodes[j].x - nodes[i].x;
                const dy = nodes[j].y - nodes[i].y;
                const d2 = dx*dx + dy*dy;
                const d = Math.sqrt(d2) || 0.1;
                const minD = 12;
                if (d < minD) {
                    const f = (minD - d) / d * 0.3 * alpha;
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

        for (const l of resolvedLinks) {
            const s = l.source, t = l.target;
            const dx = t.x - s.x;
            const dy = t.y - s.y;
            const d = Math.sqrt(dx*dx + dy*dy) || 0.1;

            if (s.ring === t.ring && s.ring > 0) {
                const sAngle = Math.atan2(s.y, s.x);
                const tAngle = Math.atan2(t.y, t.x);
                let angleDiff = tAngle - sAngle;
                while (angleDiff > Math.PI) angleDiff -= 2*Math.PI;
                while (angleDiff < -Math.PI) angleDiff += 2*Math.PI;
                const sameRingPull = HIERARCHY_RELATION_KINDS.includes(l.relationKind)
                    ? PLANNING_HIERARCHY_LINK_PULL
                    : SAME_RING_LINK_PULL;
                const f = angleDiff * sameRingPull * alpha;
                s.vx += (-Math.sin(sAngle)) * f;
                s.vy += (Math.cos(sAngle)) * f;
                t.vx -= (-Math.sin(tAngle)) * f;
                t.vy -= (Math.cos(tAngle)) * f;
            } else {
                const targetDistance = Math.max(
                    60,
                    Math.abs((t.baseRing || t.ring || 0) - (s.baseRing || s.ring || 0)),
                );
                const f = (d - targetDistance) * CROSS_RING_LINK_PULL * alpha;
                s.vx += (dx/d) * f;
                s.vy += (dy/d) * f;
                t.vx -= (dx/d) * f;
                t.vy -= (dy/d) * f;
            }
        }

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

    return { tick, restart: () => { alpha = GRAPH_DRAG_RESTART_ALPHA; simRunning = true; }, setAlpha: (a) => { alpha = a; } };
}

let selectedNodeId = null;
let selectedNeighborIds = new Set();
let selectionProgress = 0;
let selectionTarget = 0;
const SELECTION_SPEED = 0.12;

function getRenderNodePosition(node) {
    return { x: node.x, y: node.y };
}

const darkMode = ${isDark ? "true" : "false"};
const linkColor = darkMode ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)';
const labelColor = darkMode ? '#AAA' : '#888';
const canvasBgColor = '${bgColor}';

function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = canvasBgColor;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(W/2 + camX, H/2 + camY);
    ctx.scale(camScale, camScale);

    ctx.strokeStyle = linkColor;
    ctx.lineWidth = 0.5 / camScale;
    const timeMs = performance.now();
    const renderNodeMap = {};
    nodes.forEach(n => { renderNodeMap[n.id] = getRenderNodePosition(n, timeMs); });
    selectionTarget = selectedNodeId !== null ? 1 : 0;
    selectionProgress += (selectionTarget - selectionProgress) * SELECTION_SPEED;
    if (Math.abs(selectionProgress - selectionTarget) < 0.01) selectionProgress = selectionTarget;
    const hasSelection = selectionProgress > 0.01;
    const sp = selectionProgress;

    for (const l of links) {
        const sourceId = typeof l.source === 'object' ? l.source.id : l.source;
        const targetId = typeof l.target === 'object' ? l.target.id : l.target;
        const s = renderNodeMap[sourceId];
        const t = renderNodeMap[targetId];
        if (!s || !t) continue;
        const srcVisible = !visibleNodeIds || visibleNodeIds.has(sourceId);
        const tgtVisible = !visibleNodeIds || visibleNodeIds.has(targetId);
        if (!srcVisible || !tgtVisible) continue;
        if (hasSelection) {
            const isRelevant = selectedNeighborIds.has(sourceId) && selectedNeighborIds.has(targetId);
            ctx.globalAlpha = isRelevant ? (0.6 * sp + (1 - sp)) : (1 - sp * 0.96);
        } else {
            ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = linkColor;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(t.x, t.y);
        ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const n of nodes) {
        const r = getR(n);
        const color = getNodeColor(n);
        const p = renderNodeMap[n.id] || n;
        const nodeVisible = !visibleNodeIds || visibleNodeIds.has(n.id);
        if (!nodeVisible) continue;
        const isFocused = !hasSelection || n.id === selectedNodeId || selectedNeighborIds.has(n.id);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.globalAlpha = isFocused ? 1 : (1 - sp * 0.85);
        ctx.fill();
    }
    ctx.globalAlpha = 1;

    const labelFadeStart = 1.0;
    const labelFadeFull = 2.0;
    const labelOpacity = Math.max(0, Math.min(1,
        (camScale - labelFadeStart) / (labelFadeFull - labelFadeStart)
    ));
    const showFocusLabels = hasSelection;
    if (labelOpacity > 0.01 || showFocusLabels) {
        ctx.font = (10 / camScale) + 'px -apple-system, sans-serif';
        ctx.fillStyle = labelColor;
        ctx.textAlign = 'center';
        for (const n of nodes) {
            const isFocused = !hasSelection || n.id === selectedNodeId || selectedNeighborIds.has(n.id);
            if (showFocusLabels && isFocused) {
                ctx.globalAlpha = 1;
            } else if (labelOpacity > 0.01 && isFocused) {
                ctx.globalAlpha = labelOpacity;
            } else {
                continue;
            }
            const r = getR(n);
            const p = renderNodeMap[n.id] || n;
            ctx.fillText(n.title, p.x, p.y + r + 10/camScale);
        }
        ctx.globalAlpha = 1;
    }

    ctx.restore();
}

function loop() {
    if (simRunning && sim) {
        sim.tick();
        sim.tick();
    }
    draw();
    animationFrameId = requestAnimationFrame(loop);
}
let animationFrameId = requestAnimationFrame(loop);

let dragNode = null;
let dragStartX = 0, dragStartY = 0;
let panStartX = 0, panStartY = 0;
let lastPanX = 0, lastPanY = 0;
let lastDist = 0;
let gestureType = null;

function screenToWorld(sx, sy) {
    return {
        x: (sx - W/2 - camX) / camScale,
        y: (sy - H/2 - camY) / camScale
    };
}

function findNode(wx, wy) {
    for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
        const r = getR(n) + 15/camScale;
        if (Math.hypot(wx - n.x, wy - n.y) < r) return n;
    }
    return null;
}

function handleTouchStart(e) {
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
    panStartX = t.clientX;
    panStartY = t.clientY;
    lastPanX = t.clientX;
    lastPanY = t.clientY;
}

function handleTouchMove(e) {
    e.preventDefault();
    const ts = e.touches;

    if (gestureType === 'pinch' && ts.length === 2) {
        const dist = Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
        const cx = (ts[0].clientX + ts[1].clientX) / 2;
        const cy = (ts[0].clientY + ts[1].clientY) / 2;

        const factor = dist / lastDist;
        const newScale = Math.max(0.1, Math.min(8, camScale * factor));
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
}

function handleTouchEnd(e) {
    e.preventDefault();

    if (gestureType === 'drag' && dragNode) {
        if (e.changedTouches.length > 0) {
            const t = e.changedTouches[0];
            const screenDist = Math.hypot(t.clientX - dragStartX, t.clientY - dragStartY);
            if (screenDist < 10) {
                if (selectedNodeId === dragNode.id) {
                    // Second click on same node → navigate to content
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                        type: 'nodePress',
                        nodeId: dragNode.id,
                        nodeType: dragNode.type
                    }));
                    selectedNodeId = null;
                    selectedNeighborIds = new Set();
                } else {
                    selectedNodeId = dragNode.id;
                    selectedNeighborIds = new Set();
                    // BFS: find all reachable nodes through connections
                    const queue = [dragNode.id];
                    selectedNeighborIds.add(dragNode.id);
                    while (queue.length > 0) {
                        const current = queue.shift();
                        (graphAdj[current] || []).forEach(id => {
                            if (!selectedNeighborIds.has(id)) {
                                selectedNeighborIds.add(id);
                                queue.push(id);
                            }
                        });
                    }
                }
            }
        }
        dragNode.fx = null;
        dragNode.fy = null;
        dragNode = null;
        if (sim) sim.setAlpha(0);
    }

    if (gestureType === 'pan' && e.changedTouches.length > 0) {
        const t = e.changedTouches[0];
        const screenDist = Math.hypot(t.clientX - panStartX, t.clientY - panStartY);
        if (screenDist < 10 && selectedNodeId !== null) {
            selectedNodeId = null;
            selectedNeighborIds = new Set();
        }
    }

    gestureType = null;
    if (e.touches.length === 0) {
        dragNode = null;
    }
}

canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
canvas.addEventListener('touchend', handleTouchEnd, { passive: false });

function cleanup() {
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('touchstart', handleTouchStart);
    canvas.removeEventListener('touchmove', handleTouchMove);
    canvas.removeEventListener('touchend', handleTouchEnd);
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }
}

window.addEventListener('pagehide', cleanup);
window.addEventListener('beforeunload', cleanup);

let visibleNodeIds = null; // null = show all

window.initGraphData = function(json) {
    try {
        const data = JSON.parse(json);
        visibleNodeIds = null;
        initGraph(data);
    } catch(e) { console.error(e); }
};

window.updateTimeFilter = function(visibleIdsJson) {
    try {
        const ids = JSON.parse(visibleIdsJson);
        visibleNodeIds = new Set(ids.map(String));
    } catch(e) { console.error(e); }
};

if (window.__GRAPH_DATA__) {
    initGraph(window.__GRAPH_DATA__);
}
</script>
</body>
</html>
`;
