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
    ...props
}) => {
    const [query, setQuery] = useState('');
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [suggestions, setSuggestions] = useState([]);

    // Track cursor position if needed, but for simple MVP we just check end of text
    // A better approach is to track Selection, but TextInput selection prop can be tricky with async updates.
    // We will use the simplified logic: Check if last word starts with @

    // Hacky cursor tracking using selection prop
    const [selection, setSelection] = useState({ start: 0, end: 0 });

    const handleSelectionChange = (event) => {
        setSelection(event.nativeEvent.selection);
    };

    const handleTextChange = async (text) => {
        onChangeText(text);

        // Logic to detect @trigger
        // We look backwards from cursor position
        // For MVP, let's just regex the text before cursor

        // Find the last '@' before cursor
        const cursorLimit = selection.start + (text.length - value.length); // Approximate cursor if selection update is laggy. 
        // Actually, let's trust that text change happens at cursor.

        // Simple regex: /@(\S*)$/ -> matches @ followed by non-whitespace at end of string
        // This works if we assume user is typing at the end or we only care about the last active tag.

        const match = text.match(/@([^\s@]*)$/);

        if (match) {
            const searchText = match[1];
            setQuery(searchText);
            setShowSuggestions(true);

            // Fetch suggestions
            const results = await searchNodes(searchText);
            setSuggestions(results);
        } else {
            setShowSuggestions(false);
        }
    };

    const handleSelectNode = async (node) => {
        // Replace @query with [Title]
        // We need to find the last @ occurrence
        const match = value.match(/@([^\s@]*)$/);
        if (match) {
            const prefix = value.substring(0, match.index);
            // const suffix = value.substring(match.index + match[0].length); // If we supported editing in middle

            // Insert capsule
            const insertion = `[${node.title}] `;
            const newText = prefix + insertion;

            onChangeText(newText);

            // Notify parent to create link (backend logic)
            if (onLinkCreated) {
                onLinkCreated(node); // Pass full node object (with id and type)
            }
        }
        setShowSuggestions(false);
    };

    const handleCreateNode = async () => {
        // Create new node with current query
        const newNode = await getOrCreateNode(query, 'diary');
        if (newNode) {
            handleSelectNode(newNode);
        }
    };

    return (
        <View style={{ flex: 1 }}>
            <TextInput
                style={style}
                value={value}
                onChangeText={handleTextChange}
                onSelectionChange={handleSelectionChange}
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
