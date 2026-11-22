// https://docs.expo.dev/guides/using-eslint/
const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended');

module.exports = defineConfig([
  globalIgnores(['dist/*', 'coverage/*', '.expo/*', 'android/*', 'ios/*']),
  expoConfig,
  eslintPluginPrettierRecommended,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    // Architecture rule (CLAUDE.md): the engine is pure TypeScript.
    files: ['src/engine/**/*.ts', 'src/bots/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['react', 'react-*', 'react/*'], message: 'Engine must not import React.' },
            { group: ['expo', 'expo-*', '@expo/*'], message: 'Engine must not import Expo.' },
            {
              group: ['@/components/*', '@/state/*', '@/services/*', '@/theme', '@/theme/*'],
              message: 'Engine must not depend on UI/state/services.',
            },
          ],
        },
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Use an injected Rng (src/engine/random.ts).',
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.name='Date']",
          message: 'Engine must be deterministic; pass time in.',
        },
      ],
    },
  },
]);
