import React from 'react';
import {
    View,
    Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import Bounceable from '@shared/components/ui/Bounceable';

/**
 * WarehouseHeader — 通用大标题栏（仓库 / 想法 等）
 * 
 * 包含: 大标题 + 编辑/完成按钮 + 搜索
 * 规范：工具栏图标使用裸图标，不包色块
 */
const WarehouseHeader = React.memo(({
    title = '仓库',
    page = 'warehouse',
    onSearch,
    isEditing,
    onToggleEdit,
    style,
}) => {
    const ac = useAdaptiveColors(page);
    return (
        <View style={[{ paddingHorizontal: 16, paddingTop: 0, paddingBottom: 4, minHeight: 44, justifyContent: 'center', backgroundColor: 'transparent' }, style]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline' }}>
                    <Text style={{
                        fontSize: 36,
                        fontFamily: 'NotoSerifSC_700Bold',
                        color: ac.text1,
                        letterSpacing: -0.5,
                        marginBottom: 0,
                    }}>
                        {title}
                    </Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                    <Bounceable
                        onPress={onToggleEdit}
                        scaleTo={0.85}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <Ionicons
                            name={isEditing ? 'checkmark' : 'pencil'} // 使用实心笔，增加视觉分量
                            size={24} // 加大尺寸，与左侧大字号抗衡
                            color={isEditing ? '#6366F1' : ac.text1} // 使用更深的 text1 压住阵脚
                        />
                    </Bounceable>

                    <Bounceable
                        onPress={onSearch}
                        scaleTo={0.85}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <Ionicons
                            name="search" // 实心 search
                            size={24}
                            color={ac.text1}
                        />
                    </Bounceable>
                </View>
            </View>
        </View>
    );
});

WarehouseHeader.displayName = 'WarehouseHeader';

export default WarehouseHeader;
