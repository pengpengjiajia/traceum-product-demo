import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, SafeAreaView, ActivityIndicator, ScrollView, TextInput, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import {
    getAllThoughts,
    getAllItemsRaw,
    getAllPlans,
    getAllStages,
    getAllCategories,
    deleteEntity,
    getStatisticsData
} from '../database';

const COLORS = {
    background: '#F7F5F2',
    paper: '#FFF',
    primaryText: '#4A4A4A',
    secondaryText: '#8D9EA5',
    accent: '#9AADBC',
    danger: '#FF3B30',
    highlight: '#D9C8B0',
    border: '#E5E5EA'
};

const TABS = [
    { id: 'overview', label: 'Dashboard' },
    { id: 'thought', label: 'Thoughts' },
    { id: 'item', label: 'Items' },
    { id: 'plan', label: 'Plans' },
    { id: 'category', label: 'Categories' },
];

export default function DataManagementScreen({ navigation }) {
    const [activeTab, setActiveTab] = useState('overview');
    const [isLoading, setIsLoading] = useState(false);
    const [data, setData] = useState([]);
    const [allCategories, setAllCategories] = useState({}); // Map<ID, Title> for hints
    const [searchText, setSearchText] = useState('');
    const [stats, setStats] = useState(null);

    // Preload Categories for lookup
    useEffect(() => {
        (async () => {
            const cats = await getAllCategories();
            const map = {};
            cats.forEach(c => map[c.id] = c.title);
            setAllCategories(map);
        })();
    }, []);

    // Load Data based on Tab
    const loadData = useCallback(async () => {
        setIsLoading(true);
        try {
            if (activeTab === 'overview') {
                const s = await getStatisticsData();
                setStats(s);
            } else if (activeTab === 'thought') {
                const res = await getAllThoughts();
                setData(res);
            } else if (activeTab === 'item') {
                const res = await getAllItemsRaw();
                setData(res);
            } else if (activeTab === 'plan') {
                const plans = await getAllPlans();
                const stages = await getAllStages();
                // Merge and Sort by Date
                const merged = [...plans, ...stages.map(s => ({ ...s, type: 'stage' }))];
                setData(merged.sort((a, b) => (b.created_at || 0) - (a.created_at || 0)));
            } else if (activeTab === 'category') {
                const res = await getAllCategories();
                setData(res);
            }
        } catch (e) {
            console.error("Load Data Error:", e);
        } finally {
            setIsLoading(false);
        }
    }, [activeTab]);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    // Filter Logic
    const filteredData = React.useMemo(() => {
        if (!searchText) return data;
        const lower = searchText.toLowerCase();
        return data.filter(item => {
            return (
                (item.title && item.title.toLowerCase().includes(lower)) ||
                (item.content && item.content.toLowerCase().includes(lower)) ||
                (item.id && item.id.includes(lower))
            );
        });
    }, [data, searchText]);

    const handleDelete = (item) => {
        Alert.alert(
            'High-Risk Action',
            `Delete "${item.title || 'Untitled'}"? This action bypasses all safety checks.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Force Delete',
                    style: 'destructive',
                    onPress: async () => {
                        let table = '';
                        if (activeTab === 'thought') table = 'thoughts';
                        if (activeTab === 'item') table = 'items';
                        if (activeTab === 'plan') table = item.type === 'stage' ? 'stages' : 'plans';
                        if (activeTab === 'category') table = 'categories';

                        const success = await deleteEntity(table, item.id);
                        if (success) {
                            loadData(); // Refresh
                        } else {
                            Alert.alert('Error', 'Failed to delete item.');
                        }
                    }
                }
            ]
        );
    };

    const handleEdit = (item) => {
        if (activeTab === 'thought') {
            navigation.navigate('BioDetail', { bioItem: item });
        } else if (activeTab === 'item') {
            navigation.navigate('AddItem', { itemId: item.id });
        } else if (activeTab === 'plan') {
            Alert.alert('Navigation Hint', 'Please edit detailed plans in the Schedule module.');
        } else if (activeTab === 'category') {
            Alert.prompt(
                "Rename Category",
                "New Name:",
                [
                    { text: "Cancel", style: "cancel" },
                    { text: "Save", onPress: text => Alert.alert("Coming Soon", "Rename logic not bound here") }
                ],
                "plain-text",
                item.title
            );
        }
    };

    // --- Specialized Renderers ---

    const renderCategoryItem = (item) => (
        <View style={styles.cardContent}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {item.parent_id ? (
                    <Ionicons name="subdirectory-arrow-right" size={16} color="#B0B0B0" style={{ marginRight: 4 }} />
                ) : (
                    <Ionicons name="folder-open" size={16} color="#FF9500" style={{ marginRight: 6 }} />
                )}
                <Text style={styles.itemTitle}>{item.title}</Text>
            </View>

            {item.parent_id && (
                <Text style={styles.itemMeta}>
                    ↳ Parent: {allCategories[item.parent_id] || item.parent_id}
                </Text>
            )}
            <View style={styles.chip}>
                <Text style={styles.chipText}>{item.type === 'single' ? 'STANDALONE' : 'PARENT/SUB'}</Text>
            </View>
        </View>
    );

    const renderThoughtItem = (item) => (
        <View style={styles.cardContent}>
            <Text style={styles.itemSubtitle}>{item.date || new Date(item.created_at).toLocaleDateString()}</Text>
            <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
            {item.content ? (
                <Text style={styles.itemMeta} numberOfLines={2}>{item.content}</Text>
            ) : null}
            {item.images && item.images !== '[]' && (
                <View style={{ flexDirection: 'row', marginTop: 6, alignItems: 'center' }}>
                    <Ionicons name="image-outline" size={12} color="#8D9EA5" />
                    <Text style={[styles.itemMeta, { marginLeft: 4 }]}>Has Images</Text>
                </View>
            )}
        </View>
    );

    const renderItemItem = (item) => (
        <View style={{ flexDirection: 'row', flex: 1, alignItems: 'center' }}>
            <View style={styles.cardIcon}>
                {item.image ? (
                    // Placeholder for real image since loading generic uris can be complex here
                    <Image source={{ uri: item.image }} style={{ width: 48, height: 48, borderRadius: 12 }} />
                ) : (
                    <Ionicons name="cube-outline" size={24} color="#8D9EA5" />
                )}
            </View>
            <View style={styles.cardContent}>
                <Text style={styles.itemTitle}>{item.title}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {item.status && (
                        <View style={[styles.chip, { backgroundColor: item.status === '待购买' ? '#FFF3CD' : '#E8F5E9' }]}>
                            <Text style={[styles.chipText, { color: item.status === '待购买' ? '#856404' : '#155724' }]}>
                                {item.status}
                            </Text>
                        </View>
                    )}
                    {item.category_id && (
                        <Text style={styles.itemMeta}>
                            {allCategories[item.category_id] || ''}
                        </Text>
                    )}
                </View>
                {item.price && <Text style={[styles.itemMeta, { marginTop: 2 }]}>¥{item.price}</Text>}
            </View>
        </View>
    );

    const renderPlanItem = (item) => (
        <View style={styles.cardContent}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                <View style={[
                    styles.chip,
                    { backgroundColor: '#E3F2FD', marginRight: 8, marginTop: 0 }
                ]}>
                    <Text style={[styles.chipText, { color: '#1976D2' }]}>{item.type || 'TASK'}</Text>
                </View>
                <Text style={styles.itemTitle}>{item.title}</Text>
            </View>

            {item.content ? <Text style={styles.itemMeta} numberOfLines={1}>{item.content}</Text> : null}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                <Text style={styles.itemMeta}>
                    {item.status ? item.status.toUpperCase() : 'TODO'}
                </Text>
                {item.start_date && <Text style={styles.itemMeta}>{item.start_date}</Text>}
            </View>
        </View>
    );

    // Dispatcher
    const renderCardContent = (item) => {
        switch (activeTab) {
            case 'category': return renderCategoryItem(item);
            case 'thought': return renderThoughtItem(item);
            case 'item': return renderItemItem(item);
            case 'plan': return renderPlanItem(item);
            default: return (
                <View style={styles.cardContent}>
                    <Text style={styles.itemTitle}>{item.title || item.id}</Text>
                    <Text style={styles.itemMeta}>{JSON.stringify(item).substring(0, 50)}...</Text>
                </View>
            );
        }
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => handleEdit(item)}
            activeOpacity={0.7}
        >
            {activeTab !== 'item' && (
                <View style={{ marginRight: 0 }} /> /* Spacer removed */
            )}

            {activeTab === 'item' ? renderItemItem(item) : renderCardContent(item)}

            <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item)}>
                <Ionicons name="trash-outline" size={18} color="#FF3B30" />
            </TouchableOpacity>
        </TouchableOpacity>
    );

    const renderOverview = () => {
        if (!stats) return null;
        return (
            <ScrollView style={styles.overviewContainer}>
                <View style={styles.statCard}>
                    <Text style={styles.statTitle}>System Overview</Text>
                    <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
                        <View style={{ flex: 1, alignItems: 'center', padding: 16, backgroundColor: '#F8F9FA', borderRadius: 16 }}>
                            <Text style={{ fontSize: 24, fontWeight: '800', color: '#333' }}>{stats.totalItems}</Text>
                            <Text style={{ fontSize: 12, color: '#999', marginTop: 4 }}>Assets</Text>
                        </View>
                        <View style={{ flex: 1, alignItems: 'center', padding: 16, backgroundColor: '#F8F9FA', borderRadius: 16 }}>
                            <Text style={{ fontSize: 24, fontWeight: '800', color: '#333' }}>{stats.totalDiaries}</Text>
                            <Text style={{ fontSize: 12, color: '#999', marginTop: 4 }}>Thoughts</Text>
                        </View>
                    </View>
                    <View style={{ marginTop: 16 }}>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: '#666', marginBottom: 8 }}>Status Breakdown</Text>
                        {stats.statusDistribution.map((sd, i) => (
                            <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' }}>
                                <Text style={{ fontSize: 13, color: '#333' }}>{sd.status || 'Unset'}</Text>
                                <Text style={{ fontSize: 13, fontWeight: '700', color: '#333' }}>{sd.count}</Text>
                            </View>
                        ))}
                    </View>
                </View>
            </ScrollView>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Data Center</Text>
                <Ionicons name="server-outline" size={20} color="#333" />
            </View>

            {/* Search */}
            <View style={styles.searchContainer}>
                <View style={styles.searchBar}>
                    <Ionicons name="search" size={18} color="#999" />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search ID, Title, Content..."
                        value={searchText}
                        onChangeText={setSearchText}
                        placeholderTextColor="#999"
                        autoCapitalize="none"
                    />
                    {searchText ? (
                        <TouchableOpacity onPress={() => setSearchText('')}>
                            <Ionicons name="close-circle" size={16} color="#CCC" />
                        </TouchableOpacity>
                    ) : null}
                </View>
            </View>

            {/* Scrollable Tabs */}
            <View style={styles.tabsContainer}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tabsContent}
                >
                    {TABS.map(tab => (
                        <TouchableOpacity
                            key={tab.id}
                            style={[styles.tabPill, activeTab === tab.id && styles.activeTabPill]}
                            onPress={() => setActiveTab(tab.id)}
                        >
                            <Text style={[styles.tabText, activeTab === tab.id && styles.activeTabText]}>
                                {tab.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Content */}
            <View style={styles.content}>
                {isLoading ? (
                    <ActivityIndicator size="large" color="#333" style={{ marginTop: 50 }} />
                ) : (
                    activeTab === 'overview' ? renderOverview() : (
                        <FlatList
                            data={filteredData}
                            renderItem={renderItem}
                            keyExtractor={item => String(item.id)}
                            contentContainerStyle={styles.listContent}
                            initialNumToRender={8}
                            windowSize={5}
                            ListEmptyComponent={
                                <View style={{ alignItems: 'center', marginTop: 50 }}>
                                    <Text style={{ color: '#CCC' }}>No Data Found</Text>
                                </View>
                            }
                        />
                    )
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F7FA', // Lighter, cooler gray
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 12,
        backgroundColor: '#FFF',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1A1A1A',
        marginLeft: 12,
        flex: 1,
    },
    backBtn: {
        padding: 8,
        borderRadius: 20,
        backgroundColor: '#F0F2F5',
    },

    // Search
    searchContainer: {
        paddingHorizontal: 16,
        paddingBottom: 12,
        backgroundColor: '#FFF',
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0F2F5',
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 40,
    },
    searchInput: {
        flex: 1,
        marginLeft: 8,
        fontSize: 15,
        color: '#1A1A1A',
    },

    // Tabs
    tabsContainer: {
        backgroundColor: '#FFF',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#EEF0F2',
    },
    tabsContent: {
        paddingHorizontal: 16,
        gap: 8,
    },
    tabPill: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#F0F2F5',
        marginRight: 8,
    },
    activeTabPill: {
        backgroundColor: '#1A1A1A', // Dark theme for active
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    tabText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#666',
    },
    activeTabText: {
        color: '#FFF',
    },

    // Content
    content: {
        flex: 1,
    },
    listContent: {
        padding: 16,
        paddingBottom: 100,
    },

    // Cards - Common
    card: {
        backgroundColor: '#FFF',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#F0F2F5',
    },

    // specialized Card Styles
    cardIcon: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: '#F5F7FA',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    cardContent: {
        flex: 1,
        marginRight: 12,
    },

    // Text Styles
    itemTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1A1A1A',
        marginBottom: 4,
    },
    itemSubtitle: {
        fontSize: 13,
        color: '#8D9EA5',
        marginBottom: 2,
    },
    itemMeta: {
        fontSize: 12,
        color: '#B0B0B0',
        fontWeight: '500',
    },

    // Tags
    chip: {
        alignSelf: 'flex-start',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        backgroundColor: '#E8E8E8',
        marginTop: 4,
    },
    chipText: {
        fontSize: 10,
        color: '#666',
        fontWeight: '600',
        textTransform: 'uppercase',
    },

    // Delete Button
    deleteBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#FFF0F0',
        alignItems: 'center',
        justifyContent: 'center',
    },

    // Overview Specific
    statCard: {
        backgroundColor: '#FFF',
        borderRadius: 20,
        padding: 24,
        marginBottom: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
    },
    statTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1A1A1A',
        marginBottom: 20,
    },
});
