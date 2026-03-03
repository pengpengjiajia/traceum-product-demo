import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { getStatisticsData, getMonthlyItemTrend, getSpendingByCategory } from "@shared/database";

// Premium Palette
const COLORS = {
  background: "#F5F7FA",
  card: "#FFFFFF",
  primaryText: "#1A1A1A",
  secondaryText: "#8E8E93",
  accent: "#007AFF",
  accentBg: "#E1F0FF",
  chart1: "#FF9500",
  chart2: "#34C759",
  chart3: "#5856D6",
  chart4: "#FF2D55",
  chart5: "#AF52DE",
};

const SHADOW = {
  elevation: 3,
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.08,
  shadowRadius: 6,
};

const { width } = Dimensions.get("window");

const StatCard = ({ title, value, unit, icon, color }) => (
  <View style={styles.statCard}>
    <View style={[styles.iconContainer, { backgroundColor: color }]}>
      <Ionicons name={icon} size={20} color="#FFF" />
    </View>
    <View>
      <Text style={styles.statTitle}>{title}</Text>
      <View style={{ flexDirection: "row", alignItems: "baseline" }}>
        <Text style={styles.statValue}>{value}</Text>
        {unit && <Text style={styles.statUnit}>{unit}</Text>}
      </View>
    </View>
  </View>
);

const BarChartRow = ({ label, count, total, color }) => {
  const percentage = total > 0 ? (count / total) * 100 : 0;
  return (
    <View style={styles.chartRow}>
      <View style={styles.chartLabelContainer}>
        <Text style={styles.chartLabel} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <View style={styles.chartBarContainer}>
        <View
          style={[
            styles.chartBar,
            { width: `${percentage}%`, backgroundColor: color },
          ]}
        />
      </View>
      <Text style={styles.chartValue}>{count}</Text>
    </View>
  );
};

