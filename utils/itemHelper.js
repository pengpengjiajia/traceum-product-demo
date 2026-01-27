/**
 * Calculates the number of days an item has been held and its daily cost.
 * 
 * @param {string|number} price - The purchase price of the item.
 * @param {string|Date} startDate - The date the item was acquired.
 * @param {Array} statusHistory - The history of status changes (optional, used to find farewell date).
 * @param {string} currentStatus - The current status of the item (optional).
 * @returns {object} { heldDays: number|null, dailyCost: string|null }
 */
export const calculateItemMetrics = (price, startDate, statusHistory = [], currentStatus = null) => {
    if (!startDate) return { heldDays: null, dailyCost: null };

    const start = new Date(startDate);
    if (isNaN(start.getTime())) return { heldDays: null, dailyCost: null };

    let end = new Date();

    // If item is in 'Farewell' (告别) status, try to find the farewell date
    if (currentStatus === '告别' || (statusHistory && statusHistory.some(h => h.status === '告别'))) {
        const farewellEntry = statusHistory?.find(h => h.status === '告别');
        if (farewellEntry && farewellEntry.date) {
            const farewellDate = new Date(farewellEntry.date);
            if (!isNaN(farewellDate.getTime())) {
                end = farewellDate;
            }
        }
    }

    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const heldDays = diffDays < 1 ? 1 : diffDays;

    let dailyCost = null;
    if (price && !isNaN(parseFloat(price))) {
        dailyCost = (parseFloat(price) / heldDays).toFixed(2);
    }

    return { heldDays, dailyCost };
};

/**
 * Standardized status constants
 */
export const ITEM_STATUS = {
    IN_USE: '正在使用',
    DUSTY: '冷落期',
    FAREWELL: '告别'
};
