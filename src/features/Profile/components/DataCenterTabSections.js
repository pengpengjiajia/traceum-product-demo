import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";

const SOUL_COLORS = {
  haze: "#A8B8C8",
  crystal: "#7BB8D4",
  star: "#F5C842",
  pure: "#8E8E93",
  bloom: "#E08080",
  moss: "#7BAE84",
};

const THOUGHT_TYPE_LABELS = {
  thought: "卡片",
  pile: "卡片堆",
  board: "白板",
  moment: "此刻",
};

const HeroCard = ({ value, label, unit, styles, colors, flex = 1 }) => (
  <View style={[styles.heroCard, { flex }]}>
    <View style={localStyles.baselineRow}>
      <Text style={[styles.heroValue, { color: colors.primaryText }]}>{value ?? "—"}</Text>
      {unit ? (
        <Text style={[styles.heroUnit, { color: colors.secondaryText }]}>{unit}</Text>
      ) : null}
    </View>
    <Text style={[styles.heroLabel, { color: colors.secondaryText }]}>{label}</Text>
  </View>
);

const Divider = ({ styles, lineColor }) => (
  <View style={[styles.heroDivider, { backgroundColor: lineColor }]} />
);

const MiniBar = ({ data, valueKey = "count", colors, accentColor, lineColor }) => {
  if (!data?.length) return null;
  const maxVal = Math.max(...data.map((d) => d[valueKey] || 0), 1);

  return (
    <View style={localStyles.miniBarRow}>
      {data.map((item, i) => {
        const barH = Math.max(((item[valueKey] || 0) / maxVal) * 54, 2);
        const hasValue = (item[valueKey] || 0) > 0;
        const label = (item.month || "").slice(5) || String(i + 1).padStart(2, "0");
        return (
          <View key={i} style={localStyles.miniBarItem}>
            {hasValue && (
              <Text style={[localStyles.miniBarValue, { color: colors.secondaryText }]}>
                {item[valueKey]}
              </Text>
            )}
            <View
              style={[
                localStyles.miniBarStick,
                {
                  height: barH,
                  backgroundColor: hasValue ? accentColor : lineColor,
                  opacity: hasValue ? 1 : 0.4,
                },
              ]}
            />
            <Text style={[localStyles.miniBarLabel, { color: colors.secondaryText }]}>
              {label}月
            </Text>
          </View>
        );
      })}
    </View>
  );
};