export default function StatisticsScreen({ navigation }) {
  const [data, setData] = useState(null);
  const [trend, setTrend] = useState([]);
  const [spending, setSpending] = useState({ categories: [], total: 0 });
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const [stats, trendData, spendData] = await Promise.all([
      getStatisticsData(),
      getMonthlyItemTrend(),
      getSpendingByCategory(),
    ]);
    setData(stats);
    setTrend(trendData);
    setSpending(spendData);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (!data) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.loadingText}>Loading data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Prepare chart colors
  const chartColors = [
    COLORS.chart1,
    COLORS.chart2,
    COLORS.chart3,
    COLORS.chart4,
    COLORS.chart5,
    COLORS.accent,
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.primaryText} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>数据统计中心</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* 1. Overview Cards */}
        <View style={styles.overviewGrid}>
          <StatCard
            title="实体总数"
            value={data.totalItems}
            unit="个"
            icon="cube"
            color={COLORS.chart1}
          />
          <StatCard
            title="资产估值"
            value={data.totalValue.toLocaleString()}
            unit="CNY"
            icon="wallet"
            color={COLORS.chart2}
          />
        </View>

        <View style={styles.overviewGrid}>
          <StatCard
            title="日记篇数"
            value={data.totalDiaries}
            unit="篇"
            icon="book"
            color={COLORS.chart3}
          />
          {/* Placeholder for future metric */}
          <StatCard
            title="提及互动"
            value={data.topMentions.reduce((acc, curr) => acc + curr.count, 0)}
            unit="次"
            icon="heart"
            color={COLORS.chart4}
          />
        </View>

        {/* 2. Status Distribution */}
        <View style={[styles.card, styles.chartCard]}>
          <Text style={styles.cardTitle}>状态分布</Text>
          {data.statusDistribution.length > 0 ? (
            data.statusDistribution.map((item, index) => (
              <BarChartRow
                key={index}
                label={item.status || "未设置"}
                count={item.count}
                total={data.totalItems}
                color={chartColors[index % chartColors.length]}
              />
            ))
          ) : (
            <Text style={styles.emptyText}>暂无数据</Text>
          )}
        </View>

        {/* 3. Category Breakdown */}
        <View style={[styles.card, styles.chartCard]}>
          <Text style={styles.cardTitle}>分类占比 (Top 10)</Text>
          {data.categoryBreakdown.length > 0 ? (
            data.categoryBreakdown
              .slice(0, 10)
              .map((item, index) => (
                <BarChartRow
                  key={index}
                  label={item.title}
                  count={item.count}
                  total={data.totalItems}
                  color={COLORS.accent}
                />
              ))
          ) : (
            <Text style={styles.emptyText}>暂无数据</Text>
          )}
        </View>

        {/* 4. Top Mentions (Memory Kings) */}
        <View style={[styles.card, styles.chartCard]}>
          <Text style={styles.cardTitle}>👑 记忆之王 (提及次数)</Text>
          {data.topMentions.length > 0 ? (
            data.topMentions.map((item, index) => (
              <View key={index} style={styles.rankRow}>
                <View
                  style={[
                    styles.rankBadge,
                    {
                      backgroundColor:
                        index === 0
                          ? "#FFD700"
                          : index === 1
                            ? "#C0C0C0"
                            : index === 2
                              ? "#CD7F32"
                              : "#F2F2F7",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.rankText,
                      index > 2 && { color: COLORS.secondaryText },
                    ]}
                  >
                    {index + 1}
                  </Text>
                </View>
                <Text style={styles.rankTitle}>{item.title}</Text>
                <Text style={styles.rankValue}>{item.count} 次</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>日记中还没提到过实体哦</Text>
          )}
        </View>

        {/* 5. Monthly Trend */}
        {trend.length > 0 && (
          <View style={[styles.card, styles.chartCard]}>
            <Text style={styles.cardTitle}>📈 月度新增趋势</Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 4 }}>
              {trend.map((item) => {
                const maxCount = Math.max(...trend.map(t => t.count), 1);
                const barH = Math.max((item.count / maxCount) * 90, 2);
                return (
                  <View key={item.month} style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={{ fontSize: 10, color: COLORS.secondaryText, marginBottom: 4 }}>
                      {item.count > 0 ? item.count : ''}
                    </Text>
                    <View style={{
                      width: '70%', height: barH, borderRadius: 4,
                      backgroundColor: item.count > 0 ? COLORS.accent : '#E8E8ED',
                    }} />
                    <Text style={{ fontSize: 9, color: COLORS.secondaryText, marginTop: 4 }}>
                      {item.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* 6. Spending Analysis */}
        {spending.categories.length > 0 && (
          <View style={[styles.card, styles.chartCard]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <Text style={styles.cardTitle}>💰 消费分析</Text>
              <Text style={{ fontSize: 13, color: COLORS.secondaryText }}>总计 ¥{spending.total.toLocaleString()}</Text>
            </View>
            {spending.categories.map((item, index) => {
              const pct = spending.total > 0 ? (item.amount / spending.total) * 100 : 0;
              return (
                <View key={index} style={styles.chartRow}>
                  <View style={styles.chartLabelContainer}>
                    <Text style={styles.chartLabel} numberOfLines={1}>{item.category}</Text>
                  </View>
                  <View style={styles.chartBarContainer}>
                    <View style={[
                      styles.chartBar,
                      { width: `${pct}%`, backgroundColor: chartColors[index % chartColors.length] },
                    ]} />
                  </View>
                  <Text style={[styles.chartValue, { width: 60 }]}>¥{item.amount.toLocaleString()}</Text>
                </View>
              );
            })}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: COLORS.secondaryText,
    fontSize: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  backButton: {
    marginRight: 15,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: COLORS.primaryText,
  },
  scrollContent: {
    padding: 20,
  },

  // Overview
  overviewGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  statCard: {
    flex: 0.48,
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 15,
    ...SHADOW,
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  statTitle: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: COLORS.primaryText,
    marginRight: 4,
  },
  statUnit: {
    fontSize: 11,
    color: COLORS.secondaryText,
    fontWeight: "500",
  },

  // Chart Card
  card: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    ...SHADOW,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.primaryText,
    marginBottom: 20,
  },
  chartRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  chartLabelContainer: {
    width: 70,
    marginRight: 10,
  },
  chartLabel: {
    fontSize: 13,
    color: COLORS.primaryText,
  },
  chartBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: "#F2F2F7",
    borderRadius: 4,
    overflow: "hidden",
    marginRight: 10,
  },
  chartBar: {
    height: "100%",
    borderRadius: 4,
  },
  chartValue: {
    width: 30,
    fontSize: 13,
    color: COLORS.secondaryText,
    textAlign: "right",
  },
  emptyText: {
    color: COLORS.secondaryText,
    textAlign: "center",
    paddingVertical: 10,
  },

  // Rank List
  rankRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F9F9F9",
  },
  rankBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  rankText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#FFF",
  },
  rankTitle: {
    flex: 1,
    fontSize: 15,
    color: COLORS.primaryText,
  },
  rankValue: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.accent,
  },
});
