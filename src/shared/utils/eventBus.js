/**
 * EventBus - 轻量级全局事件总线
 * 
 * 解决问题：React Navigation 的 route.params 不应传函数（非序列化值）。
 * 替代方案：调用方通过 EventBus 注册回调，接收方通过 EventBus 触发。
 * 
 * 用法：
 * 
 * // 发送方（如 HomeScreen）—— 注册回调
 * import { eventBus } from '@shared/utils/eventBus';
 * eventBus.on('addItem:save', handleSave);
 * navigation.navigate('AddItem', { item, categoryTitle }); // 不再传 onSave
 * 
 * // 接收方（如 AddItemScreen）—— 触发回调
 * import { eventBus } from '@shared/utils/eventBus';
 * eventBus.emit('addItem:save', newItem);
 * 
 * 类比：eventBus 就像一个"公告板"。
 *   - on() = 贴一张"请通知我"的小条
 *   - emit() = 在公告板上广播消息
 *   - off() = 撤走小条（避免内存泄漏）
 */

class EventBus {
    constructor() {
        // 存储事件监听器，格式：{ 事件名: [回调函数1, 回调函数2, ...] }
        this._listeners = {};
    }

    /**
     * 注册事件监听
     * @param {string} event - 事件名称
     * @param {Function} callback - 回调函数
     */
    on(event, callback) {
        if (!this._listeners[event]) {
            this._listeners[event] = [];
        }
        this._listeners[event].push(callback);
    }

    /**
     * 移除事件监听
     * @param {string} event - 事件名称
     * @param {Function} callback - 要移除的回调函数
     */
    off(event, callback) {
        if (!this._listeners[event]) return;
        this._listeners[event] = this._listeners[event].filter(
            (cb) => cb !== callback,
        );
    }

    /**
     * 触发事件（通知所有监听者）
     * @param {string} event - 事件名称
     * @param  {...any} args - 传递给回调的参数
     */
    emit(event, ...args) {
        if (!this._listeners[event]) return;
        // 复制一份避免回调中取消订阅导致的迭代问题
        const callbacks = [...this._listeners[event]];
        callbacks.forEach((cb) => cb(...args));
    }

    /**
     * 注册一次性事件监听（触发后自动移除）
     * @param {string} event - 事件名称
     * @param {Function} callback - 回调函数
     */
    once(event, callback) {
        const wrapper = (...args) => {
            this.off(event, wrapper);
            callback(...args);
        };
        this.on(event, wrapper);
    }
}

// 全局单例——整个 App 共用一个事件总线
export const eventBus = new EventBus();
