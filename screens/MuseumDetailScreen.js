import React, { useRef } from 'react';
import { View, Text, StyleSheet, Image, ScrollView, Dimensions, SafeAreaView, TouchableOpacity, Animated, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { updateItem, getMentionsByItemId, getItemLogs } from '../database';
import { calculateItemMetrics } from '../utils/itemHelper';

const { width } = Dimensions.get('window');

// A specialized "Archive" view for items in the museum
// Visuals: Old paper, Typewriter font style, Sepia tones
export default function MuseumDetailScreen({ route, navigation }) {
    const { item } = route.params;

    // Animation for fade in
    const fadeAnim = useRef(new Animated.Value(0)).current;

    // Dynamic mentions (linked diaries)
    const [linkedDiaries, setLinkedDiaries] = React.useState([]);

    React.useEffect(() => {
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
        }).start();
    }, []);

    useFocusEffect(
        React.useCallback(() => {
            loadMentions();
        }, [item.id])
    );

    const [usageLogs, setUsageLogs] = React.useState([]);

    const loadMentions = async () => {
        const data = await getMentionsByItemId(item.id);
        const logs = await getItemLogs(item.id);
        setLinkedDiaries(data);
        setUsageLogs(logs);
    };

    // Combine legacy bio and new linked diaries
    const timelineEvents = React.useMemo(() => {
        const legacyBio = (item.biography || []).map(b => ({ ...b, source: 'bio' }));
        const linked = linkedDiaries.map(d => ({
            content: d.content,
            date: d.date,
            image: (d.images && d.images.length > 0) ? d.images[0] : null,
            source: 'diary'
        }));
        const usages = usageLogs.map(log => ({
            content: log.content,
            date: log.date,
            image: null,
            source: 'usage'
        }));

        // Merge and sort decending (newest first)
        return [...legacyBio, ...linked, ...usages].sort((a, b) => new Date(b.date) - new Date(a.date));
    }, [item.biography, linkedDiaries, usageLogs]);

    // Format dates nicely
    const formatDate = (dateString) => {
        if (!dateString) return '???';
        const d = new Date(dateString);
        return isNaN(d) ? dateString : d.toLocaleDateString();
    };

    const handleRestore = () => {
        Alert.alert(
            "取出档案",
            "是否将此物品从博物馆取出，并恢复其状态？",
            [
                { text: "取消", style: "cancel" },
                {
                    text: "恢复为使用中",
                    onPress: async () => {
                        await updateItem({ ...item, status: '正在使用' });
                        Alert.alert("已取出", "物品已回到仓库，状态：使用中", [{ text: "好的", onPress: () => navigation.goBack() }]);
                    }
                },
                {
                    text: "恢复为冷落期",
                    onPress: async () => {
                        await updateItem({ ...item, status: '冷落期' });
                        Alert.alert("已取出", "物品已回到仓库，状态：冷落期", [{ text: "好的", onPress: () => navigation.goBack() }]);
                    }
                }
            ]
        );
    };

    return (
        <View style={styles.container}>
            {/* Background Texture Color (Old Lace / Antique) */}
            <View style={styles.paperBg} />

            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="close" size={28} color="#5D4037" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>档案记录</Text>
                    <TouchableOpacity onPress={handleRestore} style={styles.menuButton}>
                        <Ionicons name="ellipsis-horizontal" size={24} color="#5D4037" />
                    </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                    {/* 1. The Image (Polaroid Style) */}
                    <Animated.View style={[styles.polaroidFrame, { opacity: fadeAnim }]}>
                        <View style={styles.imageInner}>
                            {item.image ? (
                                <Image source={{ uri: item.image }} style={styles.vintageImage} resizeMode="cover" />
                            ) : (
                                <View style={[styles.vintageImage, styles.placeholderImage]}>
                                    <Text style={styles.placeholderText}>无影像记录</Text>
                                </View>
                            )}
                            {/* Sepia Overlay */}
                            <View style={styles.sepiaOverlay} />
                        </View>
                        <Text style={styles.polaroidCaption}>{item.title}</Text>
                    </Animated.View>

                    {/* 2. The Document (Typewriter Details) */}
                    <View style={styles.docSection}>
                        <View style={styles.stampMark}>
                            <Text style={styles.stampText}>已告别</Text>
                        </View>

                        <View style={styles.infoRow}>
                            <Text style={styles.label}>收录编号:</Text>
                            <Text style={styles.value}>ARCHIVE-{item.id.slice(-6)}</Text>
                        </View>
                        <View style={styles.infoRow}>
                            <Text style={styles.label}>初次相遇:</Text>
                            <Text style={styles.value}>{formatDate(item.date)}</Text>
                        </View>
                        <View style={styles.infoRow}>
                            <Text style={styles.label}>当时身价:</Text>
                            <Text style={styles.value}>¥{item.price || '0'}</Text>
                        </View>

                        {/* New Fields: Held Days & Daily Cost */}
                        {(() => {
                            const { heldDays, dailyCost } = calculateItemMetrics(item.price, item.date, item.statusHistory, '告别');

                            if (heldDays !== null) {
                                return (
                                    <>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.label}>持有天数:</Text>
                                            <Text style={styles.value}>{heldDays} 天</Text>
                                        </View>
                                        {dailyCost !== null && (
                                            <View style={styles.infoRow}>
                                                <Text style={styles.label}>日均消耗:</Text>
                                                <Text style={styles.value}>¥{dailyCost} /天</Text>
                                            </View>
                                        )}
                                    </>
                                );
                            }
                            return null;
                        })()}
                    </View>

                    {/* 使用统计 (Usage Stats) */}
                    {usageLogs.length > 0 && (
                        <View style={styles.usageSection}>
                            <Text style={styles.usageHeader}>—— 使用履历 ——</Text>
                            <View style={styles.usageStatsRow}>
                                <View style={styles.usageStatItem}>
                                    <Text style={styles.usageStatNumber}>{usageLogs.length}</Text>
                                    <Text style={styles.usageStatLabel}>使用次数</Text>
                                </View>
                                <View style={styles.usageStatDivider} />
                                <View style={styles.usageStatItem}>
                                    <Text style={styles.usageStatNumber}>
                                        {(() => {
                                            // 计算本月使用次数
                                            const now = new Date();
                                            const year = now.getFullYear();
                                            const month = now.getMonth();
                                            return usageLogs.filter(log => {
                                                const logDate = new Date(log.date);
                                                return logDate.getFullYear() === year && logDate.getMonth() === month;
                                            }).length;
                                        })()}
                                    </Text>
                                    <Text style={styles.usageStatLabel}>本月使用</Text>
                                </View>
                            </View>
                        </View>
                    )}

                    {/* 3. The Story (Diary / Bio) */}
                    <View style={styles.diarySection}>
                        <Text style={styles.diaryHeader}>—— 记忆碎片 ——</Text>
                        {timelineEvents.length === 0 ? (
                            <Text style={styles.diaryText}>这段记忆随风而去了，没有留下文字...</Text>
                        ) : (
                            timelineEvents.map((bio, index) => (
                                <View key={index} style={styles.diaryEntry}>
                                    <View style={styles.diaryDateRow}>
                                        <View style={[
                                            styles.diaryDot,
                                            bio.source === 'diary' && { backgroundColor: '#5D4037', borderColor: '#FFF' },
                                            bio.source === 'usage' && { backgroundColor: '#4CD964', borderColor: '#FFF' }
                                        ]} />
                                        <Text style={styles.diaryDate}>{formatDate(bio.date)}</Text>
                                        {bio.source === 'diary' && (
                                            <Ionicons name="link-outline" size={12} color="#8D6E63" style={{ marginLeft: 6 }} />
                                        )}
                                        {bio.source === 'usage' && (
                                            <Ionicons name="checkmark-done-outline" size={12} color="#4CD964" style={{ marginLeft: 6 }} />
                                        )}
                                    </View>
                                    <Text style={styles.diaryContent}>{bio.content}</Text>
                                    {bio.image && (
                                        <Image source={{ uri: bio.image }} style={styles.diaryImage} />
                                    )}
                                </View>
                            ))
                        )}
                        <Text style={styles.endMark}>THE END</Text>
                    </View>

                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#1C1C1E', // Outer darkness
    },
    paperBg: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#F3E5AB', // Cornsilk/Old Paper
        opacity: 0.9,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 10,
    },
    backButton: {
        padding: 5,
    },
    menuButton: {
        padding: 5,
    },
    headerTitle: {
        fontSize: 18,
        color: '#5D4037', // Dark Brown
        fontWeight: 'bold',
        fontFamily: 'Courier', // Typewriter feel
        letterSpacing: 2,
    },
    scrollContent: {
        padding: 24,
        paddingBottom: 50,
    },
    polaroidFrame: {
        backgroundColor: '#FFF',
        padding: 12,
        paddingBottom: 40, // Polaroid bottom space
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
        elevation: 5,
        marginBottom: 30,
        transform: [{ rotate: '-2deg' }],
        alignSelf: 'center',
        width: width * 0.85,
    },
    imageInner: {
        width: '100%',
        aspectRatio: 1,
        backgroundColor: '#EEE',
        position: 'relative',
    },
    vintageImage: {
        width: '100%',
        height: '100%',
    },
    placeholderImage: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    placeholderText: {
        color: '#AAA',
        fontFamily: 'Courier',
    },
    sepiaOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(112, 66, 20, 0.15)', // Sepia tint
        zIndex: 10,
    },
    polaroidCaption: {
        position: 'absolute',
        bottom: 10,
        width: '100%',
        textAlign: 'center',
        fontFamily: 'Courier',
        fontSize: 20,
        color: '#333',
        fontWeight: '600',
    },
    docSection: {
        borderTopWidth: 2,
        borderBottomWidth: 2,
        borderColor: '#5D4037',
        borderStyle: 'dashed',
        paddingVertical: 20,
        marginBottom: 30,
        position: 'relative',
    },
    stampMark: {
        position: 'absolute',
        right: 10,
        top: 20,
        borderWidth: 3,
        borderColor: '#D32F2F', // Red ink
        borderRadius: 8,
        padding: 5,
        transform: [{ rotate: '15deg' }],
        opacity: 0.7,
    },
    stampText: {
        color: '#D32F2F',
        fontWeight: 'bold',
        fontSize: 14,
        letterSpacing: 1,
    },
    infoRow: {
        flexDirection: 'row',
        marginBottom: 10,
        alignItems: 'center',
    },
    label: {
        width: 100,
        fontSize: 14,
        color: '#8D6E63',
        fontFamily: 'Courier',
        fontWeight: '600',
    },
    value: {
        fontSize: 16,
        color: '#3E2723',
        fontFamily: 'Courier',
    },
    diarySection: {
        paddingHorizontal: 10,
    },
    diaryHeader: {
        textAlign: 'center',
        fontSize: 16,
        color: '#5D4037',
        marginBottom: 20,
        fontStyle: 'italic',
        fontWeight: '600',
    },
    diaryText: {
        textAlign: 'center',
        fontStyle: 'italic',
        color: '#8D6E63',
    },
    diaryEntry: {
        marginBottom: 20,
        borderLeftWidth: 2,
        borderLeftColor: '#D7CCC8',
        paddingLeft: 15,
    },
    diaryDateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 5,
        marginLeft: -22, // Align dot with line
    },
    diaryDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#8D6E63',
        borderWidth: 2,
        borderColor: '#F3E5AB',
        marginRight: 10,
    },
    diaryDate: {
        fontSize: 14,
        color: '#5D4037',
        fontWeight: 'bold',
        fontFamily: 'Courier',
    },
    diaryContent: {
        fontSize: 15,
        color: '#4E342E',
        lineHeight: 24,
        fontFamily: 'Courier',
    },
    diaryImage: {
        width: '100%',
        height: 150,
        marginTop: 10,
        borderRadius: 4,
        opacity: 0.9,
    },
    endMark: {
        textAlign: 'center',
        marginTop: 30,
        fontSize: 12,
        color: '#8D6E63',
        letterSpacing: 4,
    },

    // Usage Stats (使用统计)
    usageSection: {
        backgroundColor: '#FFF8E1',
        borderRadius: 12,
        padding: 16,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#FFE082',
    },
    usageHeader: {
        fontSize: 14,
        color: '#8D6E63',
        textAlign: 'center',
        letterSpacing: 2,
        marginBottom: 16,
        fontWeight: '600',
    },
    usageStatsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
    },
    usageStatItem: {
        flex: 1,
        alignItems: 'center',
    },
    usageStatNumber: {
        fontSize: 32,
        fontWeight: '800',
        color: '#5D4037',
    },
    usageStatLabel: {
        fontSize: 12,
        color: '#8D6E63',
        marginTop: 4,
    },
    usageStatDivider: {
        width: 1,
        height: 40,
        backgroundColor: '#D7CCC8',
    },
});
