import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Bounceable from '@shared/components/ui/Bounceable';
import styles from '../DaseinView.styles';

export default function ActionCardBody({
    action,
    display,
    ac,
    checked,
    isScrubbing,
    showMoodPicker,
    onPress,
}) {
    return (
        <View
            style={[
                styles.actionBody,
                (isScrubbing || showMoodPicker) && styles.actionBodyScrubbing,
            ]}
        >
            <Bounceable
                onPress={() => onPress?.(action, 'habit')}
                scaleTo={0.97}
                style={styles.actionBodyPressable}
            >
                <View style={styles.actionContentStack}>
                    <Text
                        style={[
                            styles.actionTitle,
                            { color: ac.text1 },
                            checked && styles.actionTitleDone,
                        ]}
                        numberOfLines={1}
                    >
                        {display.title}
                    </Text>
                    {display.description ? (
                        <Text
                            style={[styles.actionDescription, { color: ac.text2 }]}
                            numberOfLines={3}
                        >
                            {display.description}
                        </Text>
                    ) : null}
                    {display.metaItems.length > 0 ? (
                        <View style={styles.actionMetaRow}>
                            {display.metaItems.map((item) => (
                                <View key={item.key} style={styles.actionMetaItem}>
                                    <Ionicons
                                        name={item.icon}
                                        size={12}
                                        color={ac.text3}
                                        style={styles.actionMetaIcon}
                                    />
                                    <Text
                                        style={[styles.actionMetaText, { color: ac.text3 }]}
                                        numberOfLines={1}
                                    >
                                        {item.label}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    ) : null}
                </View>
            </Bounceable>
        </View>
    );
}
