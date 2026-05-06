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
    item: '#E07A5F', category: '#E07A5F',
    thought: '#8E9EAB', diary: '#8E9EAB',
    habit: '#5C8EBC', goal: '#5C8EBC', stage: '#5C8EBC', project: '#5C8EBC',
    default: '#999999'
};
const NODE_R = 2.8;
const CATEGORY_LEVEL_1_R = 3.6;
const CATEGORY_LEVEL_2_R = 3.4;
const CATEGORY_LEVEL_3_R = 3.2;
const GOAL_R = 3.6;
const PROJECT_R = 3.2;
const STAGE_R = 3.4;
const CATEGORY_ROOT_RING_OFFSET = 18;
const CATEGORY_DEPTH_RING_STEP = 12;
const CATEGORY_INNER_RING_OFFSET_MAX = 18;
const RINGS = {
    planningCore: 40,
    thoughtFirst: 120,
    itemSecond: 240,
    uncategorizedThird: 300,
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
let sim = null;
let simRunning = false;
let hasGraphInitialized = false;
let layoutCache = {};
const LAYOUT_CACHE_MAX_SIZE = 6000;
const COMPONENT_DENSE_RING_WEIGHT = 0.35;
const COMPONENT_SECTOR_GAP_MAX = 0.12;
const COMPONENT_SECTOR_GAP_RATIO = 0.12;
const RING_SPAN_RATIO = 0.9;
const RING_DENSITY_ANGLE_STEP = 0.17;
const PLANNING_CORE_ANGLE_STEP = 0.28;
const RING_MIN_ANGLE_GAP = 0.075;
const RING_MIN_ANGLE_GAP_FLOOR = 0.035;
const NEIGHBOR_ANGLE_WEIGHT = 0.38;
const CROSS_RING_NEIGHBOR_WEIGHT = 0.58;
const CROSS_RING_CACHE_WEIGHT = 0.18;
const CROSS_RING_LAYOUT_TETHER = 0.32;
const CROSS_RING_POST_BLEND = 0.68;
const CROSS_RING_POST_MIN_DIFF = 0.08;
const PLANNING_HIERARCHY_NEIGHBOR_WEIGHT = 0.14;
const PLANNING_HIERARCHY_CACHE_WEIGHT = 0.05;
const PLANNING_HIERARCHY_LAYOUT_TETHER = 0.78;
const PLANNING_HIERARCHY_LINK_PULL = 0.35;
const PLANNING_HIERARCHY_RADIUS_JITTER = 3;
const CACHE_ANGLE_WEIGHT = 0.45;
const FAN_OUT_ANGLE_STEP = 0.11;
const FAN_OUT_ANGLE_MAX = 0.36;
const OUTER_RING_UNIFORM_MIN_RADIUS = RINGS.itemSecond - CATEGORY_INNER_RING_OFFSET_MAX;
const OUTER_RING_UNIFORM_TETHER = 0.45;
const HIERARCHY_RELATION_KINDS = ['plan_parent', 'stage_parent', 'stage_project', 'auto_goal_project'];

function getRingRadius(type, node) {
    if (type === 'category') {
        return getCategoryRingRadius(node);
    }
    if (type === 'item' && node?.isUncategorizedEmergent) {
        return RINGS.uncategorizedThird + (node.uncategorizedProgress || 0) * 90;
    }
    if (['goal', 'project', 'habit', 'stage'].includes(type)) return RINGS.planningCore;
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

function initGraph(data) {
    const adj = {};
    const nodeMap = {};
    const directedChildren = {};
    const directedParents = {};
    const activeNodeIds = new Set(data.nodes.map(n => String(n.id)));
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

    function stableHash(value) {
        const str = String(value);
        let hash = 2166136261;
        for (let i = 0; i < str.length; i++) {
            hash ^= str.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return hash >>> 0;
    }

    function normalizeAngle(angle) {
        return normalizeGraphAngle(angle);
    }

    function shortestAngle(from, to) {
        return shortestGraphAngle(from, to);
    }

    function blendAngle(from, to, weight) {
        return normalizeAngle(from + shortestAngle(from, to) * weight);
    }

    function compareNodeIds(a, b) {
        const nodeA = nodeMap[a] || { id: a };
        const nodeB = nodeMap[b] || { id: b };
        const degreeDiff = (adj[b]?.length || 0) - (adj[a]?.length || 0);
        if (degreeDiff !== 0) return degreeDiff;
        return String(nodeA.title || nodeA.id).localeCompare(String(nodeB.title || nodeB.id));
    }

    function getKnownAngle(nodeId, localAngles) {
        if (localAngles && localAngles[nodeId] != null) return localAngles[nodeId];
        if (nodeAngles[nodeId] != null) return nodeAngles[nodeId];
        return null;
    }

    function rememberCurrentLayout() {
        nodes.forEach(n => {
            if (!n?.id || !Number.isFinite(n.x) || !Number.isFinite(n.y)) return;
            layoutCache[String(n.id)] = {
                x: n.x,
                y: n.y,
                ring: n.ring,
            };
        });
    }

    function getCachedAngle(nodeId) {
        const cached = layoutCache[String(nodeId)];
        if (!cached || !Number.isFinite(cached.x) || !Number.isFinite(cached.y)) {
            return null;
        }
        return Math.atan2(cached.y, cached.x);
    }

    function pruneLayoutCache() {
        const keys = Object.keys(layoutCache);
        if (keys.length <= LAYOUT_CACHE_MAX_SIZE) return;

        let remaining = keys.length;
        for (const key of keys) {
            if (activeNodeIds.has(key)) continue;
            delete layoutCache[key];
            remaining -= 1;
            if (remaining <= LAYOUT_CACHE_MAX_SIZE * 0.75) {
                break;
            }
        }
    }

    function buildComponents() {
        const visited = new Set();
        const sortedNodes = [...data.nodes].sort((a, b) => {
            const degreeDiff = (adj[b.id]?.length || 0) - (adj[a.id]?.length || 0);
            if (degreeDiff !== 0) return degreeDiff;
            return String(a.title || a.id).localeCompare(String(b.title || b.id));
        });
        const components = [];

        for (const startNode of sortedNodes) {
            if (visited.has(startNode.id)) continue;

            const queue = [startNode.id];
            const ids = [];
            let degreeTotal = 0;
            visited.add(startNode.id);

            while (queue.length > 0) {
                const id = queue.shift();
                ids.push(id);
                const neighbors = adj[id] || [];
                degreeTotal += neighbors.length;
                neighbors.forEach(nid => {
                    if (!visited.has(nid)) {
                        visited.add(nid);
                        queue.push(nid);
                    }
                });
            }

            const componentNodes = ids.map(id => nodeMap[id]).filter(Boolean);
            const linkCount = degreeTotal / 2;
            const ringCounts = {};
            componentNodes.forEach(n => {
                const r = getRingRadius(n.type, n);
                ringCounts[r] = (ringCounts[r] || 0) + 1;
            });
            const maxRingCount = Math.max(1, ...Object.values(ringCounts));
            const baseWeight = componentNodes.length === 1 ? 0.65 : Math.sqrt(componentNodes.length);
            components.push({
                nodes: componentNodes,
                size: componentNodes.length,
                linkCount,
                ringCounts,
                maxRingCount,
                weight: baseWeight
                    + Math.min(linkCount, componentNodes.length * 2) * 0.08
                    + Math.sqrt(maxRingCount) * COMPONENT_DENSE_RING_WEIGHT,
            });
        }

        return components.sort((a, b) => {
            if (b.weight !== a.weight) return b.weight - a.weight;
            if (b.size !== a.size) return b.size - a.size;
            return b.linkCount - a.linkCount;
        });
    }

    function bfsOrder(ringNodes) {
        if (ringNodes.length === 0) return [];
        const ringIds = new Set(ringNodes.map(n => n.id));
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
                const neighbors = (adj[curr.id] || [])
                    .filter(nid => ringIds.has(nid) && !visited.has(nid));
                neighbors.sort((a, b) => (adj[b]?.length || 0) - (adj[a]?.length || 0));
                neighbors.forEach(nid => {
                    visited.add(nid);
                    queue.push(nodeMap[nid]);
                });
            }
        }
        return ordered;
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

    function getNeighborAnchorAngle(node) {
        const neighborAngles = (adj[node.id] || [])
            .map(nid => getKnownAngle(nid))
            .filter(angleValue => angleValue != null);
        if (neighborAngles.length === 0) return null;

        return circularMeanAngle(neighborAngles);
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

    function orderByNeighborAnchors(fallbackOrdered, centerAngle, availableSpan) {
        if (fallbackOrdered.length <= 1) return null;

        const anchorAngles = {};
        let anchoredCount = 0;
        fallbackOrdered.forEach(node => {
            const angle = getNeighborAnchorAngle(node);
            if (angle == null) return;
            anchorAngles[node.id] = angle;
            anchoredCount += 1;
        });
        if (anchoredCount < 2) return null;

        const safeSpan = Math.max(0.02, availableSpan);
        const startAngle = centerAngle - safeSpan / 2;
        const denominator = Math.max(fallbackOrdered.length - 1, 1);
        return [...fallbackOrdered].sort((a, b) => {
            const fallbackA = startAngle + (fallbackOrdered.indexOf(a) / denominator) * safeSpan;
            const fallbackB = startAngle + (fallbackOrdered.indexOf(b) / denominator) * safeSpan;
            const angleA = anchorAngles[a.id] == null
                ? fallbackA
                : centerAngle + shortestAngle(centerAngle, anchorAngles[a.id]);
            const angleB = anchorAngles[b.id] == null
                ? fallbackB
                : centerAngle + shortestAngle(centerAngle, anchorAngles[b.id]);
            if (angleA !== angleB) return angleA - angleB;
            return compareNodeIds(a.id, b.id);
        });
    }

    function orderRingNodes(ringNodes, centerAngle, availableSpan) {
        const hierarchyOrder = getHierarchyOrder(ringNodes);
        if (hierarchyOrder) {
            return {
                ordered: hierarchyOrder,
                usesHierarchyOrder: true,
                usesNeighborOrder: false,
            };
        }
        const fallbackOrder = bfsOrder(ringNodes);
        const neighborOrder = orderByNeighborAnchors(fallbackOrder, centerAngle, availableSpan);
        return {
            ordered: neighborOrder || fallbackOrder,
            usesHierarchyOrder: false,
            usesNeighborOrder: !!neighborOrder,
        };
    }

    function getFanOutOffset(node, ringNodeIds, localAngles, componentSpan) {
        let best = null;
        (adj[node.id] || []).forEach(parentId => {
            if (getKnownAngle(parentId, localAngles) == null) return;

            const siblings = (adj[parentId] || [])
                .filter(nid => ringNodeIds.has(nid))
                .sort(compareNodeIds);
            const index = siblings.indexOf(node.id);
            if (index < 0 || siblings.length <= 1) return;

            if (!best || siblings.length > best.count) {
                best = { count: siblings.length, index };
            }
        });

        if (!best) return 0;
        const step = Math.min(
            FAN_OUT_ANGLE_STEP,
            Math.max(0.045, (componentSpan / Math.max(best.count + 2, 2)) * 0.6),
        );
        return Math.max(
            -FAN_OUT_ANGLE_MAX,
            Math.min(FAN_OUT_ANGLE_MAX, (best.index - (best.count - 1) / 2) * step),
        );
    }

    function spreadRingAngles(placements, centerAngle, availableSpan) {
        if (placements.length <= 1) return placements;

        const safeSpan = Math.max(0.02, availableSpan);
        const minAngle = centerAngle - safeSpan / 2;
        const maxAngle = centerAngle + safeSpan / 2;
        const maxEvenGap = safeSpan / Math.max(placements.length - 1, 1);
        const minGap = Math.min(
            RING_MIN_ANGLE_GAP,
            Math.max(RING_MIN_ANGLE_GAP_FLOOR, maxEvenGap * 0.62),
        );
        const ordered = placements
            .map(p => ({
                ...p,
                rawAngle: centerAngle + shortestAngle(centerAngle, p.angle),
            }))
            .sort((a, b) => a.rawAngle - b.rawAngle);

        if (minGap * (ordered.length - 1) > safeSpan) {
            ordered.forEach((p, i) => {
                p.angle = normalizeAngle(minAngle + i * maxEvenGap);
            });
            return ordered;
        }

        ordered.forEach(p => {
            p.rawAngle = Math.max(minAngle, Math.min(maxAngle, p.rawAngle));
        });
        for (let i = 1; i < ordered.length; i++) {
            ordered[i].rawAngle = Math.max(ordered[i].rawAngle, ordered[i - 1].rawAngle + minGap);
        }

        const overflowRight = ordered[ordered.length - 1].rawAngle - maxAngle;
        if (overflowRight > 0) {
            ordered.forEach(p => { p.rawAngle -= overflowRight; });
        }
        const overflowLeft = minAngle - ordered[0].rawAngle;
        if (overflowLeft > 0) {
            ordered.forEach(p => { p.rawAngle += overflowLeft; });
        }
        for (let i = 1; i < ordered.length; i++) {
            ordered[i].rawAngle = Math.max(ordered[i].rawAngle, ordered[i - 1].rawAngle + minGap);
        }

        if (ordered[ordered.length - 1].rawAngle > maxAngle) {
            ordered.forEach((p, i) => {
                p.angle = normalizeAngle(minAngle + i * maxEvenGap);
            });
            return ordered;
        }

        ordered.forEach(p => {
            p.angle = normalizeAngle(p.rawAngle);
        });
        return ordered;
    }

    function rebalanceOuterRings() {
        const buckets = {};
        nodes.forEach(n => {
            if (!Number.isFinite(n.ring) || n.ring < OUTER_RING_UNIFORM_MIN_RADIUS) return;
            const ringKey = String(Math.round(n.ring * 100) / 100);
            if (!buckets[ringKey]) buckets[ringKey] = [];
            buckets[ringKey].push(n);
        });

        Object.values(buckets).forEach(bucket => {
            if (bucket.length <= 1) return;
            bucket.sort((a, b) => {
                const angleDiffValue = Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x);
                if (angleDiffValue !== 0) return angleDiffValue;
                return String(a.title || a.id).localeCompare(String(b.title || b.id));
            });
            const step = Math.PI * 2 / bucket.length;
            const startAngle = circularMeanAngle(
                bucket.map((n, i) => normalizeAngle(Math.atan2(n.y, n.x) - i * step)),
            );
            bucket.forEach((n, i) => {
                const angle = normalizeAngle(startAngle + i * step);
                n.uniformRingAngle = angle;
                n.x = Math.cos(angle) * n.ring;
                n.y = Math.sin(angle) * n.ring;
                n.vx = 0;
                n.vy = 0;
            });
        });
    }

    function applyPostOuterCrossRingAnchors() {
        const currentNodeMap = {};
        nodes.forEach(n => { currentNodeMap[n.id] = n; });

        nodes.forEach(n => {
            if (n.ring !== RINGS.thoughtFirst || n.layoutAngle != null) return;
            const neighborAngles = (adj[n.id] || [])
                .map(nid => currentNodeMap[nid])
                .filter(other => (
                    other
                    && Number.isFinite(other.ring)
                    && other.ring !== n.ring
                    && other.ring > n.ring
                    && Number.isFinite(other.x)
                    && Number.isFinite(other.y)
                ))
                .map(other => Math.atan2(other.y, other.x));

            if (neighborAngles.length === 0) return;
            const currentAngle = Math.atan2(n.y, n.x);
            const targetAngle = circularMeanAngle(neighborAngles);
            const angleDelta = shortestAngle(currentAngle, targetAngle);
            if (Math.abs(angleDelta) < CROSS_RING_POST_MIN_DIFF) return;

            const nextAngle = normalizeAngle(currentAngle + angleDelta * CROSS_RING_POST_BLEND);
            const radius = Math.sqrt(n.x * n.x + n.y * n.y) || n.ring;
            n.x = Math.cos(nextAngle) * radius;
            n.y = Math.sin(nextAngle) * radius;
            n.layoutAngle = nextAngle;
            n.layoutTether = CROSS_RING_LAYOUT_TETHER;
            nodeAngles[n.id] = nextAngle;
        });
    }

    rememberCurrentLayout();
    pruneLayoutCache();

    const ringGroups = {};
    data.nodes.forEach(n => {
        const r = getRingRadius(n.type, n);
        if (!ringGroups[r]) ringGroups[r] = [];
        ringGroups[r].push(n);
    });
    const ringKeys = Object.keys(ringGroups).map(Number).sort((a, b) => a - b);
    const components = buildComponents();
    const totalWeight = components.reduce((sum, component) => sum + component.weight, 0) || 1;
    let angleCursor = -Math.PI / 2;

    components.forEach(component => {
        const rawSpan = (component.weight / totalWeight) * Math.PI * 2;
        const gap = Math.min(COMPONENT_SECTOR_GAP_MAX, rawSpan * COMPONENT_SECTOR_GAP_RATIO);
        component.span = Math.max(0.04, rawSpan - gap);
        component.centerAngle = normalizeAngle(angleCursor + rawSpan / 2);
        angleCursor += rawSpan;
    });

    const nodeAngles = {};
    nodes = [];
    for (const component of components) {
        for (const ringR of ringKeys) {
            const ringNodes = component.nodes.filter(n => getRingRadius(n.type, n) === ringR);
            if (ringNodes.length === 0) continue;

            const orderedResult = orderRingNodes(
                ringNodes,
                component.centerAngle,
                component.span * RING_SPAN_RATIO,
            );
            const ordered = orderedResult.ordered;
            const usesHierarchyOrder = orderedResult.usesHierarchyOrder;
            const usesNeighborOrder = orderedResult.usesNeighborOrder;
            const count = ordered.length;
            const isPlanningHierarchyRing = usesHierarchyOrder && ringR === RINGS.planningCore;
            const ringNodeIds = new Set(ringNodes.map(n => n.id));
            const densityAngleStep = ringR === RINGS.planningCore
                ? PLANNING_CORE_ANGLE_STEP
                : RING_DENSITY_ANGLE_STEP;
            const usableSpan = count <= 1
                ? 0
                : Math.min(
                    component.span * RING_SPAN_RATIO,
                    Math.max(0.16, (count - 1) * densityAngleStep),
                );
            const startAngle = component.centerAngle - usableSpan / 2;
            const localAngles = {};
            const placements = [];

            ordered.forEach((n, i) => {
                let angle = count <= 1
                    ? component.centerAngle
                    : startAngle + (i / (count - 1)) * usableSpan;
                const placedNeighborAngles = (adj[n.id] || [])
                    .map(nid => getKnownAngle(nid, localAngles))
                    .filter(angleValue => angleValue != null);

                if (placedNeighborAngles.length > 0) {
                    const neighborAngleWeight = isPlanningHierarchyRing
                        ? PLANNING_HIERARCHY_NEIGHBOR_WEIGHT
                        : usesNeighborOrder
                            ? CROSS_RING_NEIGHBOR_WEIGHT
                            : NEIGHBOR_ANGLE_WEIGHT;
                    let sinSum = 0;
                    let cosSum = 0;
                    placedNeighborAngles.forEach(neighborAngle => {
                        sinSum += Math.sin(neighborAngle);
                        cosSum += Math.cos(neighborAngle);
                    });
                    angle = blendAngle(angle, Math.atan2(sinSum, cosSum), neighborAngleWeight);
                    angle = normalizeAngle(angle + getFanOutOffset(n, ringNodeIds, localAngles, component.span));
                }

                const cachedAngle = getCachedAngle(n.id);
                if (cachedAngle != null) {
                    angle = blendAngle(
                        angle,
                        cachedAngle,
                        isPlanningHierarchyRing
                            ? PLANNING_HIERARCHY_CACHE_WEIGHT
                            : usesNeighborOrder
                                ? CROSS_RING_CACHE_WEIGHT
                                : CACHE_ANGLE_WEIGHT,
                    );
                }

                const angleJitter = ((stableHash(n.id) % 1000) / 1000 - 0.5)
                    * (isPlanningHierarchyRing
                        ? 0.008
                        : Math.min(0.04, Math.max(usableSpan * 0.05, 0.01)));
                const radiusJitter = ((stableHash(n.id + ':' + ringR) % 1000) / 1000 - 0.5)
                    * (isPlanningHierarchyRing ? PLANNING_HIERARCHY_RADIUS_JITTER : 10);
                angle = normalizeAngle(angle + angleJitter);
                const radius = ringR + radiusJitter;
                localAngles[n.id] = angle;
                placements.push({ node: n, angle, radius, ring: ringR });
            });

            spreadRingAngles(
                placements,
                component.centerAngle,
                Math.max(usableSpan, component.span * RING_SPAN_RATIO),
            ).forEach(({ node, angle, radius, ring }) => {
                nodeAngles[node.id] = angle;
                nodes.push({
                    ...node,
                    x: Math.cos(angle) * radius,
                    y: Math.sin(angle) * radius,
                    vx: 0, vy: 0,
                    ring,
                    layoutAngle: isPlanningHierarchyRing || usesNeighborOrder ? angle : null,
                    layoutTether: isPlanningHierarchyRing
                        ? PLANNING_HIERARCHY_LAYOUT_TETHER
                        : usesNeighborOrder
                            ? CROSS_RING_LAYOUT_TETHER
                            : null,
                });
            });
        }
    }

    rebalanceOuterRings();
    applyPostOuterCrossRingAnchors();

    links = data.links.map(l => ({...l}));
    sim = createSimulation(nodes, links);
    if (hasGraphInitialized && sim) {
        sim.setAlpha(0.35);
    }
    simRunning = true;
    if (!hasGraphInitialized) {
        camX = 0;
        camY = 0;
        camScale = 1;
        hasGraphInitialized = true;
    }
}

function createSimulation(nodes, links) {
    const nodeMap = {};
    nodes.forEach(n => { nodeMap[n.id] = n; });
    const resolvedLinks = links.map(l => ({
        source: nodeMap[typeof l.source === 'object' ? l.source.id : l.source],
        target: nodeMap[typeof l.target === 'object' ? l.target.id : l.target],
        relationKind: l.relationKind || l.relation_kind || l.linkOrigin || l.link_origin,
    })).filter(l => l.source && l.target);

    let alpha = 1;
    const alphaDecay = 0.015;
    const velDecay = 0.5;

    function tick() {
        if (alpha < 0.003) { simRunning = false; return; }
        alpha *= (1 - alphaDecay);

        for (const n of nodes) {
            const targetR = n.ring;
            const dist = Math.sqrt(n.x * n.x + n.y * n.y) || 0.1;
            const diff = dist - targetR;
            const ux = n.x / dist;
            const uy = n.y / dist;
            n.vx = (n.vx||0) - ux * diff * 0.15;
            n.vy = (n.vy||0) - uy * diff * 0.15;
        }

        for (const n of nodes) {
            if (n.uniformRingAngle == null || n.fx != null || n.fy != null) continue;
            const currentAngle = Math.atan2(n.y, n.x);
            const angleDiff = shortestGraphAngle(currentAngle, n.uniformRingAngle);
            const f = angleDiff * OUTER_RING_UNIFORM_TETHER * alpha;
            n.vx += -Math.sin(currentAngle) * f;
            n.vy += Math.cos(currentAngle) * f;
        }

        for (const n of nodes) {
            if (n.layoutAngle == null || n.fx != null || n.fy != null) continue;
            const currentAngle = Math.atan2(n.y, n.x);
            const angleDiff = shortestGraphAngle(currentAngle, n.layoutAngle);
            const f = angleDiff * (n.layoutTether || PLANNING_HIERARCHY_LAYOUT_TETHER) * alpha;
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
                    const f = (minDist - d) / d * 0.5;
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
                const sameRingPull = s.layoutAngle != null && t.layoutAngle != null
                    && HIERARCHY_RELATION_KINDS.includes(l.relationKind)
                    ? PLANNING_HIERARCHY_LINK_PULL
                    : 2.0;
                const f = angleDiff * sameRingPull * alpha;
                s.vx += (-Math.sin(sAngle)) * f;
                s.vy += (Math.cos(sAngle)) * f;
                t.vx -= (-Math.sin(tAngle)) * f;
                t.vy -= (Math.cos(tAngle)) * f;
            } else {
                const f = (d - 60) * 0.02 * alpha;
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

    return { tick, restart: () => { alpha = 0.3; simRunning = true; }, setAlpha: (a) => { alpha = a; } };
}

const darkMode = ${isDark ? "true" : "false"};
const linkColor = darkMode ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';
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

    for (const n of nodes) {
        const r = getR(n);
        const color = getNodeColor(n);
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.globalAlpha = 1;
        ctx.fill();
        ctx.globalAlpha = 1;
    }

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

window.initGraphData = function(json) {
    try {
        const data = JSON.parse(json);
        initGraph(data);
    } catch(e) { console.error(e); }
};

if (window.__GRAPH_DATA__) {
    initGraph(window.__GRAPH_DATA__);
}
</script>
</body>
</html>
`;
