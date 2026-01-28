import React, { useState, useEffect, useRef } from 'react';
import {
    View, TextInput, FlatList, Text, TouchableOpacity, StyleSheet, Keyboard
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { searchNodes, getOrCreateNode } from '../../database'; // Adjust path if needed

const AutocompleteInput = ({
    value,
    onChangeText,
    onLinkCreated,
    style,
    placeholder,
    placeholderTextColor,
    autoFocus,
    onLinkActive, // Helper for active button
    ...props
}) => {
    const [query, setQuery] = useState('');
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [suggestions, setSuggestions] = useState([]);
    const [selection, setSelection] = useState({ start: 0, end: 0 });

    // Logic to detect @trigger and Smart Backspace
    const handleTextChange = async (text) => {
        // Smart Backspace Logic
        if (value.length > text.length) {
            // User deleted something. Check if we were at the end of an @tag
            // Current cursor (approx) is at insertion point
            const deletedIndex = selection.start - 1;

            // Look for @tag ending at or near deletedIndex
            // We need to match the specific tag structure
            const matches = [...value.matchAll(/@([^\s@]+)/g)];
            for (const m of matches) {
                const start = m.index;
                const end = start + m[0].length;

                // If we deleted the trailing space or the last char of the tag
                // Trigger full deletion
                if (deletedIndex >= start && deletedIndex <= end) {
                    const newValue = value.substring(0, start) + value.substring(end + 1); // +1 assuming space?
                    // actually simpler: delete the whole range [start, end]
                    // If there was a space after, we might want to keep it or delete it?
                    // Let's just delete the tag itself.

                    // Refined: Check if we are "inside" the tag when deleting
                    const prefix = value.substring(0, start);
                    const suffix = value.substring(end);
                    onChangeText(prefix + suffix);
                    return; // Skip normal processing
                }
            }
        }

        onChangeText(text);

        const match = text.match(/@([^\s@]*)$/);
        if (match) {
            const searchText = match[1];
            setQuery(searchText);
            setShowSuggestions(true);
            const results = await searchNodes(searchText);
            setSuggestions(results);
        } else {
            setShowSuggestions(false);
        }
    };

    const handleSelectNode = async (node) => {
        // Replace @query with @Title
        const match = value.match(/@([^\s@]*)$/);
        if (match) {
            const prefix = value.substring(0, match.index);
            // Insert @Title + Space
            const insertion = `@${node.title} `;
            const newText = prefix + insertion;

            onChangeText(newText);

            if (onLinkCreated) {
                onLinkCreated(node);
            }
        }
        setShowSuggestions(false);
    };

    const handleCreateNode = async () => {
        const newNode = await getOrCreateNode(query, 'diary');
        if (newNode) {
            handleSelectNode(newNode);
        }
    };

    // --- Highlighting Logic ---
    const renderHighlights = () => {
        if (!value) return null;
        const parts = value.split(/(@[^\s]+)/g);
        return (
            <Text style={[style, { color: 'transparent', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }]}>
                {parts.map((part, index) => {
                    if (part.startsWith('@')) {
                        return (
                            <Text key={index} style={{
                                color: '#007AFF',
                                fontWeight: 'bold',
                                backgroundColor: '#E1F0FF', // Chip Background
                            }}>
                                {part}
                            </Text>
                        );
                    }
                    return <Text key={index} style={{ color: '#333' }}>{part}</Text>;
                })}
            </Text>
        );
    };

    // Active Link Detection
    const checkActiveLink = (sel) => {
        if (!onLinkActive) return;

        const cursor = sel.start;
        const matches = [...value.matchAll(/@([^\s@]+)/g)];
        const active = matches.find(m => cursor >= m.index && cursor <= m.index + m[0].length);

        if (active) {
            onLinkActive(active[1]); // Pass the title
        } else {
            onLinkActive(null);
        }
    };

    return (
        <View style={{ flex: 1, position: 'relative' }}>
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 0 }]}>
                {renderHighlights()}
            </View>

            <TextInput
                style={[style, { color: 'transparent', zIndex: 1, backgroundColor: 'transparent' }]}
                value={value}
                onChangeText={handleTextChange}
                onSelectionChange={(e) => {
                    setSelection(e.nativeEvent.selection);
                    checkActiveLink(e.nativeEvent.selection);
                    if (props.onSelectionChange) props.onSelectionChange(e);
                }}
                placeholder={placeholder}
                placeholderTextColor={placeholderTextColor}
                autoFocus={autoFocus}
                {...props}
            />

            {/* Suggestions Popover */}
            {showSuggestions && (
                <View style={styles.suggestionsContainer}>
                    <FlatList
                        data={suggestions}
                        keyExtractor={item => item.id}
                        keyboardShouldPersistTaps="always"
                        renderItem={({ item }) => (
                            <TouchableOpacity style={styles.suggestionItem} onPress={() => handleSelectNode(item)}>
                                <Ionicons name="pricetag-outline" size={16} color="#666" style={{ marginRight: 8 }} />
                                <Text style={styles.suggestionText}>{item.title}</Text>
                            </TouchableOpacity>
                        )}
                        ListHeaderComponent={
                            (query.length > 0 && !suggestions.find(s => s.title === query)) ? (
                                <TouchableOpacity style={styles.createItem} onPress={handleCreateNode}>
                                    <Ionicons name="add-circle-outline" size={18} color="#007AFF" style={{ marginRight: 8 }} />
                                    <Text style={styles.createText}>创建新节点: "{query}"</Text>
                                </TouchableOpacity>
                            ) : null
                        }
                    />
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    suggestionsContainer: {
        position: 'absolute',
        bottom: 60, // Above keyboard (approx) - tough to position perfectly without KeyboardAvoidingView knowledge, but let's try 'absolute' relative to input container
        // Better: Position it right below the text input if it was multiline? 
        // Actually, for a chat-like input, usually it floats ABOVE the input bar. 
        // But here we are inside a full screen modal. 
        // Let's place it "floating" on top of everything.
        left: 20,
        right: 20,
        maxHeight: 200,
        backgroundColor: '#FFF',
        borderRadius: 8,
        elevation: 5,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        zIndex: 1000,
        borderWidth: 1,
        borderColor: '#EEE'
    },
    suggestionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F5F5F5'
    },
    suggestionText: {
        fontSize: 15,
        color: '#333'
    },
    createItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        backgroundColor: '#F0F8FF',
        borderBottomWidth: 1,
        borderBottomColor: '#E6E6E6'
    },
    createText: {
        fontSize: 15,
        color: '#007AFF',
        fontWeight: '500'
    }
});

export default AutocompleteInput;
