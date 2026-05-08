import { useState, useCallback, useMemo } from "react";
import { Alert } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useLanguage } from "@shared/i18n/LanguageContext";
import {
    getBacklinks,
    getItemManualNotes,
    getItemIterationLinks,
    insertThought,
    createManualLink,
    updateThought,
    updateItem as updateItemRecord,
    deleteNode,
    updateItemLog,
    deleteItemLog,
    getItemLogs,
    syncMentionLinks,
} from "@shared/database";
import { generateId } from "@shared/utils/idGen";

const hasStableId = (value) => value !== undefined && value !== null && value !== "";

const createLocalBioId = () => generateId("local_bio_");

const getLegacyBioKey = (entry) =>
    [
        "legacy-bio",
        entry?.id || "no-id",
        entry?.date || "no-date",
        entry?.title || "untitled",
        entry?.content || "",
    ].join(":");

const isSameLegacyBio = (entry, index, target) => {
    if (!target) return false;
    if (target._legacyBioIndex === index) return true;
    if (target._legacyBioKey) {
        return getLegacyBioKey(entry) === target._legacyBioKey;
    }
    return false;
};

const replaceLegacyBio = (list, target, nextEntry) => {
    let didReplace = false;
    return list.map((entry, index) => {
        if (didReplace || !isSameLegacyBio(entry, index, target)) return entry;
        didReplace = true;
        return {
            ...entry,
            ...nextEntry,
            id: nextEntry.id || entry.id || createLocalBioId(),
        };
    });
};

const removeLegacyBio = (list, target) => {
    let didRemove = false;
    return list.filter((entry, index) => {
        if (didRemove || !isSameLegacyBio(entry, index, target)) return true;
        didRemove = true;
        return false;
    });
};

/**
 * useItemNotes
 * 管理实体小记（biography）、自动日志（autoLogs）、手动小记和 @ 提及（mentionedDiaries）的
 * 加载、合并、去重、排序逻辑，以及跳转到 BioDetail 的导航函数。
 */
