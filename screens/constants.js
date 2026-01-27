
// Soul Palette System
export const SOUL_COLORS = {
    vitality: { color: '#40C463', label: '生机', desc: 'Vitality' },
    balance: { color: '#4A90E2', label: '平衡', desc: 'Balance' },
    passion: { color: '#FF3B30', label: '热情', desc: 'Passion' },
    focus: { color: '#5856D6', label: '专注', desc: 'Focus' },
    routine: { color: '#8E8E93', label: '惯性', desc: 'Routine' }
};

// Colors available for custom attributes
export const CUSTOM_PALETTE_OPTIONS = [
    '#FF3B30', // Red
    '#FF9500', // Orange
    '#FFCC00', // Yellow
    '#40C463', // Green
    '#50E3C2', // Teal
    '#5856D6', // Purple
    '#007AFF', // Blue
    '#FF2D55', // Pink
    '#A2845E', // Brown
    '#8E8E93', // Grey
];

/**
 * Parses a attribute type string (e.g., 'vitality' or 'custom|#F00|Gaming')
 * Returns { color, label, isCustom }
 */
export const getSoulAttribute = (typeStr) => {
    if (!typeStr) return SOUL_COLORS.vitality;

    // Check for custom format: "custom|#HEX|Label"
    if (typeStr.startsWith('custom|')) {
        const parts = typeStr.split('|');
        if (parts.length >= 3) {
            return {
                color: parts[1],
                label: parts[2],
                isCustom: true,
                desc: 'Custom'
            };
        }
    }

    // Fallback to presets
    return SOUL_COLORS[typeStr] || SOUL_COLORS.vitality;
};
