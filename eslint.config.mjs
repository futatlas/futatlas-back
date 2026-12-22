import js from '@eslint/js';
import prettierConfig from 'eslint-config-prettier';
import boundaries from 'eslint-plugin-boundaries';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist/**', 'coverage/**', 'node_modules/**', 'prisma/**', 'src/generated/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  ...tseslint.configs.stylistic,
  {
    files: ['**/*.ts'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    plugins: {
      boundaries,
    },
    settings: {
      'boundaries/include': ['src/**/*.ts', 'test/**/*.ts'],
      'boundaries/legacy-warnings': false,
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
          project: './tsconfig.json',
        },
      },
      'boundaries/elements': [
        { type: 'shared-kernel', pattern: 'src/shared/kernel' },
        { type: 'shared-config', pattern: 'src/shared/config' },
        { type: 'shared-database', pattern: 'src/shared/database' },
        { type: 'shared-http', pattern: 'src/shared/http' },
        { type: 'module-domain', pattern: 'src/modules/*/domain', capture: ['module'] },
        { type: 'module-application', pattern: 'src/modules/*/application', capture: ['module'] },
        { type: 'module-infra', pattern: 'src/modules/*/infra', capture: ['module'] },
        {
          type: 'module-presentation',
          pattern: 'src/modules/*/presentation',
          capture: ['module'],
        },
        { type: 'module-root', pattern: 'src/modules/*', capture: ['module'] },
        { type: 'prisma-generated', pattern: 'src/generated/prisma' },
      ],
      'boundaries/files': [
        { pattern: '**/*.{spec,int-spec,e2e-spec}.ts', category: 'test' },
        { pattern: 'test/**/*.ts', category: 'test' },
        { pattern: 'src/*.ts', category: 'bootstrap' },
      ],
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'boundaries/no-unknown-files': 'error',
      'boundaries/no-unknown-dependencies': 'error',
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            {
              from: { file: { categories: 'bootstrap' } },
              allow: {
                to: [
                  { file: { categories: 'bootstrap' } },
                  {
                    element: {
                      types: [
                        'shared-kernel',
                        'shared-config',
                        'shared-database',
                        'shared-http',
                        'module-root',
                      ],
                    },
                  },
                ],
              },
            },
            {
              from: { element: { type: 'shared-kernel' } },
              allow: { to: { element: { type: 'shared-kernel' } } },
            },
            {
              from: { element: { type: 'shared-config' } },
              allow: { to: { element: { types: ['shared-config', 'shared-kernel'] } } },
            },
            {
              from: { element: { type: 'shared-database' } },
              allow: {
                to: {
                  element: {
                    types: [
                      'shared-database',
                      'shared-config',
                      'shared-kernel',
                      'prisma-generated',
                    ],
                  },
                },
              },
            },
            {
              from: { element: { type: 'shared-http' } },
              allow: {
                to: { element: { types: ['shared-http', 'shared-config', 'shared-kernel'] } },
              },
            },
            {
              from: { element: { type: 'module-domain' } },
              allow: {
                to: [
                  { element: { type: 'shared-kernel' } },
                  {
                    element: {
                      type: 'module-domain',
                      captured: { module: '{{from.element.captured.module}}' },
                    },
                  },
                ],
              },
            },
            {
              from: { element: { type: 'module-application' } },
              allow: {
                to: [
                  { element: { type: 'shared-kernel' } },
                  {
                    element: {
                      types: ['module-domain', 'module-application'],
                      captured: { module: '{{from.element.captured.module}}' },
                    },
                  },
                ],
              },
            },
            {
              from: { element: { type: 'module-infra' } },
              allow: {
                to: [
                  {
                    element: {
                      types: ['shared-kernel', 'shared-config', 'shared-database'],
                    },
                  },
                  {
                    element: {
                      types: ['module-domain', 'module-application', 'module-infra'],
                      captured: { module: '{{from.element.captured.module}}' },
                    },
                  },
                ],
              },
            },
            {
              from: { element: { type: 'module-presentation' } },
              allow: {
                to: [
                  { element: { types: ['shared-kernel', 'shared-http'] } },
                  {
                    element: {
                      types: ['module-domain', 'module-application', 'module-presentation'],
                      captured: { module: '{{from.element.captured.module}}' },
                    },
                  },
                ],
              },
            },
            {
              from: { element: { type: 'module-root' } },
              allow: {
                to: [
                  {
                    element: {
                      types: ['shared-kernel', 'shared-config', 'shared-database', 'shared-http'],
                    },
                  },
                  {
                    element: {
                      types: [
                        'module-domain',
                        'module-application',
                        'module-infra',
                        'module-presentation',
                      ],
                      captured: { module: '{{from.element.captured.module}}' },
                    },
                  },
                ],
              },
            },
            {
              from: { file: { categories: 'test' } },
              allow: {
                to: [
                  { file: { categories: ['test', 'bootstrap'] } },
                  {
                    element: {
                      types: [
                        'prisma-generated',
                        'shared-kernel',
                        'shared-config',
                        'shared-database',
                        'shared-http',
                        'module-domain',
                        'module-application',
                        'module-infra',
                        'module-presentation',
                        'module-root',
                      ],
                    },
                  },
                ],
              },
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/shared/kernel/**/*.ts', 'src/modules/*/domain/**/*.ts'],
    ignores: ['**/*.spec.ts', '**/*.int-spec.ts', '**/*.e2e-spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@nestjs', '@nestjs/*'],
              message: 'Domain and shared kernel layers must not depend on NestJS.',
            },
            {
              group: ['@prisma', '@prisma/*', 'prisma'],
              message: 'Domain and shared kernel layers must not depend on Prisma.',
            },
            {
              group: ['express', 'axios', '@futatlas/libs/client'],
              message: 'Domain and shared kernel layers must stay free of HTTP dependencies.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.module.ts'],
    rules: {
      '@typescript-eslint/no-extraneous-class': 'off',
    },
  },
  prettierConfig,
);
