import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * 极简高端、减熵风格的置顶标
 * 放弃了拟物化，采用高雅的透明胶囊+扁平单色图标设计
 */
const PushPin = React.memo(({ color = '#007AFF', style }) => {
  return (
    <View style={[styles.modernPinWrap, { backgroundColor: `${color}18`, borderColor: `${color}30` }, style]}>
      <Ionicons name="pin" size={11} color={color} style={{ transform: [{ rotate: '45deg' }] }} />
    </View>
  );
});

PushPin.displayName = 'PushPin';

const styles = StyleSheet.create({
  modernPinWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});

export default PushPin;
