import React from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n/LanguageContext";

const CategoryNode = ({
  node,
  depth,
  styles,
  colors,
  expandedCategories,
  selectedId,
  onToggleCategory,
  onSelectItem,
}) => {
  const isExpanded = !!expandedCategories[node.id];
  const paddingLeft = depth * 20;
  const hasChildren = node.children.length > 0 || node.items.length > 0;

  return (
    <View key={node.id}>
      <Bounceable
        style={[styles.itemRow, styles.visionRow, { paddingLeft }]}
        onPress={() => onToggleCategory(node.id)}
      >
        {depth > 0 ? (
          <View
            style={[
              styles.connector,
              { left: paddingLeft - 14, top: 0, bottom: 0 },
            ]}
          />
        ) : null}
        <View
          style={[
            styles.iconBox,
            depth === 0 ? styles.neutralIconBox : styles.softIconBox,
          ]}
        >
          <Ionicons
            name={depth === 0 ? "folder" : "folder-open"}
            size={depth === 0 ? 16 : 14}
            color={depth === 0 ? colors.iconPrimary : colors.iconMuted}
          />
        </View>
        <Text
          style={[
            styles.visionTitle,
            depth > 0 ? { fontSize: 15, fontWeight: "500" } : null,
          ]}
        >
          {node.title}
        </Text>
        {hasChildren ? (
          <Ionicons
            name={isExpanded ? "chevron-up" : "chevron-down"}
            size={18}
            color={colors.iconMuted}
          />
        ) : null}
      </Bounceable>

      {isExpanded ? (
        <View>
          {node.children.map((childNode) => (
            <CategoryNode
              key={childNode.id}
              node={childNode}
              depth={depth + 1}
              styles={styles}
              colors={colors}
              expandedCategories={expandedCategories}
              selectedId={selectedId}
              onToggleCategory={onToggleCategory}
              onSelectItem={onSelectItem}
            />
          ))}

          {node.items.map((item) => (
            <Bounceable
              key={item.id}
              style={[
                styles.itemRow,
                styles.projectRow,
                { paddingLeft: paddingLeft + 20 },
              ]}
              onPress={() => onSelectItem(item)}
            >
              <View style={[styles.connector, { left: paddingLeft + 6 }]} />
              <View
                style={[
                  styles.iconBox,
                  styles.softIconBox,
                ]}
              >
                <Ionicons name="cube-outline" size={12} color={colors.iconMuted} />
              </View>
              <Text style={styles.itemTitle}>{item.title}</Text>
              {selectedId === item.id ? (
                <Ionicons name="checkmark" size={18} color={colors.accent} />
              ) : null}
            </Bounceable>
          ))}
        </View>
      ) : null}
    </View>
  );
};

export default function ContextPickerItemMode({
  inboxItems,
  categoryNodes,
  expandedCategories,
  selectedId,
  styles,
  colors,
  onToggleCategory,
  onSelectItem,
}) {
  const { t } = useLanguage();
  const inboxTitle = `${t("domain.inbox", "收件箱")} (${t(
    "domain.categories.uncategorized",
    "未分类",
  )})`;

  return (
    <View>
      {inboxItems.length > 0 ? (
        <View style={styles.visionGroup}>
          <View style={[styles.itemRow, styles.visionRow, { opacity: 0.8 }]}>
            <View style={[styles.iconBox, styles.neutralIconBox]}>
              <Ionicons name="inbox" size={16} color={colors.iconPrimary} />
            </View>
            <Text style={styles.visionTitle}>{inboxTitle}</Text>
          </View>
          {inboxItems.map((item) => (
            <Bounceable
              key={item.id}
              style={[styles.itemRow, styles.projectRow]}
              onPress={() => onSelectItem(item)}
            >
              <View style={styles.connector} />
              <View
                style={[
                  styles.iconBox,
                  styles.softIconBox,
                ]}
              >
                <Ionicons name="cube-outline" size={12} color={colors.iconMuted} />
              </View>
              <Text style={styles.itemTitle}>{item.title}</Text>
              {selectedId === item.id ? (
                <Ionicons name="checkmark" size={18} color={colors.accent} />
              ) : null}
            </Bounceable>
          ))}
        </View>
      ) : null}

      {categoryNodes.map((node) => (
        <View key={node.id} style={styles.visionGroup}>
          <CategoryNode
            node={node}
            depth={0}
            styles={styles}
            colors={colors}
            expandedCategories={expandedCategories}
            selectedId={selectedId}
            onToggleCategory={onToggleCategory}
            onSelectItem={onSelectItem}
          />
        </View>
      ))}
    </View>
  );
}
