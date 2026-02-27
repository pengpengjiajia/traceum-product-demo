module.exports = {
    root: true,
    extends: ["expo"],
    rules: {
        // 关闭一些对初学者过于严格的规则
        "no-unused-vars": "warn",
        "no-console": "off",
        // 防止 == 造成的隐式类型转换 Bug
        eqeqeq: ["warn", "smart"],
    },
};