const BarRow = ({ label, pct, color, rightText, styles, colors }) => (
  <View style={styles.barRow}>
    <View style={styles.barLabelBox}>
      <Text style={[styles.barLabel, { color: colors.primaryText }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
    <View style={[styles.barBg, { backgroundColor: colors.background }]}>
      <View
        style={[styles.barFill, { width: `${Math.max(pct, 1)}%`, backgroundColor: color }]}
      />
    </View>
    <Text style={[styles.barCount, { color: colors.secondaryText }]}>{rightText}</Text>
  </View>
);

export function PossessTab({
  styles,
  colors,
  navigation,
  itemStats,
  museumItems,
  accentColor,
  lineColor,
  dustyBackground,
  dustyTextColor,
}) {
  const d = itemStats;
  const fmtNo = (n) => n?.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
  const hasCost = d?.dailyCost > 0;
  const hasHolding = d?.avgHoldingDays > 0;
  const hasDusty = d?.dustyCount > 0;

  return (
    <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
        <View style={styles.heroRow}>
          <HeroCard value={d?.totalItems || "—"} unit="件" label="在手物品" styles={styles} colors={colors} />
          {d?.totalValue > 0 && (
            <>
              <Divider styles={styles} lineColor={lineColor} />
              <HeroCard
                value={`¥${fmtNo(d.totalValue)}`}
                label="估值"
                styles={styles}
                colors={colors}
              />
            </>
          )}
          {d?.farewellCount > 0 && (
            <>
              <Divider styles={styles} lineColor={lineColor} />
              <HeroCard
                value={d.farewellCount}
                unit="件"
                label="已告别"
                styles={styles}
                colors={colors}
              />
            </>
          )}
        </View>

        {(hasCost || hasHolding) && (
          <>
            <View style={[localStyles.fullWidthDivider, { backgroundColor: lineColor }]} />
            <View style={localStyles.insightRow}>
              {hasCost && (
                <View style={localStyles.insightCell}>
                  <Text style={[styles.insightValue, { color: colors.primaryText }]}>
                    ¥{d.dailyCost}
                    <Text style={[styles.insightUnit, { color: colors.secondaryText }]}>
                      /天
                    </Text>
                  </Text>
                  <Text
                    style={[
                      styles.insightLabel,
                      localStyles.insightLabelSpacing,
                      { color: colors.secondaryText },
                    ]}
                  >
                    日均摊销（{d.dailyCostItemCount}件）
                  </Text>
                </View>
              )}
              {hasCost && hasHolding && <Divider styles={styles} lineColor={lineColor} />}
              {hasHolding && (
                <View style={localStyles.insightCell}>
                  <Text style={[styles.insightValue, { color: colors.primaryText }]}>
                    {d.avgHoldingDays}
                    <Text style={[styles.insightUnit, { color: colors.secondaryText }]}>
                      天
                    </Text>
                  </Text>
                  <Text
                    style={[
                      styles.insightLabel,
                      localStyles.insightLabelSpacing,
                      { color: colors.secondaryText },
                    ]}
                  >
                    平均持有时长
                  </Text>
                </View>
              )}
            </View>
          </>
        )}
      </View>

      {hasDusty && (
        <View
          style={[
            styles.card,
            styles.dustyCard,
            {
              backgroundColor: dustyBackground,
              shadowColor: colors.primaryText,
            },
          ]}
        >
          <View style={styles.dustyHeader}>
            <View style={[styles.dustyDot, { backgroundColor: colors.primaryText }]} />
            <Text style={[styles.dustyTitle, { color: dustyTextColor }]}>
              {d.dustyCount} 件物品正在蒙尘
            </Text>
          </View>
          <View style={styles.dustyStats}>
            {d.dustyValue > 0 && (
              <Text style={[styles.dustyStat, { color: dustyTextColor }]}>
                价值约 <Text style={styles.dustyEmphasis}>¥{fmtNo(d.dustyValue)}</Text>
                {d.dustyValuePct > 0 ? `，占总估值 ${d.dustyValuePct}%` : ""}
              </Text>
            )}
            {d.avgDustyDays > 0 && (
              <Text style={[styles.dustyStat, { color: dustyTextColor }]}>
                平均已蒙尘 <Text style={styles.dustyEmphasis}>{d.avgDustyDays} 天</Text>
              </Text>
            )}
          </View>
        </View>
      )}

      {d?.oldestItem?.days > 0 && (
        <View style={[styles.card, styles.companionCard, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
          <Text style={[styles.companionLabel, { color: colors.secondaryText }]}>陪伴最久</Text>
          <Text style={[styles.companionTitle, { color: colors.primaryText }]} numberOfLines={1}>
            {d.oldestItem.title}
          </Text>
          <Text style={[styles.companionDays, { color: colors.secondaryText }]}>
            已陪伴你 {d.oldestItem.days} 天
          </Text>
        </View>
      )}

      {d?.monthlyTrend?.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
          <Text style={[styles.cardTitle, { color: colors.primaryText }]}>近半年新增</Text>
          <MiniBar
            data={d.monthlyTrend}
            valueKey="count"
            colors={colors}
            accentColor={accentColor}
            lineColor={lineColor}
          />
        </View>
      )}

      <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
        <View style={styles.museumHeader}>
          <Text style={[styles.cardTitle, localStyles.cardTitleNoMargin, { color: colors.primaryText }]}>
            旧物博物馆
          </Text>
          <Bounceable style={styles.museumAllBtn} onPress={() => navigation.navigate("Museum")}>
            <Text style={[styles.museumAllText, { color: accentColor }]}>查看全部</Text>
            <Ionicons name="chevron-forward" size={12} color={accentColor} />
          </Bounceable>
        </View>

        {museumItems.length === 0 ? (
          <Text style={[styles.museumEmpty, { color: colors.secondaryText }]}>一切仍在身边</Text>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.museumScroll}
            style={localStyles.museumScroll}
          >
            {museumItems.map((item) => (
              <Bounceable
                key={item.id}
                style={styles.museumTile}
                onPress={() => navigation.navigate("MuseumDetail", { item })}
              >
                {item.image ? (
                  <Image source={item.image} style={styles.museumImg} contentFit="cover" />
                ) : (
                  <View
                    style={[
                      styles.museumImg,
                      localStyles.museumPlaceholder,
                      { backgroundColor: colors.background },
                    ]}
                  >
                    <Ionicons name="cube-outline" size={18} color={colors.secondaryText} />
                  </View>
                )}
                <Text style={[styles.museumItemTitle, { color: colors.secondaryText }]} numberOfLines={1}>
                  {item.title}
                </Text>
              </Bounceable>
            ))}
          </ScrollView>
        )}
      </View>

      <View style={localStyles.footerSpace} />
    </ScrollView>
  );
}

export function ActionTab({ styles, colors, focusStats, accentColor, lineColor }) {
  const d = focusStats;
  const total = d?.totalMinutes || 0;
  const heroVal =
    total > 0
      ? Math.floor(total / 60) > 0
        ? `${Math.floor(total / 60)}h ${total % 60}m`
        : `${total}m`
      : null;
  const maxMin =
    d?.topActions?.length > 0 ? Math.max(...d.topActions.map((a) => a.minutes), 1) : 1;

  return (
    <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={[styles.card, styles.heroRow, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
        <HeroCard value={heroVal} label="累计专注" styles={styles} colors={colors} />
      </View>

      {d?.topActions?.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
          <Text style={[styles.cardTitle, { color: colors.primaryText }]}>投入最多的行动</Text>
          {d.topActions.map((item, i) => {
            const mins = item.minutes;
            const display =
              mins >= 60
                ? `${Math.floor(mins / 60)}h${mins % 60 > 0 ? `${mins % 60}m` : ""}`
                : `${mins}m`;

            return (
              <View key={i} style={styles.barRow}>
                <View
                  style={[
                    styles.soulDot,
                    { backgroundColor: SOUL_COLORS[item.color_type] || SOUL_COLORS.pure },
                  ]}
                />
                <View style={styles.barLabelBox}>
                  <Text style={[styles.barLabel, { color: colors.primaryText }]} numberOfLines={1}>
                    {item.title || "未命名行动"}
                  </Text>
                </View>
                <View style={[styles.barBg, { backgroundColor: colors.background }]}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${Math.max((item.minutes / maxMin) * 100, 1)}%`,
                        backgroundColor: SOUL_COLORS[item.color_type] || accentColor,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.barCount, { color: colors.secondaryText }]}>{display}</Text>
              </View>
            );
          })}
        </View>
      )}

      {d?.monthlyTrend?.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
          <Text style={[styles.cardTitle, { color: colors.primaryText }]}>近半年专注（分钟）</Text>
          <MiniBar
            data={d.monthlyTrend}
            valueKey="minutes"
            colors={colors}
            accentColor={accentColor}
            lineColor={lineColor}
          />
        </View>
      )}

      <View style={localStyles.footerSpace} />
    </ScrollView>
  );
}

export function CreateTab({ styles, colors, thoughtStats, accentColor, lineColor }) {
  const d = thoughtStats;

  return (
    <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={[styles.card, styles.heroRow, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
        <HeroCard value={d?.total || null} unit="条" label="想法总数" styles={styles} colors={colors} />
        {d?.iterationCount > 0 && (
          <>
            <Divider styles={styles} lineColor={lineColor} />
            <HeroCard
              value={d.iterationCount}
              unit="次"
              label="迭代归档"
              styles={styles}
              colors={colors}
            />
          </>
        )}
      </View>

      {d?.byType?.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
          <Text style={[styles.cardTitle, { color: colors.primaryText }]}>内容构成</Text>
          {d.byType.map((item, i) => (
            <BarRow
              key={i}
              label={THOUGHT_TYPE_LABELS[item.type] || item.type}
              pct={d.total > 0 ? (item.count / d.total) * 100 : 0}
              color={accentColor}
              rightText={item.count}
              styles={styles}
              colors={colors}
            />
          ))}
        </View>
      )}

      {d?.monthlyTrend?.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
          <Text style={[styles.cardTitle, { color: colors.primaryText }]}>近半年产出</Text>
          <MiniBar
            data={d.monthlyTrend}
            valueKey="count"
            colors={colors}
            accentColor={accentColor}
            lineColor={lineColor}
          />
        </View>
      )}

      <View style={localStyles.footerSpace} />
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  baselineRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 2,
  },
  miniBarRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 72,
    gap: 4,
    marginTop: 8,
  },
  miniBarItem: {
    flex: 1,
    alignItems: "center",
  },
  miniBarValue: {
    fontSize: 9,
    marginBottom: 2,
  },
  miniBarStick: {
    width: "68%",
    borderRadius: 3,
  },
  miniBarLabel: {
    fontSize: 8,
    marginTop: 3,
  },
  fullWidthDivider: {
    height: StyleSheet.hairlineWidth,
    width: "100%",
    marginVertical: 14,
  },
  insightRow: {
    flexDirection: "row",
  },
  insightCell: {
    flex: 1,
    alignItems: "center",
  },
  insightLabelSpacing: {
    marginTop: 3,
  },
  cardTitleNoMargin: {
    marginBottom: 0,
  },
  museumScroll: {
    marginTop: 14,
  },
  museumPlaceholder: {
    justifyContent: "center",
    alignItems: "center",
  },
  footerSpace: {
    height: 40,
  },
});
