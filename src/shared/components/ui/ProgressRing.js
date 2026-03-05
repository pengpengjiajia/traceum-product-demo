/**
 * ProgressRing - 环形进度指示器 (SVG)
 *
 * 来源：DaseinView
 */

import React from 'react';
import Svg, { Circle } from 'react-native-svg';

const ProgressRing = ({ size = 32, strokeWidth = 3, progress = 0, color = '#007AFF' }) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference * (1 - Math.min(progress, 1));

    return (
        <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={size / 2} cy={size / 2} r={radius}
                stroke={color + '20'} strokeWidth={strokeWidth} fill="none" />
            <Circle cx={size / 2} cy={size / 2} r={radius}
                stroke={color} strokeWidth={strokeWidth} fill="none"
                strokeDasharray={circumference} strokeDashoffset={strokeDashoffset}
                strokeLinecap="round" />
        </Svg>
    );
};

export default ProgressRing;
