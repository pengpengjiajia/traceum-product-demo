/**
 * DataCenterScreen — 回望
 *
 * 「拥有」: 英雄数字 + 日均摊销 + 蒙尘警示 + 陪伴最久 + 月度趋势 + 博物馆
 * 「行动」: 累计专注 + 灵魂色分布 + 月度趋势
 * 「创作」: 想法总数 + 类型构成 + 月度产出
 */

import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator,
  Animated, Pressable, Dimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '@shared/context/ThemeContext';
import Bounceable from '@shared/components/ui/Bounceable';
import { db } from '@shared/database/core';
import { getItemStats } from '@shared/database/items';
import { getFocusStats } from '@shared/database/pomodoro';
import { getThoughtStats } from '@shared/database/thoughts';
import DraggablePillRow from '@features/Warehouse/components/DraggablePillRow';

const { width } = Dimensions.get('window');
const MUSEUM_TILE = (width - 32 - 32) / 4.5; // 4+个半显示

// 实体状态 → 颜色（与 AddItemScreen.styles STATUS_OPTIONS_STANDARD 的 key 对齐）
const STATUS_COLORS = {
  '心愿单': '#1C1C1E',
  '待购买': '#1C1C1E',
  '正在使用': '#3C3C43',
  '冷落期': '#8E8E93',
};

// 灵魂色
const SOUL_COLORS = {
  haze: '#A8B8C8', crystal: '#7BB8D4', star: '#F5C842',
  pure: '#8E8E93', bloom: '#E08080', moss: '#7BAE84',
};
const SOUL_LABELS = {
  haze: '迷雾', crystal: '水晶', star: '星光',
  pure: '纯粹', bloom: '绽放', moss: '青苔',
};

// 想法类型
const THOUGHT_TYPE_LABELS = {
  thought: '想法', pile: '堆', booklet: '册', board: '白板', moment: '此刻',
};

const TABS = [
  { id: 'possess', label: '拥有', icon: 'cube-outline' },
  { id: 'action',  label: '行动', icon: 'timer-outline' },
  { id: 'create',  label: '创作', icon: 'pencil-outline' },
];

// ─── 小工具组件 ───────────────────────────────────────────────

/** 英雄数字卡 */
const HeroCard = ({ value, label, unit, C, flex = 1 }) => (
  <View style={[ss.heroCard, { flex }]}>
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 2 }}>
      <Text style={[ss.heroValue, { color: C.primaryText }]}>{value ?? '—'}</Text>
      {unit ? <Text style={[ss.heroUnit, { color: C.secondaryText }]}>{unit}</Text> : null}
    </View>
    <Text style={[ss.heroLabel, { color: C.secondaryText }]}>{label}</Text>
  </View>
);

/** 分隔竖线 */
const VDivider = ({ C }) => (
  <View style={[ss.heroDivider, { backgroundColor: C.line || '#E5E5EA' }]} />
);

/** 小洞察格（2列并排） */
const InsightCell = ({ icon, value, unit, label, C, accent }) => (
  <View style={ss.insightCell}>
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
      {icon ? <Ionicons name={icon} size={14} color={accent || C.secondaryText} /> : null}
      <Text style={[ss.insightValue, { color: accent || C.primaryText }]}>{value}</Text>
      {unit ? <Text style={[ss.insightUnit, { color: C.secondaryText }]}>{unit}</Text> : null}
    </View>
    <Text style={[ss.insightLabel, { color: C.secondaryText }]}>{label}</Text>
  </View>
);

/** 横向百分条 */
const BarRow = ({ label, pct, color, rightText, C }) => (
  <View style={ss.barRow}>
    <View style={ss.barLabelBox}>
      <Text style={[ss.barLabel, { color: C.primaryText }]} numberOfLines={1}>{label}</Text>
    </View>
    <View style={[ss.barBg, { backgroundColor: C.background }]}>
      <View style={[ss.barFill, { width: `${Math.max(pct, 1)}%`, backgroundColor: color }]} />
    </View>
    <Text style={[ss.barCount, { color: C.secondaryText }]}>{rightText}</Text>
  </View>
);

