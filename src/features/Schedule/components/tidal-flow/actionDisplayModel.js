import { extractMentionTitles } from '@shared/database/mentionParser';
import {
    formatActionDuration,
    getActionStartTime,
    hasActionTimeAnchor,
} from '../../utils/actionTime';

const INLINE_IMAGE_REGEX = /!\[[^\]]*]\(([^)]+)\)/g;

export const normalizeActionCardText = (value) => String(value || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^[\s>*-]+/gm, '')
    .replace(/[_*~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const firstMeaningfulThoughtText = (linkedThoughts = []) => {
    const thought = linkedThoughts.find((item) =>
        normalizeActionCardText(item?.content || item?.title),
    );
    return normalizeActionCardText(thought?.content || thought?.title || '');
};

const getActionCardDescription = (action, linkedThoughts, actionTitle) => {
    const directText = normalizeActionCardText(
        action?._bodyText || action?.content || action?.description || '',
    );
    const fallbackText = firstMeaningfulThoughtText(linkedThoughts);
    const text = directText || fallbackText;
    if (!text || text === actionTitle) return '';
    return text;
};

/**
 * 拆分备注 vs 当日记录：
 *   notePreview  = 行动本身的 content（plans.content）
 *   momentPreview = 当天 action_moment 的 thought.content
 */
const getActionCardDualPreview = (action, linkedThoughts, actionTitle) => {
    const noteText = normalizeActionCardText(
        action?._bodyText || action?.content || action?.description || '',
    );
    const notePreview = (noteText && noteText !== actionTitle) ? noteText : '';

    // linkedThoughts 可能包含 system 和 action_moment 两种
    const momentThought = linkedThoughts.find(
        (item) => item?.link_origin === 'action_moment',
    );
    const momentText = normalizeActionCardText(momentThought?.content || '');
    const momentPreview = (momentText && momentText !== actionTitle) ? momentText : '';

    return { notePreview, momentPreview };
};

const parseImageList = (value) => {
    if (Array.isArray(value)) {
        return value.filter((uri) => typeof uri === 'string' && uri.trim());
    }
    if (!value || typeof value !== 'string') {
        return [];
    }

    const trimmed = value.trim();
    if (!trimmed) return [];
    try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed)
            ? parsed.filter((uri) => typeof uri === 'string' && uri.trim())
            : [];
    } catch {
        return /^(file|content|asset|https?|data):/.test(trimmed) ? [trimmed] : [];
    }
};

const extractInlineImageUris = (value) => {
    const text = String(value || '');
    if (!text) return [];
    const uris = [];
    text.replace(INLINE_IMAGE_REGEX, (_match, uri) => {
        const cleaned = String(uri || '').trim();
        if (cleaned) uris.push(cleaned);
        return _match;
    });
    return uris;
};

const getActionCardImageUris = (action, linkedThoughts = []) => {
    const candidates = [
        ...extractInlineImageUris(action?.content || action?.description || ''),
        ...parseImageList(action?.images),
        ...linkedThoughts.flatMap((thought) => [
            ...extractInlineImageUris(thought?.content || ''),
            ...parseImageList(thought?.images),
        ]),
    ];
    return Array.from(new Set(candidates)).slice(0, 6);
};

const compactMetaText = (value, maxLength = 18) => {
    const text = normalizeActionCardText(value);
    if (text.length <= maxLength) return text;
    return `${text.slice(0, maxLength)}…`;
};

const getMentionLabels = (action, linkedThoughts = []) => {
    const existing = Array.isArray(action?._mentionLabels) ? action._mentionLabels : [];
    if (existing.length > 0) return existing;

    const source = [
        action?.content,
        action?.description,
        ...linkedThoughts.flatMap((thought) => [thought?.title, thought?.content]),
    ].filter(Boolean).join('\n');
    return extractMentionTitles(source);
};

export const getActionMetaItems = (action, linkedThoughts) => {
    const items = [];
    const locationText = compactMetaText(action?._locationText || action?.location, 16);
    const projectText = compactMetaText(action?._projectTitle || action?._contextText, 18);
    const mentionLabels = getMentionLabels(action, linkedThoughts);

    if (locationText) {
        items.push({ key: 'location', icon: 'location-sharp', label: locationText });
    }
    if (projectText) {
        items.push({ key: 'project', icon: 'folder-outline', label: projectText });
    }
    if (mentionLabels.length > 0) {
        const visibleMentions = mentionLabels.slice(0, 2).map((label) => `@${label}`);
        const extra = mentionLabels.length > 2 ? ` +${mentionLabels.length - 2}` : '';
        items.push({
            key: 'mentions',
            icon: 'people-outline',
            label: `${visibleMentions.join(' · ')}${extra}`,
        });
    }

    return items.slice(0, 3);
};

export const buildActionRowDisplayModel = (
    action,
    linkedThoughts = [],
    t = (_key, fallback) => fallback,
) => {
    const title = action?.title?.trim() || t('domain.nodeTypes.habit', '行动');

    const { notePreview, momentPreview } = getActionCardDualPreview(action, linkedThoughts, title);

    return {
        checked: Boolean(action?._isChecked),
        color: action?._soul?.color || '#8E9AAF',
        hasTimeAnchor: hasActionTimeAnchor(action),
        startTime: getActionStartTime(action),
        durationLabel: formatActionDuration(action),
        title,
        description: getActionCardDescription(action, linkedThoughts, title),
        notePreview,
        momentPreview,
        imageUris: getActionCardImageUris(action, linkedThoughts),
        metaItems: getActionMetaItems(action, linkedThoughts),
    };
};
