/**
 * EditModeButton — 全局编辑模式切换按钮
 *
 * 普通态：create-outline 图标，透明背景
 * 激活态：checkmark 图标 + 聚光灯光晕（Boundary-Breaking Spotlight Glow）
 *
 * Props:
 *   isActive     — 当前是否处于编辑模式
 *   onToggle     — 切换回调
 *   accentColor  — 主题色（默认 #007AFF）
 *   size         — 按钮尺寸（默认 36）
 *   iconSize     — 图标尺寸（默认 19）
 */

import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import Bounceable from './Bounceable';

const EditModeButton = React.memo(({
    isActive = false,
    onToggle,
    accentColor = '#1C1C1E',
    inactiveColor = '#1C1C1E',
    size = 36,
    iconSize = 20,
}) => {
    const radius = size / 2;

    return (
        <Bounceable
            onPress={onToggle}
            haptic
            contentStyle={[
                {
                    width: size,
                    height: size,
                    borderRadius: radius,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isActive ? accentColor : 'transparent',
                },
                isActive && {
                    shadowColor: accentColor,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.25,
                    shadowRadius: 8,
                    elevation: 4,
                },
            ]}
        >
            <Ionicons
                name={isActive ? 'checkmark' : 'create-outline'}
                size={iconSize}
                color={isActive ? '#FFF' : inactiveColor}
            />
        </Bounceable>
    );
});

EditModeButton.displayName = 'EditModeButton';

export default EditModeButton;