/** 月度迷你柱 */
const MiniBar = ({ data, valueKey = 'count', C }) => {
  if (!data?.length) return null;
  const maxVal = Math.max(...data.map(d => d[valueKey] || 0), 1);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 72, gap: 4, marginTop: 8 }}>
      {data.map((item, i) => {
        const barH = Math.max(((item[valueKey] || 0) / maxVal) * 54, 2);
        const hasValue = (item[valueKey] || 0) > 0;
        const label = (item.month || '').slice(5) || String(i + 1).padStart(2, '0');
        return (
          <View key={i} style={{ flex: 1, alignItems: 'center' }}>
            {hasValue && (
              <Text style={{ fontSize: 9, color: C.secondaryText, marginBottom: 2 }}>
                {item[valueKey]}
              </Text>
            )}
            <View style={{
              width: '68%', height: barH, borderRadius: 3,
              backgroundColor: hasValue ? '#007AFF' : (C.line || '#EBEBEB'),
              opacity: hasValue ? 1 : 0.4,
            }} />
            <Text style={{ fontSize: 8, color: C.secondaryText, marginTop: 3 }}>{label}月</Text>
          </View>
        );
      })}
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
export default function DataCenterScreen({ navigation }) {
  const { theme } = useTheme();
  const C = theme.colors;

  const [activeTab, setActiveTab] = useState('possess');
  const [itemStats, setItemStats]       = useState(null);
  const [focusStats, setFocusStats]     = useState(null);
  const [thoughtStats, setThoughtStats] = useState(null);
  const [museumItems, setMuseumItems]   = useState([]);
  const [loading, setLoading] = useState(true);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const loadAll = useCallback(async () => {
    setLoading(true);
    fadeAnim.setValue(0);
    try {
      const [items, focus, thoughts, museum] = await Promise.all([
        getItemStats(),
        getFocusStats(),
        getThoughtStats(),
        db.getAllAsync("SELECT id, title, image FROM items WHERE status = '告别' ORDER BY updated_at DESC LIMIT 16"),
      ]);
      setItemStats(items);
      setFocusStats(focus);
      setThoughtStats(thoughts);
      setMuseumItems(museum || []);
    } finally {
      setLoading(false);
      Animated.timing(fadeAnim, { toValue: 1, duration: 380, useNativeDriver: true }).start();
    }
  }, []);

  useFocusEffect(useCallback(() => {
    loadAll();
    return () => fadeAnim.setValue(0);
  }, [loadAll]));

  const switchTab = (id) => {
    if (id === activeTab) return;
    fadeAnim.setValue(0);
    setActiveTab(id);
    Animated.timing(fadeAnim, { toValue: 1, duration: 280, useNativeDriver: true }).start();
  };

  // ─── 拥有 Tab ────────────────────────────────────────────────
  const renderPossess = () => {
    const d = itemStats;

    const fmtNo = (n) => n?.toLocaleString('zh-CN', { maximumFractionDigits: 0 });
    const hasCost = d?.dailyCost > 0;
    const hasHolding = d?.avgHoldingDays > 0;
    const hasDusty = d?.dustyCount > 0;

    return (
      <ScrollView contentContainerStyle={ss.tabContent} showsVerticalScrollIndicator={false}>

        {/* ① 英雄区（含洞察行） */}
        <View style={[ss.card, { backgroundColor: C.card }]}>
          {/* 第一行：在手 / 估值 / 已告别 */}
          <View style={ss.heroRow}>
            <HeroCard
              value={d?.totalItems || '—'} unit="件" label="在手物品" C={C}
            />
            {d?.totalValue > 0 && <>
              <VDivider C={C} />
              <HeroCard value={`¥${fmtNo(d.totalValue)}`} label="估值" C={C} />
            </>}
            {d?.farewellCount > 0 && <>
              <VDivider C={C} />
              <HeroCard value={d.farewellCount} unit="件" label="已告别" C={C} />
            </>}
          </View>

          {/* 第二行：日均摊销 + 平均持有（有数据才出现） */}
          {(hasCost || hasHolding) && (
            <>
              <View style={[ss.heroDivider, { height: StyleSheet.hairlineWidth, width: '100%', marginVertical: 14, backgroundColor: C.line || '#E5E5EA' }]} />
              <View style={{ flexDirection: 'row' }}>
                {hasCost && (
                  <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={[ss.insightValue, { color: C.primaryText }]}>
                      ¥{d.dailyCost}<Text style={[ss.insightUnit, { color: C.secondaryText }]}>/天</Text>
                    </Text>
                    <Text style={[ss.insightLabel, { color: C.secondaryText, marginTop: 3 }]}>
                      日均摊销（{d.dailyCostItemCount}件）
                    </Text>
                  </View>
                )}
                {hasCost && hasHolding && (
                  <View style={[ss.heroDivider, { backgroundColor: C.line || '#E5E5EA' }]} />
                )}
                {hasHolding && (
                  <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={[ss.insightValue, { color: C.primaryText }]}>
                      {d.avgHoldingDays}<Text style={[ss.insightUnit, { color: C.secondaryText }]}>天</Text>
                    </Text>
                    <Text style={[ss.insightLabel, { color: C.secondaryText, marginTop: 3 }]}>平均持有时长</Text>
                  </View>
                )}
              </View>
            </>
          )}
        </View>

        {/* ③ 蒙尘警示（仅在有蒙尘时出现） */}
        {hasDusty && (
          <View style={[ss.card, ss.dustyCard, { backgroundColor: '#FFF9ED' }]}>
            <View style={ss.dustyHeader}>
              <View style={ss.dustyDot} />
              <Text style={ss.dustyTitle}>
                {d.dustyCount} 件物品正在蒙尘
              </Text>
            </View>
            <View style={ss.dustyStats}>
              {d.dustyValue > 0 && (
                <Text style={ss.dustyStat}>
                  价值约 <Text style={ss.dustyEmphasis}>¥{fmtNo(d.dustyValue)}</Text>
                  {d.dustyValuePct > 0 ? `，占总估值 ${d.dustyValuePct}%` : ''}
                </Text>
              )}
              {d.avgDustyDays > 0 && (
                <Text style={ss.dustyStat}>
                  平均已蒙尘 <Text style={ss.dustyEmphasis}>{d.avgDustyDays} 天</Text>
                </Text>
              )}
            </View>
          </View>
        )}

        {/* ④ 陪伴最久 */}
        {d?.oldestItem?.days > 0 && (
          <View style={[ss.card, ss.companionCard, { backgroundColor: C.card }]}>
            <Text style={[ss.companionLabel, { color: C.secondaryText }]}>陪伴最久</Text>
            <Text style={[ss.companionTitle, { color: C.primaryText }]} numberOfLines={1}>
              {d.oldestItem.title}
            </Text>
            <Text style={[ss.companionDays, { color: C.secondaryText }]}>
              已陪伴你 {d.oldestItem.days} 天
            </Text>
          </View>
        )}

        {/* ⑤ 月度新增趋势 */}
        {d?.monthlyTrend?.length > 0 && (
          <View style={[ss.card, { backgroundColor: C.card }]}>
            <Text style={[ss.cardTitle, { color: C.primaryText }]}>近半年新增</Text>
            <MiniBar data={d.monthlyTrend} valueKey="count" C={C} />
          </View>
        )}

        {/* ⑥ 旧物博物馆 */}
        <View style={[ss.card, { backgroundColor: C.card }]}>
          <View style={ss.museumHeader}>
            <Text style={[ss.cardTitle, { color: C.primaryText, marginBottom: 0 }]}>旧物博物馆</Text>
            <Bounceable style={ss.museumAllBtn} onPress={() => navigation.navigate('Museum')}>
              <Text style={ss.museumAllText}>查看全部</Text>
              <Ionicons name="chevron-forward" size={12} color="#007AFF" />
            </Bounceable>
          </View>

          {museumItems.length === 0 ? (
            <Text style={[ss.museumEmpty, { color: C.secondaryText }]}>一切仍在身边</Text>
          ) : (
            <ScrollView
              horizontal showsHorizontalScrollIndicator={false}
              contentContainerStyle={ss.museumScroll} style={{ marginTop: 14 }}
            >
              {museumItems.map(item => (
                <Bounceable
                  key={item.id} style={ss.museumTile}
                  onPress={() => navigation.navigate('MuseumDetail', { item })}
                >
                  {item.image ? (
                    <Image source={item.image} style={ss.museumImg} contentFit="cover" />
                  ) : (
                    <View style={[ss.museumImg, { backgroundColor: C.background, justifyContent: 'center', alignItems: 'center' }]}>
                      <Ionicons name="cube-outline" size={18} color={C.secondaryText} />
                    </View>
                  )}
                  <Text style={[ss.museumItemTitle, { color: C.secondaryText }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                </Bounceable>
              ))}
            </ScrollView>
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    );
  };

  // ─── 行动 Tab ────────────────────────────────────────────────
  const renderAction = () => {
    const d = focusStats;
    const total = d?.totalMinutes || 0;
    const heroVal = total > 0
      ? (Math.floor(total / 60) > 0
        ? `${Math.floor(total / 60)}h ${total % 60}m`
        : `${total}m`)
      : null;
    const maxMin = d?.topActions?.length > 0
      ? Math.max(...d.topActions.map(a => a.minutes), 1) : 1;

    return (
      <ScrollView contentContainerStyle={ss.tabContent} showsVerticalScrollIndicator={false}>
        <View style={[ss.card, ss.heroRow, { backgroundColor: C.card }]}>
          <HeroCard value={heroVal} label="累计专注" C={C} />
        </View>

        {d?.topActions?.length > 0 && (
          <View style={[ss.card, { backgroundColor: C.card }]}>
            <Text style={[ss.cardTitle, { color: C.primaryText }]}>投入最多的行动</Text>
            {d.topActions.map((item, i) => {
              const mins = item.minutes;
              const display = mins >= 60
                ? `${Math.floor(mins / 60)}h${mins % 60 > 0 ? `${mins % 60}m` : ''}`
                : `${mins}m`;
              return (
                <View key={i} style={ss.barRow}>
                  <View style={[ss.soulDot, {
                    backgroundColor: SOUL_COLORS[item.color_type] || SOUL_COLORS.pure,
                  }]} />
                  <View style={ss.barLabelBox}>
                    <Text style={[ss.barLabel, { color: C.primaryText }]} numberOfLines={1}>
                      {item.title || '未命名行动'}
                    </Text>
                  </View>
                  <View style={[ss.barBg, { backgroundColor: C.background }]}>
                    <View style={[ss.barFill, {
                      width: `${Math.max((item.minutes / maxMin) * 100, 1)}%`,
                      backgroundColor: SOUL_COLORS[item.color_type] || '#007AFF',
                    }]} />
                  </View>
                  <Text style={[ss.barCount, { color: C.secondaryText }]}>{display}</Text>
                </View>
              );
            })}
          </View>
        )}

        {d?.monthlyTrend?.length > 0 && (
          <View style={[ss.card, { backgroundColor: C.card }]}>
            <Text style={[ss.cardTitle, { color: C.primaryText }]}>近半年专注（分钟）</Text>
            <MiniBar data={d.monthlyTrend} valueKey="minutes" C={C} />
          </View>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    );
  };

  // ─── 创作 Tab ────────────────────────────────────────────────
  const renderCreate = () => {
    const d = thoughtStats;

    return (
      <ScrollView contentContainerStyle={ss.tabContent} showsVerticalScrollIndicator={false}>
        <View style={[ss.card, ss.heroRow, { backgroundColor: C.card }]}>
          <HeroCard value={d?.total || null} unit="条" label="想法总数" C={C} />
          {d?.iterationCount > 0 && <>
            <VDivider C={C} />
            <HeroCard value={d.iterationCount} unit="次" label="迭代归档" C={C} />
          </>}
        </View>

        {d?.byType?.length > 0 && (
          <View style={[ss.card, { backgroundColor: C.card }]}>
            <Text style={[ss.cardTitle, { color: C.primaryText }]}>内容构成</Text>
            {d.byType.map((item, i) => (
              <BarRow
                key={i}
                label={THOUGHT_TYPE_LABELS[item.type] || item.type}
                pct={d.total > 0 ? (item.count / d.total) * 100 : 0}
                color="#007AFF"
                rightText={item.count}
                C={C}
              />
            ))}
          </View>
        )}

        {d?.monthlyTrend?.length > 0 && (
          <View style={[ss.card, { backgroundColor: C.card }]}>
            <Text style={[ss.cardTitle, { color: C.primaryText }]}>近半年产出</Text>
            <MiniBar data={d.monthlyTrend} valueKey="count" C={C} />
          </View>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    );
  };

  // ─── 主渲染 ───────────────────────────────────────────────────
  return (
    <SafeAreaView edges={['top']} style={[ss.container, { backgroundColor: C.background }]}>
      {/* Header */}
      <View style={ss.header}>
        <Bounceable onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Ionicons name="chevron-back" size={24} color={C.primaryText} />
        </Bounceable>
        <Text style={[ss.headerTitle, { color: C.primaryText }]}>回望</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* ====== 胶囊分类导航（复用标准悬浮胶囊） ====== */}
      <DraggablePillRow
        pills={TABS}
        activeId={activeTab}
        onPress={switchTab}
        style={{ paddingBottom: 16 }}
      />

      {/* 内容 */}
      {loading ? (
        <View style={ss.centerBox}><ActivityIndicator color={C.secondaryText} /></View>
      ) : (
        <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
          {activeTab === 'possess' && renderPossess()}
          {activeTab === 'action'  && renderAction()}
          {activeTab === 'create'  && renderCreate()}
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

// ─── 样式 ──────────────────────────────────────────────────────
const ss = StyleSheet.create({
  container: { flex: 1 },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
  },
  headerTitle: { fontSize: 17, fontWeight: '600' },

  tabBar: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  tabPill: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 5, paddingVertical: 9, borderRadius: 20,
    backgroundColor: 'rgba(142,142,147,0.1)',
  },
  tabLabel: { fontSize: 13, fontWeight: '600' },

  tabContent: { paddingHorizontal: 16, paddingTop: 4 },

  // 卡片基础
  card: {
    borderRadius: 18, padding: 18, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', marginBottom: 14 },

  // 英雄行
  heroRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  heroCard: { alignItems: 'center', paddingVertical: 14 },
  heroValue: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5 },
  heroUnit: { fontSize: 13 },
  heroLabel: { fontSize: 11, marginTop: 3 },
  heroDivider: { width: StyleSheet.hairlineWidth, height: 40 },

  // 英雄第二行洞察
  insightValue: { fontSize: 20, fontWeight: '700' },
  insightUnit: { fontSize: 13 },
  insightLabel: { fontSize: 11 },

  // 蒙尘警示
  dustyCard: { borderRadius: 18, padding: 16, marginBottom: 12 },
  dustyHeader: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 10 },
  dustyDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#1C1C1E' },
  dustyTitle: { fontSize: 15, fontWeight: '700', color: '#A06000' },
  dustyStats: { gap: 4 },
  dustyStat: { fontSize: 13, color: '#A06000', lineHeight: 20 },
  dustyEmphasis: { fontWeight: '700' },

  // 陪伴最久
  companionCard: {},
  companionLabel: { fontSize: 11, marginBottom: 4 },
  companionTitle: { fontSize: 17, fontWeight: '700', marginBottom: 4 },
  companionDays: { fontSize: 13 },

  // 横向条图
  barRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 11 },
  barLabelBox: { width: 60, marginRight: 8 },
  barLabel: { fontSize: 13 },
  barBg: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden', marginRight: 8 },
  barFill: { height: '100%', borderRadius: 3 },
  barCount: { fontSize: 11, textAlign: 'right', minWidth: 30 },
  soulDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },

  // 博物馆
  museumHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  museumAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  museumAllText: { fontSize: 13, color: '#007AFF' },
  museumScroll: { gap: 8 },
  museumTile: { width: MUSEUM_TILE, alignItems: 'center', gap: 5 },
  museumImg: { width: MUSEUM_TILE, height: MUSEUM_TILE, borderRadius: 10 },
  museumItemTitle: { fontSize: 10, width: MUSEUM_TILE, textAlign: 'center' },
  museumEmpty: { fontSize: 13, fontStyle: 'italic', paddingVertical: 20, textAlign: 'center' },
});
