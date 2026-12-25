import js from '@eslint/js';
import prettierConfig from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**', 'coverage/**', 'assets-pipeline/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports' },
      ],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    // Layer isolation: shared/ and sim/ must remain pure headless TypeScript
    // with zero dependency on Three.js, DOM globals, or Math.random().
    files: ['src/shared/**/*.ts', 'src/sim/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'three',
                'three/*',
                '@pixiv/three-vrm',
                '@pixiv/three-vrm/*',
                '@view/*',
                '@ui/*',
                '@app/*',
                '../view/*',
                '../ui/*',
                '../app/*',
              ],
              message:
                'src/shared and src/sim must not import rendering, UI, or app modules.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'window', message: 'DOM globals are forbidden in shared/sim.' },
        { name: 'document', message: 'DOM globals are forbidden in shared/sim.' },
        { name: 'navigator', message: 'DOM globals are forbidden in shared/sim.' },
        { name: 'HTMLElement', message: 'DOM globals are forbidden in shared/sim.' },
        {
          name: 'requestAnimationFrame',
          message: 'Animation frame loops are forbidden in shared/sim.',
        },
        { name: 'localStorage', message: 'Web storage is forbidden in shared/sim.' },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "CallExpression[callee.object.name='Math'][callee.property.name='random']",
          message:
            'Math.random() is forbidden in shared/sim. Use the seeded PRNG in SimState.',
        },
      ],
    },
  },
  prettierConfig,
);
