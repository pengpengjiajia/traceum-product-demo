const { FlatCompat } = require("@eslint/eslintrc");

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

module.exports = [
  {
    ignores: ["dist/**", ".expo/**", "node_modules/**"],
  },
  ...compat.config({
    extends: ["expo"],
    env: {
      browser: true,
      node: true,
      es2021: true,
    },
    globals: {
      Intl: "readonly",
      crypto: "readonly",
    },
    settings: {
      "import/core-modules": ["expo-blur"],
      "import/resolver": {
        node: {
          extensions: [".js", ".jsx", ".ts", ".tsx", ".ios.js", ".android.js"],
        },
        typescript: {
          project: "./tsconfig.json",
        },
      },
    },
    rules: {
      "no-unused-vars": "warn",
      "no-console": "off",
      eqeqeq: ["warn", "smart"],
    },
  }),
  {
    files: ["src/shared/database/core.js"],
    rules: {
      "import/named": "off",
      "import/namespace": "off",
    },
  },
];
