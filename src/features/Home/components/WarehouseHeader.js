import React from 'react';
import {
    View,
    Text,
} from 'react-native';
import { useWallpaper } from '@shared/context/WallpaperContext';
import GlassIconButton from '@shared/components/ui/GlassAddButton';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

/**
 * WarehouseHeader — 仓库标题栏
 * 
 * 包含: 大标题「仓库」+ 编辑/完成按钮 + 搜索
 */
const WarehouseHeader = React.memo(({
    onSearch,
    isEditing,
    onToggleEdit,
    style,
}) => {
    const ac = useAdaptiveColors('warehouse');
    return (
        <View style={[{ paddingHorizontal: 16, paddingTop: 0, paddingBottom: 4, minHeight: 44, justifyContent: 'center', backgroundColor: 'transparent' }, style]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline' }}>
                    <Text style={{
                        fontSize: 38,
                        fontFamily: 'NotoSerifSC_700Bold',
                        color: ac.text1,
                        letterSpacing: -1,
                        marginBottom: 0,
                    }}>
                        仓库
                    </Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', overflow: 'visible' }}>
                    <View style={{ marginRight: 12, overflow: 'visible' }}>
                        <GlassIconButton
                            onPress={onToggleEdit}
                            icon={isEditing ? 'checkmark' : 'create-outline'}
                            size={36}
                            iconSize={20}
                            active={isEditing}
                        />
                    </View>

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
