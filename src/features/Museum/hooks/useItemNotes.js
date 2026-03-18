import React, { useState, useCallback, useMemo } from "react";
import { Alert } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import {
    getBacklinks,
    getItemIterationLinks,
    insertThought,
    createLink,
    updateThought,
    deleteNode,
    updateItemLog,
    deleteItemLog,
    getItemLogs,
    getBacklinks as getLinkedBacklinks,
} from "@shared/database";

/**
 * useItemNotes
 * 管理实体小记（biography）、自动日志（autoLogs）、关联 Thought（mentionedDiaries）的
 * 加载、合并、去重、排序逻辑，以及跳转到 BioDetail 的导航函数。
 */
export function useItemNotes({ item, biography, setBiography, autoLogs, setAutoLogs, navigation }) {
    const [mentionedDiaries, setMentionedDiaries] = useState([]);
    const [iterationLinks, setIterationLinks] = useState({ predecessor: null, successor: null });

    // 聚焦时刷新关联数据
    useFocusEffect(
        useCallback(() => {
            if (item?.id) {
                getBacklinks(item.id).then((linkedBacklinks) => {
                    setMentionedDiaries(linkedBacklinks);
                });
                getItemIterationLinks(item.id).then(setIterationLinks);
            }
        }, [item?.id]),
    );

    // 合并所有笔记来源：用户传记 + 自动日志 + 关联 Thought
    const combinedNotes = useMemo(() => {
        const bios = (Array.isArray(biography) ? biography : []).map((b) => ({ ...b, source: "user" }));
        const autos = autoLogs.map((l) => ({
            id: l.id,
            date: l.date,
            content: l.content,
            source: "auto",
            emotion: null,
            images: [],
        }));
        const mentions = mentionedDiaries.map((d) => ({
            ...d,
            source: d.type || "thought",
        }));

        const allItems = [...bios, ...autos, ...mentions];
        const uniqueItems = [];
        const seenIds = new Set();

        for (const item of allItems) {
            if (item.id && seenIds.has(item.id)) continue;
            if (item.id) seenIds.add(item.id);
            uniqueItems.push(item);
        }

        return uniqueItems.sort((a, b) => new Date(b.date) - new Date(a.date));
    }, [biography, autoLogs, mentionedDiaries]);

    // 跳转到新建小记
    const goToAddBio = useCallback(() => {
        navigation.navigate("BioDetail", {
            onSave: async (newBioItem) => {
                if (item?.id) {
                    try {
                        const thoughtId = await insertThought(
                            newBioItem.title || "实体小记",
                            newBioItem.content,
                            newBioItem.date,
                            newBioItem.images,
                        );
                        await createLink(thoughtId, "thought", item.id, "item_manual");
                        const mentions = await getBacklinks(item.id);
                        setMentionedDiaries(mentions);
                    } catch (e) {
                        console.error("Failed to add thought note", e);
                        Alert.alert("保存失败", "无法创建记录");
                    }
                } else {
                    setBiography((prev) => [newBioItem, ...prev]);
                }
            },
        });
    }, [item, navigation, setBiography]);

    // 跳转到编辑小记
    const goToEditBio = useCallback((bioItem) => {
        navigation.navigate("BioDetail", {
            bioItem,
            onSave: async (updatedBioItem) => {
                if (bioItem.source === "auto") {
                    await updateItemLog(
                        updatedBioItem.id,
                        updatedBioItem.content,
                        updatedBioItem.date,
                        updatedBioItem.images,
                        updatedBioItem.title,
                    );
                    const logs = await getItemLogs(item.id);
                    setAutoLogs(logs || []);
                    return;
                }

                if (bioItem.source === "diary" || bioItem.source === "thought") {
                    try {
                        await updateThought(
                            bioItem.id,
                            updatedBioItem.title || "实体小记",
                            updatedBioItem.content,
                            updatedBioItem.date,
                            updatedBioItem.images,
                        );
                        const mentions = await getBacklinks(item.id);
                        setMentionedDiaries(mentions);
                    } catch (e) {
                        console.error("Failed to update thought", e);
                    }
                    return;
                }

                setBiography((prev) =>
                    prev.map((b) => (b.id === updatedBioItem.id ? updatedBioItem : b)),
                );
            },
            onDelete: async (bioId) => {
                if (bioItem.source === "auto") {
                    await deleteItemLog(bioId);
                    const logs = await getItemLogs(item.id);
                    setAutoLogs(logs || []);
                    return;
                }
                if (bioItem.source === "diary" || bioItem.source === "thought") {
                    try {
                        await deleteNode(bioId);
                        const mentions = await getBacklinks(item.id);
                        setMentionedDiaries(mentions);
                    } catch (e) {
                        console.error("Failed to delete thought", e);
                    }
                    return;
                }
                setBiography((prev) => prev.filter((b) => b.id !== bioId));
            },
        });
    }, [item, navigation, setBiography, setAutoLogs]);

    return {
        mentionedDiaries,
        iterationLinks,
        combinedNotes,
        goToAddBio,
        goToEditBio,
    };
}
