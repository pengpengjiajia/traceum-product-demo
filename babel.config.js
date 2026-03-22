module.exports = function (api) {
    api.cache(true);
    return {
        presets: ['babel-preset-expo'],
        plugins: [
            // 路径别名：让 import 更简洁、更不容易出错
            // 例如：import { db } from '@shared/database/database'
            // 代替：import { db } from '../../../shared/database/database'
            ['module-resolver', {
                root: ['./'],
                alias: {
                    '@shared': './src/shared',
                    '@features': './src/features',
                    '@engines': './src/engines',
                },
            }],
            // P0: 生产构建时移除所有 console 调用（App Store 标准）
            ...(process.env.NODE_ENV === 'production'
                ? [['transform-remove-console', { exclude: ['error'] }]]
                : []),
        ],
    };
};
