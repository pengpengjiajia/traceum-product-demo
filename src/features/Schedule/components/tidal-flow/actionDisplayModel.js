import { extractMentionTitles } from '@shared/database/mentionParser';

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

export const formatActionDuration = (action) => {
    if (!action?.start_time || !action?.end_time) return '';
    const [sh, sm] = action.start_time.split(':').map(Number);
    const [eh, em] = action.end_time.split(':').map(Number);
    const mins = eh * 60 + em - (sh * 60 + sm);
    if (!Number.isFinite(mins) || mins <= 0) return '';
    if (mins >= 60) {
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return m > 0 ? `${h}h${m}m` : `${h}h`;
    }
    return `${mins}m`;
};

export const buildActionRowDisplayModel = (action, linkedThoughts = []) => {
    const title = action?.title?.trim() || '行动';

    return {
        checked: Boolean(action?._isChecked),
        color: action?._soul?.color || '#8E9AAF',
        startTime: action?.start_time || '—',
        durationLabel: formatActionDuration(action),
        title,
        description: getActionCardDescription(action, linkedThoughts, title),
        metaItems: getActionMetaItems(action, linkedThoughts),
    };
};
