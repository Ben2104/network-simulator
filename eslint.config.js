import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/coverage/**',
      '**/node_modules/**',
      '**/.claude/**',
      '**/.agents/**',
    ],
  },
  // Nested worktrees under `.claude/` contain their own tsconfigs; pin the root so the TypeScript
  // parser does not refuse to pick one.
  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: [
      'apps/server/**/*.ts',
      'packages/shared/**/*.ts',
      'apps/web/scripts/**/*.mjs',
      'apps/web/e2e/**/*.ts',
      'apps/web/playwright.config.ts',
    ],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
);
