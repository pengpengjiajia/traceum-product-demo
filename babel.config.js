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
                },
            }],
        ],
    };
};
