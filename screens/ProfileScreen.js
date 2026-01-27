import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, SafeAreaView, Switch, Image, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { exportDataAsJSON, importDataFromJSON } from '../database';




import { useTheme } from '../context/ThemeContext';

export default function ProfileScreen({ navigation }) {
    const { isDarkMode, toggleTheme, theme } = useTheme();
    const COLORS = theme.colors; // Use context colors

    const MenuItem = ({ icon, color, title, value, hasSwitch, onSwitch, hasArrow = true, onPress }) => (
        <TouchableOpacity style={[styles.menuItem, { borderBottomColor: COLORS.line }]} onPress={onPress} disabled={hasSwitch && !onPress}>
            <View style={styles.menuLeft}>
                <View style={[styles.iconContainer, { backgroundColor: color }]}>
                    <Ionicons name={icon} size={20} color="#FFF" />
                </View>
                <Text style={[styles.menuTitle, { color: COLORS.primaryText }]}>{title}</Text>
            </View>
            <View style={styles.menuRight}>
                {value && <Text style={[styles.menuValue, { color: COLORS.secondaryText }]}>{value}</Text>}
                {hasSwitch && (
                    <Switch
                        value={value}
                        onValueChange={onSwitch}
                        trackColor={{ false: COLORS.line, true: COLORS.accent }}
                        thumbColor="#FFF"
                    />
                )}
                {!hasSwitch && hasArrow && <Ionicons name="chevron-forward" size={20} color={COLORS.secondaryText} />}
            </View>
        </TouchableOpacity>
    );

    // const [isDarkMode, setIsDarkMode] = useState(false); // Removed local state
    const [styleMode, setStyleMode] = useState('Default'); // 'Default' or 'Classic'


    // --- Backup & Restore Logic ---
    const handleExport = async () => {
        try {
            const jsonString = await exportDataAsJSON();
            if (!jsonString) {
                Alert.alert('导出失败', '无法生成备份数据');
                return;
            }

            const fileName = `backup_item_tracker_${Date.now()}.json`;
            const filePath = FileSystem.documentDirectory + fileName;

            await FileSystem.writeAsStringAsync(filePath, jsonString, {
                encoding: 'utf8'
            });

            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(filePath);
            } else {
                Alert.alert('导出成功', `文件已保存至: ${filePath}`);
            }
        } catch (error) {
            Alert.alert('导出错误', error.message);
        }
    };

    const handleImport = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'application/json',
                copyToCacheDirectory: true
            });

            if (result.canceled) return;

            const fileUri = result.assets[0].uri;
            const fileContent = await FileSystem.readAsStringAsync(fileUri);

            Alert.alert(
                '确认恢复',
                '恢复备份将覆盖当前的所有数据，且无法撤销。建议先进行备份。确定要继续吗？',
                [
                    { text: '取消', style: 'cancel' },
                    {
                        text: '确定恢复',
                        style: 'destructive',
                        onPress: async () => {
                            const success = await importDataFromJSON(fileContent);
                            if (success) {
                                Alert.alert('恢复成功', '数据已成功恢复，请重启应用以刷新显示。');
                            } else {
                                Alert.alert('恢复失败', '数据格式错误或文件损坏');
                            }
                        }
                    }
                ]
            );
        } catch (error) {
            Alert.alert('导入错误', error.message);
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: COLORS.background }]}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Text style={[styles.headerTitle, { color: COLORS.primaryText }]}>我的</Text>

                <View style={[styles.section, { backgroundColor: COLORS.card }]}>
                    <Text style={[styles.menuTitle, { marginLeft: 16, marginBottom: 8, color: COLORS.secondaryText, fontSize: 13 }]}>数据安全</Text>
                    <MenuItem
                        icon="cloud-upload-outline"
                        color="#007AFF"
                        title="导出备份 (Export)"
                        onPress={handleExport}
                    />
                    <MenuItem
                        icon="cloud-download-outline"
                        color="#34C759"
                        title="恢复数据 (Import)"
                        onPress={handleImport}
                    />
                </View>

                <View style={[styles.section, { backgroundColor: COLORS.card }]}>
                    <MenuItem
                        icon="cube-outline"
                        color="#FF9500"
                        title="物品博物馆"
                        onPress={() => navigation.navigate('Museum')}
                    />
                    <MenuItem
                        icon="stats-chart"
                        color="#5856D6"
                        title="数据统计中心"
                        onPress={() => navigation.navigate('Statistics')}
                    />
                    {/* Added per "Database" migration request - optional */}
                    {/* <MenuItem 
                        icon="server-outline" 
                        color="#5856D6" 
                        title="底层数据库" 
                        onPress={() => navigation.navigate('Database')} 
                    /> */}
                </View>

                <View style={[styles.section, { backgroundColor: COLORS.card }]}>
                    <MenuItem
                        icon="shapes-outline"
                        color="#34C759"
                        title="分类管理"
                        onPress={() => { }}
                    />
                    <MenuItem
                        icon="pricetag-outline"
                        color="#30B0C7"
                        title="标签管理"
                        onPress={() => { }}
                    />
                </View>

                <View style={[styles.section, { backgroundColor: COLORS.card }]}>
                    {/* Style Switcher based on screenshot */}
                    <View style={[styles.styleSwitcherRow, { borderBottomColor: COLORS.line }]}>
                        <View style={[styles.iconContainer, { backgroundColor: '#AF52DE', marginRight: 12 }]}>
                            <Ionicons name="brush-outline" size={20} color="#FFF" />
                        </View>
                        <Text style={[styles.menuTitle, { flex: 1, color: COLORS.primaryText }]}>首页风格</Text>
                        <View style={[styles.toggleContainer, { backgroundColor: COLORS.inputBg }]}>
                            <TouchableOpacity
                                style={[styles.toggleBtn, styleMode === 'Default' && { backgroundColor: COLORS.card, ...styles.shadow }]}
                                onPress={() => setStyleMode('Default')}
                            >
                                <Text style={[styles.toggleText, styleMode === 'Default' && { color: COLORS.primaryText, fontWeight: '600' }]}>默认</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.toggleBtn, styleMode === 'Classic' && { backgroundColor: COLORS.card, ...styles.shadow }]}
                                onPress={() => setStyleMode('Classic')}
                            >
                                <Text style={[styles.toggleText, styleMode === 'Classic' && { color: COLORS.primaryText, fontWeight: '600' }]}>经典</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <MenuItem
                        icon="eye-outline"
                        color="#007AFF"
                        title="视图模式"
                        onPress={() => { }}
                    />
                    <MenuItem
                        icon="cash-outline"
                        color="#FFCC00"
                        title="货币单位"
                        value="¥"
                        onPress={() => { }}
                    />
                </View>

                <View style={[styles.section, { backgroundColor: COLORS.card }]}>
                    <MenuItem
                        icon="moon-outline"
                        color="#8E8E93"
                        title="深色模式 (Dark Mode)"
                        hasSwitch={true}
                        hasArrow={false}
                        value={isDarkMode}
                        onSwitch={toggleTheme}
                    />
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F2F2F7', // Slightly darker for groupings
    },
    scrollContent: {
        padding: 20,
    },
    headerTitle: {
        fontSize: 34,
        fontWeight: 'bold',
        color: '#000',
        marginBottom: 20,
        marginLeft: 10,
    },
    section: {
        backgroundColor: '#FFF',
        borderRadius: 12,
        marginBottom: 20,
        paddingVertical: 5,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 15,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#C6C6C8',
    },
    menuLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconContainer: {
        width: 30,
        height: 30,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    shadow: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 1,
        elevation: 1,
    },
    menuTitle: {
        fontSize: 17,
        color: '#000',
    },
    menuRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    menuValue: {
        fontSize: 17,
        color: '#8E8E93',
        marginRight: 10,
    },
    // Custom Toggle
    styleSwitcherRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 15,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#C6C6C8',
    },
    toggleContainer: {
        flexDirection: 'row',
        backgroundColor: '#EEEEEF',
        borderRadius: 8,
        padding: 2,
    },
    toggleBtn: {
        paddingVertical: 6,
        paddingHorizontal: 16,
        borderRadius: 6,
    },
    toggleBtnActive: {
        backgroundColor: '#FFF',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 1,
        elevation: 1,
    },
    toggleText: {
        fontSize: 13,
        color: '#8E8E93',
    },
    toggleTextActive: {
        color: '#000',
        fontWeight: '600',
    },
});
