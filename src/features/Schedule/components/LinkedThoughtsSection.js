/**
 * LinkedThoughtsSection — 涌现·关联想法 + 最近沉思（多堆支持）+ 堆选择器
 *
 * 从 DaseinView.js 提取，负责：
 * - 关联想法卡片列表
 * - 最近沉思横向 pile tab + 白板缩略图
 * - 堆选择器 Modal
 *
 * v2: 新增「物理卡片扩散器」—— 长按白板缩略图触发 CardDiffuserOverlay
 */

import React, { useState, useCallback, useRef } from 'react';
import { View, Text, ScrollView, Modal, Dimensions } from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { updateThought, syncMentionLinks } from '@shared/database';
import GlassCard from '@shared/components/ui/GlassCard';
import Bounceable from '@shared/components/ui/Bounceable';
import SectionHeaderRow from '@shared/components/ui/SectionHeaderRow';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import { useLanguage } from '@shared/i18n';
import { openWhiteboard } from '@shared/navigation/openWhiteboard';

import WhiteboardPreview from '@engines/whiteboard/WhiteboardPreview';


import styles from './DaseinView.styles';

// ── 白板迷你缩略图布局常量 ──
const { width: SCREEN_W } = Dimensions.get('window');
const PARENT_PAD = 24;              // 父容器 paddingHorizontal
const THUMB_W = SCREEN_W - PARENT_PAD * 2;   // 可用宽度（去掉父 padding）
const LinkedThoughtsSection = React.memo(({
    linkedThoughts,
    pinnedPiles,
    selectedPileIdx,
    setSelectedPileIdx,
    showPilePicker,
    setShowPilePicker,
    allPiles,
    navigation,
    onLoadLinkedThoughts,
    onLoadPinnedPiles,
    onLoadAllPilesForPicker,
    onTogglePilePin,
    untimedTitles = [],
}) => {
    useAdaptiveColors('schedule');
    const { t } = useLanguage();
    const [, setDiffuserVisible] = useState(false);
    const [, setDiffuserPiles] = useState([]);
    const [, setOriginRect] = useState(null);

    // 每个白板一个测量 ref
    const containerRefs = useRef({});
    const getContainerRef = (pileId) => {
        if (!containerRefs.current[pileId]) containerRefs.current[pileId] = React.createRef();
        return containerRefs.current[pileId];
    };

    // 打开白板/想法堆（单击）
    const handleOpenPile = (pile) => {
        if (!pile) return;
        openWhiteboard(navigation, { board: pile });
    };

    // 点击白板内单张卡片 → 进入卡片详情
    const handleOpenCard = (card) => {
        if (!card) return;
        navigation?.navigate('BioDetail', {
            bioItem: card,
            onSave: async (savedItem) => {
                await updateThought(
                    savedItem.id, savedItem.title, savedItem.content,
                    savedItem.date, savedItem.images, undefined, savedItem.color || null,
                    savedItem.tag_label ?? savedItem.tagLabel ?? null,
                );
                await syncMentionLinks(savedItem.id, 'thought', savedItem.content || '');
                onLoadPinnedPiles?.();
                return savedItem.id;
            },
        });
    };

    // ── 长按 → measure 当前白板位置 → 开启扩散器 ──
    const handleLongPressWhiteboard = useCallback((pressedPile, allValidPiles) => {
        const ref = containerRefs.current[pressedPile.id];
        const ordered = [pressedPile, ...allValidPiles.filter(p => p.id !== pressedPile.id)];

        const open = (rect) => {
            setOriginRect(rect);
            setDiffuserPiles(ordered);
            setDiffuserVisible(true);
        };

        if (ref?.current) {
            ref.current.measure((ox, oy, width, height, pageX, pageY) => {
                open({ x: pageX, y: pageY, width, height });
            });
        } else {
            open(null);
        }
    }, []);

    void handleOpenCard;
    void handleLongPressWhiteboard;









    return (
        <>
            {/* ========== 涌现 · 关联想法 ========== */}
            {linkedThoughts.length > 0 && (
                <>
                    <SectionHeaderRow
                        icon="link"
                        iconSize={13}
                        iconColor="#3C3C43"
                        iconStyle={styles.ltIconMr5}
                        title={t('schedule.linkedThoughts.title', '关联想法')}
                        titleStyle={styles.sectionLabel}
                        style={styles.sectionHeader}
                        right={
                            <Bounceable
                                onPress={() => navigation?.navigate('Thoughts')}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                                <Text style={styles.seeAll}>
                                    {t('schedule.linkedThoughts.all', '全部 →')}
                                </Text>
                            </Bounceable>
                        }
                    />
                    <GlassCard>
                        {linkedThoughts.map((group) => (
                            <View key={group.planId} style={styles.ltGroupPadY}>
                                <View style={styles.ltGroupHeaderRow}>
                                    <Ionicons
                                        name={group.planType === 'goal' ? 'flag' : group.planType === 'project' ? 'folder' : 'flash'}
                                        size={12}
                                        color="#8E8E93"
                                    />
                                    <Text style={styles.ltGroupLabel} numberOfLines={1}>
                                        {t(
                                            'schedule.linkedThoughts.groupCount',
                                            '{{title}} · {{count}}条想法',
                                            { title: group.planTitle, count: group.thoughts.length },
                                        )}
                                    </Text>
                                </View>
                                {group.thoughts.slice(0, 2).map((t, idx) => (
                                    <Bounceable
                                        key={t.id}
                                        onPress={() => navigation?.navigate('BioDetail', {
                                            bioItem: t,
                                            onSave: async (savedItem) => {
                                                await updateThought(
                                                    savedItem.id, savedItem.title, savedItem.content,
                                                    savedItem.date, savedItem.images, undefined, savedItem.color || null,
                                                    savedItem.tag_label ?? savedItem.tagLabel ?? null,
                                                );
                                                await syncMentionLinks(savedItem.id, 'thought', savedItem.content || '');
                                                onLoadLinkedThoughts();
                                                return savedItem.id;
                                            },
                                        })}
                                        scaleTo={0.97}
                                        contentStyle={[styles.thoughtRow, idx < Math.min(group.thoughts.length, 2) - 1 && styles.rowBorder]}
                                    >
                                        <View style={styles.thoughtDot}>
                                            <Ionicons name="bulb" size={12} color="#3C3C43" />
                                        </View>
                                        <View style={styles.ltBodyFlex}>
                                            <Text style={styles.thoughtTitle} numberOfLines={1}>{t.title}</Text>
                                            {t.content ? (
                                                <Text style={styles.thoughtSub} numberOfLines={1}>
                                                    {t.content.replace(/[#*\n]/g, ' ').trim().slice(0, 40)}
                                                </Text>
                                            ) : null}
                                        </View>
                                    </Bounceable>
                                ))}
                            </View>
                        ))}
                    </GlassCard>
                </>
            )}

            {/* ========== 白板缩略图横向轮播 ========== */}
            {pinnedPiles.length > 0 && (() => {
                const validPiles = pinnedPiles.filter(p => (p.recentChildren || []).length > 0);
                if (validPiles.length === 0) return null;
                const GAP = 16;
                return validPiles.length === 1 ? (
                    <View
                        ref={getContainerRef(validPiles[0].id)}
                        collapsable={false}
                        style={{ marginTop: 8, alignItems: 'center' }}
                    >
                        <WhiteboardPreview
                            cards={validPiles[0].recentChildren || []}
                            groups={[]}
                            boardTitle={validPiles[0].title || t('schedule.linkedThoughts.boardFallback', '白板')}
                            onPress={() => handleOpenPile(validPiles[0])}
                        />
                    </View>
                ) : (
                    <ScrollView
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        style={{ marginTop: 8, marginHorizontal: -PARENT_PAD }}
                        contentContainerStyle={{ paddingLeft: PARENT_PAD, paddingRight: PARENT_PAD - GAP }}
                    >
                        {validPiles.map((pile) => (
                            <View
                                key={pile.id}
                                ref={getContainerRef(pile.id)}
                                collapsable={false}
                                style={{ width: THUMB_W, marginRight: GAP }}
                            >
                                <WhiteboardPreview
                                    cards={pile.recentChildren || []}
                                    groups={[]}
                                    boardTitle={pile.title || t('schedule.linkedThoughts.boardFallback', '白板')}
                                    onPress={() => handleOpenPile(pile)}
                                />
                            </View>
                        ))}
                    </ScrollView>
                );
            })()}


            {/* ====== 想法堆选择器 Modal ====== */}
            <Modal
                visible={showPilePicker}
                transparent
                animationType="slide"
                onRequestClose={() => setShowPilePicker(false)}
            >
                <Bounceable
                    style={styles.pickerOverlay}
                   
                    onPress={() => setShowPilePicker(false)}
                >
                    <View style={styles.pickerSheet}>
                        <View style={styles.pickerHandle} />
                        <Text style={styles.pickerTitle}>
                            {t('schedule.linkedThoughts.pickerTitle', '选择想法堆')}
                        </Text>
                        <Text style={styles.pickerSub}>
                            {t('schedule.linkedThoughts.pickerSubtitle', '勾选后将固定显示在规划页')}
                        </Text>
                        <ScrollView style={styles.ltPickerScroll} showsVerticalScrollIndicator={false}>
                            {allPiles.length === 0 && (
                                <Text style={styles.ltPickerEmpty}>
                                    {t('schedule.linkedThoughts.emptyPiles', '暂无想法堆，去想法页创建一个吧')}
                                </Text>
                            )}
                            {allPiles.map((pile) => {
                                const isPinned = pile.is_pinned === 1;
                                return (
                                    <Bounceable
                                        key={pile.id}
                                        onPress={() => onTogglePilePin(pile.id, isPinned)}
                                        scaleTo={0.97}
                                        contentStyle={styles.pickerRow}
                                    >
                                        <View style={[
                                            styles.pickerCheck,
                                            isPinned && styles.pickerCheckActive,
                                        ]}>
                                            {isPinned && <Ionicons name="checkmark" size={14} color="#FFF" />}
                                        </View>
                                        <View style={styles.ltPickerBodyWrap}>
                                            <Text style={styles.pickerRowTitle} numberOfLines={1}>{pile.title}</Text>
                                            <Text style={styles.pickerRowCount}>
                                                {t('schedule.linkedThoughts.pileCount', '{{count}}条想法', {
                                                    count: pile.child_count,
                                                })}
                                            </Text>
                                        </View>
                                    </Bounceable>
                                );
                            })}
                        </ScrollView>
                        <Bounceable
                            onPress={() => setShowPilePicker(false)}
                            scaleTo={0.97}
                            contentStyle={styles.pickerDone}
                        >
                            <Text style={styles.pickerDoneText}>{t('common.done', '已完成')}</Text>
                        </Bounceable>
                    </View>
                </Bounceable>
            </Modal>

            {/* ====== 白板扩散器 — 长按弹出，从右飞入 (未实现组件，暂时屏蔽避免崩溃) ====== */}
            {/*
            <PileDiffuserOverlay
                visible={diffuserVisible}
                piles={diffuserPiles}
                originRect={originRect}
                onClose={() => setDiffuserVisible(false)}
                onPilePress={handleOpenPile}
                onManagePiles={() => {
                    setDiffuserVisible(false);
                    setTimeout(() => {
                        onLoadAllPilesForPicker?.();
                        setShowPilePicker(true);
                    }, 250);
                }}
                isDark={ac.isDark}
            />
            */}
        </>
    );
});

LinkedThoughtsSection.displayName = 'LinkedThoughtsSection';

export default LinkedThoughtsSection;
