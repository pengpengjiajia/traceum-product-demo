import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const CollapsibleTextEditor = ({
    value,
    onChangeText,
    placeholder = "在此记录...",
    onEndEditing,
    minHeight = 40,
    maxLinesCollapsed = 2,
    editable = true
}) => {
    const [isExpanded, setIsExpanded] = useState(true);

    if (isExpanded) {
        return (
            <View>
                <TextInput
                    style={[styles.input, { minHeight }]}
                    multiline
                    placeholder={placeholder}
                    value={value}
                    onChangeText={onChangeText}
                    onEndEditing={onEndEditing}
                    editable={editable}
                />
                <TouchableOpacity
                    onPress={() => setIsExpanded(false)}
                    style={styles.collapseBtn}
                >
                    <Ionicons name="chevron-up" size={16} color="#CCC" />
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <TouchableOpacity onPress={() => setIsExpanded(true)} activeOpacity={0.8}>
            <Text style={styles.previewText} numberOfLines={maxLinesCollapsed}>
                {value || placeholder}
            </Text>
            <View style={styles.expandBtnOverlay}>
                <Ionicons name="chevron-down" size={16} color="#CCC" />
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    input: {
        fontSize: 15,
        color: '#333',
        lineHeight: 24,
        textAlignVertical: 'top',
        paddingBottom: 20
    },
    collapseBtn: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        padding: 4
    },
    previewText: {
        fontSize: 15,
        color: '#333',
        lineHeight: 24
    },
    expandBtnOverlay: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#FFF',
        paddingLeft: 8
    }
});

export default CollapsibleTextEditor;
