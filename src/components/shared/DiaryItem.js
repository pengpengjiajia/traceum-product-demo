import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// Memoized Helper for parsing mentions
const DiaryContent = React.memo(({ content, mentions, onMentionClick, colors }) => {
    if (!mentions || mentions.length === 0) {
        return <Text style={styles.diaryText}>{content}</Text>;
    }

    // Memoize the parts generation to avoid regex recompilation on every render
    const parts = useMemo(() => {
        const mentionMap = new Map();
        mentions.forEach(m => mentionMap.set(`@${m.item_title} `, m));

        // Also handle the case without trailing space if that's how it's stored or matched
        // But safe to stick to the working logic

        const titles = mentions
            .map(m => m.item_title)
            .filter(t => t)
            .sort((a, b) => b.length - a.length)
            .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

        if (titles.length === 0) return [content];

        // Match @Title (with optional space)
        // The original logic matched `(@(?: ${titles.join('|')}))` which usually implies space.
        // Let's stick to the previous working regex logic but ensure it's robust
        const pattern = new RegExp(`(@(?:${titles.join('|')}))`, 'g');
        return content.split(pattern);
    }, [content, mentions]);

    return (
        <Text style={styles.diaryText}>
            {parts.map((part, index) => {
                // Check if this part is a mention
                // The split keeps the delimiter. The delimiter starts with @
                if (part.startsWith('@')) {
                    // Clean title to look up in mentions
                    // Our regex was simple, so 'part' is exactly the string found.
                    // We need to match it back to the mention object.
                    // The logic in MemoryScreen used a map with keys ` @${m.item_title} ` (with space).
                    // Let's refine the lookup.

                    const title = part.substring(1).trim(); // Remove @ and trim
                    const mention = mentions.find(m => m.item_title === title);

                    if (mention) {
                        return (
                            <Text
                                key={index}
                                style={{ color: '#007AFF', fontWeight: 'bold' }}
                                onPress={(e) => {
                                    e.stopPropagation();
                                    onMentionClick(mention.item_title, mentions);
                                }}
                            >
                                {part}
                            </Text>
                        );
                    }
                }
                return <Text key={index}>{part}</Text>;
            })}
        </Text>
    );
});

