import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist', '.wrangler'] },
  js.configs.recommended,
  { files: ['scripts/**'], languageOptions: { globals: globals.node } },
  {
    languageOptions: { globals: { ...globals.browser, FEED: 'readonly', inbox: 'readonly', onRateSaved: 'readonly' } },
    rules: { 'no-empty': ['error', { allowEmptyCatch: true }], 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }] },
  },
];
