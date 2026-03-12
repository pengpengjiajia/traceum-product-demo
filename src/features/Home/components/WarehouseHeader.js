import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import GlassIconButton from '@shared/components/ui/GlassAddButton';

/**
 * WarehouseHeader — 仓库标题栏
 * 
 * 包含: 大标题「仓库」+ 视图切换 (大/中) + 搜索 + 设置
 * 可独立使用（masonry 视图里跟随滚动）或 absolute 定位（分类视图里上滑推走）。
 */
const WarehouseHeader = React.memo(({
    onSearch,
    onSettings,
    style,
}) => {
    return (
        <View style={[{ paddingHorizontal: 16, paddingTop: 0, paddingBottom: 4, minHeight: 44, justifyContent: 'center', backgroundColor: 'transparent' }, style]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline' }}>
                    <Text style={{
                        fontSize: 38,
                        fontFamily: 'NotoSerifSC_700Bold',
                        color: '#111111',
                        letterSpacing: -1,
                        marginBottom: 0,
                    }}>
                        仓库
                    </Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <GlassIconButton
                        onPress={onSettings}
                        icon="diamond-outline"
                        size={36}
                        iconSize={18}
                        style={{ marginRight: 8 }}
                    />

                    <GlassIconButton
                        onPress={onSearch}
                        icon="search"
                        size={36}
                        iconSize={20}
                    />

                </View>
            </View>
        </View>
    );
});

WarehouseHeader.displayName = 'WarehouseHeader';

export default WarehouseHeader;