const DiaryItem = React.memo(({
    item,
    index,
    prevItem,
    onEdit,
    onAction,
    onMentionClick,
    onImagePress,
    expandedCardId,
    onExpand,
    onCollapse,
    onDelete, // Passed via onAction usually, but explicit here if needed
    COLORS,
    SHADOW
}) => {
    // Check if previous item has same date
    const isSameDate = prevItem && prevItem.date === item.date;
    const isExpanded = expandedCardId === item.id;

    return (
        <View style={styles.timelineItem}>
            {/* Left: Date (Only show if different from previous) */}
            <View style={styles.timelineLeft}>
                {!isSameDate && (
                    <View style={styles.dateBubble}>
                        <Text style={styles.dateDay}>{item.date.split('-')[2]}</Text>
                        <Text style={styles.dateMonth}>{item.date.split('-')[1]}月</Text>
                    </View>
                )}
                <View style={styles.line} />
            </View>

            {/* Right: Card */}
            <View style={styles.cardContainer}>
                <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => {
                        if (isExpanded) onCollapse();
                        onEdit(item);
                    }}
                    style={styles.card}
                >
                    {/* Header Row: Title/Content + Menu Button */}
                    <View style={styles.cardHeader}>
                        <View style={{ flex: 1 }}>
                            {/* Show title if exists */}
                            {item.title && (
                                <Text style={{ fontSize: 16, fontWeight: '600', color: COLORS.primaryText, marginBottom: 4 }}>
                                    {item.title}
                                </Text>
                            )}
                            <DiaryContent
                                content={item.content || ''}
                                mentions={item.mentions}
                                onMentionClick={onMentionClick}
                                colors={COLORS}
                            />
                        </View>
                        <TouchableOpacity
                            style={styles.moreBtn}
                            onPress={(e) => {
                                e.stopPropagation();
                                onAction(item);
                            }}
                        >
                            <Ionicons name="ellipsis-horizontal" size={18} color={COLORS.secondaryText} />
                        </TouchableOpacity>
                    </View>

                    {item.images && Array.isArray(item.images) && item.images.length > 0 && (
                        <View style={styles.diaryImagesGrid}>
                            {item.images.map((imgUri, idx) => (
                                <TouchableOpacity
                                    key={idx}
                                    onPress={(e) => {
                                        e.stopPropagation();
                                        onImagePress(imgUri);
                                    }}
                                    activeOpacity={0.9}
                                >
                                    <Image source={{ uri: imgUri }} style={styles.diaryImage} />
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}

                    {item.mentions && item.mentions.length > 0 && (
                        <View style={styles.mentionImages}>
                            {item.mentions.map(m => (
                                m.item_image ? (
                                    <TouchableOpacity
                                        key={m.item_id}
                                        style={styles.mentionThumbContainer}
                                        onPress={(e) => {
                                            e.stopPropagation();
                                            onMentionClick(m.item_title, item.mentions);
                                        }}
                                    >
                                        <Image source={{ uri: m.item_image }} style={styles.miniThumb} />
                                        <Text style={styles.miniThumbText} numberOfLines={1}>{m.item_title}</Text>
                                    </TouchableOpacity>
                                ) : null
                            ))}
                        </View>
                    )}

                    {/* Footer: Time */}
                    <Text style={styles.timestamp}>
                        {new Date(item.created_at).getHours().toString().padStart(2, '0')}:
                        {new Date(item.created_at).getMinutes().toString().padStart(2, '0')}
                    </Text>
                </TouchableOpacity>

                {/* Dropdown Menu */}
                {isExpanded && (
                    <View style={[styles.dropdownMenu, SHADOW]}>
                        <TouchableOpacity
                            onPress={(e) => {
                                e.stopPropagation();
                                onCollapse();
                                onEdit(item);
                            }}
                            style={styles.dropdownItem}
                        >
                            <Ionicons name="create-outline" size={18} color={COLORS.primaryText} />
                            <Text style={[styles.dropdownText, { color: COLORS.primaryText }]}>编辑</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={(e) => {
                                e.stopPropagation();
                                onCollapse();
                                onDelete(item.id);
                            }}
                            style={styles.dropdownItem}
                        >
                            <Ionicons name="trash-outline" size={18} color={COLORS.delete} />
                            <Text style={[styles.dropdownText, { color: COLORS.delete }]}>删除</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        </View>
    );
});

const styles = StyleSheet.create({
    timelineItem: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    timelineLeft: {
        width: 50,
        alignItems: 'center',
        marginRight: 10,
    },
    dateBubble: {
        backgroundColor: '#F2F2F7',
        alignItems: 'center',
        justifyContent: 'center',
        width: 44,
        height: 44,
        borderRadius: 12,
        marginBottom: 4,
    },
    dateDay: { fontSize: 18, fontWeight: '700', color: '#333' },
    dateMonth: { fontSize: 10, color: '#666' },
    line: {
        width: 2,
        flex: 1,
        backgroundColor: '#E5E5EA',
        borderRadius: 1,
    },
    cardContainer: {
        flex: 1,
        position: 'relative', // For absolute menu
    },
    card: {
        backgroundColor: '#FFF',
        borderRadius: 16,
        padding: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 8,
    },
    moreBtn: {
        padding: 4,
        marginLeft: 8,
    },
    diaryText: {
        fontSize: 15,
        color: '#333',
        lineHeight: 22,
    },
    diaryImagesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 8,
    },
    diaryImage: {
        width: 80,
        height: 80,
        borderRadius: 8,
        backgroundColor: '#EEE',
    },
    mentionImages: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: 10,
        gap: 8,
    },
    mentionThumbContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F2F2F7',
        borderRadius: 12,
        paddingRight: 8,
    },
    miniThumb: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#DDD',
    },
    miniThumbText: {
        fontSize: 12,
        color: '#666',
        marginLeft: 4,
        maxWidth: 80,
    },
    timestamp: {
        fontSize: 12,
        color: '#999',
        marginTop: 10,
        textAlign: 'right',
    },
    dropdownMenu: {
        position: 'absolute',
        top: 40,
        right: 10,
        backgroundColor: '#FFF',
        borderRadius: 8,
        zIndex: 100,
        padding: 4,
    },
    dropdownItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 16,
    },
    dropdownText: {
        marginLeft: 8,
        fontSize: 14,
    },
});

export default DiaryItem;