export function useItemNotes({ item, biography, setBiography, autoLogs, setAutoLogs, navigation }) {
    const { t } = useLanguage();
    const [mentionedDiaries, setMentionedDiaries] = useState([]);
    const [manualNotes, setManualNotes] = useState([]);
    const [iterationLinks, setIterationLinks] = useState({ predecessor: null, successor: null });

    const persistBiography = useCallback(async (nextBiography) => {
        setBiography(nextBiography);
        if (!item?.id) return;
        try {
            await updateItemRecord({ id: item.id, biography: nextBiography });
        } catch (error) {
            console.error("[useItemNotes] persist biography failed:", error);
        }
    }, [item?.id, setBiography]);

    // 加载函数：同时获取手动小记 + @提及反向链接
    const loadNotes = useCallback(async (itemId) => {
        const [manual, mentions] = await Promise.all([
            getItemManualNotes(itemId),
            getBacklinks(itemId, "item"),
        ]);
        const manualIds = new Set((manual || []).map((note) => String(note.id)));
        const mentionOnlyItems = (mentions || []).filter(
            (mention) => !manualIds.has(String(mention.id)),
        );
        setManualNotes(manual || []);
        setMentionedDiaries(mentionOnlyItems);
    }, []);

    // 聚焦时刷新关联数据
    useFocusEffect(
        useCallback(() => {
            if (item?.id) {
                loadNotes(item.id);
                getItemIterationLinks(item.id).then(setIterationLinks);
            }
        }, [item?.id, loadNotes]),
    );

    // 合并所有笔记来源：用户传记 + 自动日志 + 关联 Thought
    const combinedNotes = useMemo(() => {
        const bios = (Array.isArray(biography) ? biography : []).map((b, index) => ({
            ...b,
            id: null,
            source: "user",
            _legacyBioId: b?.id || null,
            _legacyBioIndex: index,
            _legacyBioKey: getLegacyBioKey(b),
        }));
        const autos = autoLogs.map((l) => ({
            id: l.id,
            date: l.date,
            content: l.content,
            source: "auto",
            emotion: null,
            images: [],
        }));
        // 手动关联小记（link_origin='manual'）
        const manuals = manualNotes.map((d) => ({
            ...d,
            source: d.type || "thought",
        }));
        const allItems = [...bios, ...autos, ...manuals];
        const uniqueItems = [];
        const seenIds = new Set();

        for (const item of allItems) {
            if (item.id && seenIds.has(item.id)) continue;
            if (item.id) seenIds.add(item.id);
            uniqueItems.push(item);
        }

        return uniqueItems.sort((a, b) => new Date(b.date) - new Date(a.date));
    }, [biography, autoLogs, manualNotes]);

    // 跳转到新建小记
    const goToAddBio = useCallback(() => {
        navigation.navigate("BioDetail", {
            onSave: async (newBioItem) => {
                if (item?.id) {
                    try {
                        // ★ 已有 id → UPDATE（auto-save 已创建过这条记录）
                        if (newBioItem.id) {
                            await updateThought(
                                newBioItem.id,
                                newBioItem.title || t("warehouse.detail.entityNotes", "实体小记"),
                                newBioItem.content,
                                newBioItem.date,
                                newBioItem.images,
                            );
                            await syncMentionLinks(newBioItem.id, 'thought', newBioItem.content || '');
                            await loadNotes(item.id);
                            return newBioItem.id; // ★ 必须返回，保持 liveIdRef 不变
                        }
                        // ★ 无 id → 首次 INSERT
                        const thoughtId = await insertThought(
                            newBioItem.title || t("warehouse.detail.entityNotes", "实体小记"),
                            newBioItem.content,
                            newBioItem.date,
                            newBioItem.images,
                        );
                        await createManualLink(thoughtId, "thought", item.id, "item");
                        // 同步新笔记中的 @提及链接
                        await syncMentionLinks(thoughtId, 'thought', newBioItem.content || '');
                        await loadNotes(item.id);
                        return thoughtId; // ★ 返回 id → useBioEditor 的 liveIdRef 记录，后续 auto-save 走 UPDATE
                    } catch (e) {
                        console.error("Failed to add thought note", e);
                        Alert.alert(
                            t("warehouse.detail.saveFailedTitle", "保存失败"),
                            t("warehouse.detail.createNoteFailed", "无法创建记录"),
                        );
                    }
                } else {
                    const localId = newBioItem.id || createLocalBioId();
                    setBiography((prev) => {
                        const nextBioItem = { ...newBioItem, id: localId };
                        if (prev.some((bio) => bio.id === localId)) {
                            return prev.map((bio) => (bio.id === localId ? nextBioItem : bio));
                        }
                        return [nextBioItem, ...prev];
                    });
                    return localId;
                }
            },
        });
    }, [item, navigation, setBiography, loadNotes, t]);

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
                    return updatedBioItem.id;
                }

                if (bioItem.source === "diary" || bioItem.source === "thought") {
                    try {
                        await updateThought(
                            bioItem.id,
                            updatedBioItem.title || t("warehouse.detail.entityNotes", "实体小记"),
                            updatedBioItem.content,
                            updatedBioItem.date,
                            updatedBioItem.images,
                        );
                        // 同步更新后的 @提及链接
                        await syncMentionLinks(bioItem.id, 'thought', updatedBioItem.content || '');
                        await loadNotes(item.id);
                        return bioItem.id;
                    } catch (e) {
                        console.error("Failed to update thought", e);
                    }
                    return bioItem.id;
                }

                if (item?.id) {
                    try {
                        if (hasStableId(updatedBioItem.id)) {
                            await updateThought(
                                updatedBioItem.id,
                                updatedBioItem.title || t("warehouse.detail.entityNotes", "实体小记"),
                                updatedBioItem.content,
                                updatedBioItem.date,
                                updatedBioItem.images,
                            );
                            await createManualLink(updatedBioItem.id, "thought", item.id, "item");
                            await syncMentionLinks(updatedBioItem.id, 'thought', updatedBioItem.content || '');
                            await loadNotes(item.id);
                            return updatedBioItem.id;
                        }

                        const thoughtId = await insertThought(
                            updatedBioItem.title || t("warehouse.detail.entityNotes", "实体小记"),
                            updatedBioItem.content,
                            updatedBioItem.date,
                            updatedBioItem.images,
                        );
                        await createManualLink(thoughtId, "thought", item.id, "item");
                        await syncMentionLinks(thoughtId, 'thought', updatedBioItem.content || '');

                        const nextBiography = removeLegacyBio(biography, bioItem);
                        await persistBiography(nextBiography);
                        await loadNotes(item.id);
                        return thoughtId;
                    } catch (e) {
                        console.error("Failed to migrate legacy entity note", e);
                    }
                    return updatedBioItem.id || null;
                }

                const localId = updatedBioItem.id || bioItem._legacyBioId || createLocalBioId();
                const nextBiography = replaceLegacyBio(biography, bioItem, {
                    ...updatedBioItem,
                    id: localId,
                });
                setBiography(nextBiography);
                return localId;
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
                        await loadNotes(item.id);
                    } catch (e) {
                        console.error("Failed to delete thought", e);
                    }
                    return;
                }
                if (item?.id && hasStableId(bioId)) {
                    try {
                        await deleteNode(bioId);
                    } catch (e) {
                        console.error("Failed to delete migrated entity note", e);
                    }
                }
                const nextBiography = removeLegacyBio(biography, bioItem);
                await persistBiography(nextBiography);
                if (item?.id) {
                    await loadNotes(item.id);
                }
            },
        });
    }, [item, navigation, biography, setBiography, setAutoLogs, loadNotes, persistBiography, t]);

    return {
        mentionedDiaries,
        iterationLinks,
        combinedNotes,
        goToAddBio,
        goToEditBio,
    };
}
