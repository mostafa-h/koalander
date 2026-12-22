const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expo,
  { ignores: ['dist/*', 'android/*', 'ios/*', 'src-tauri/*', '.expo/*', 'expo-env.d.ts'] },
  { files: ['**/*.ts', '**/*.tsx'], rules: { '@typescript-eslint/no-explicit-any': 'error' } },
  { files: ['e2e/**/*.js', 'scripts/**/*.js'], languageOptions: { globals: { __dirname: 'readonly' } } },
  {
    files: ['src/components/**', 'src/app/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ group: ['expo-sqlite', '@/database/driver*'], message: 'Use a repository through a feature hook.' }] }],
    },
  },
]);
