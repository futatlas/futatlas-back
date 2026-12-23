import { fileURLToPath } from 'node:url';
import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@shared': fileURLToPath(new URL('./src/shared', import.meta.url)),
      '@modules': fileURLToPath(new URL('./src/modules', import.meta.url)),
      '@generated': fileURLToPath(new URL('./src/generated', import.meta.url)),
      '@test': fileURLToPath(new URL('./test', import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.spec.ts', 'test/unit/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.ts'],
      exclude: [
        'src/main.ts',
        'src/app.setup.ts',
        'src/swagger.ts',
        'src/health.controller.ts',
        'src/**/*.module.ts',
        'src/**/index.ts',
        'src/**/*.spec.ts',
        'src/**/*.int-spec.ts',
        'src/generated/**',
        'src/shared/database/**',
        'src/modules/*/infra/persistence/**',
        'src/modules/*/*.tokens.ts',
        'src/modules/*/infra/database/**',
      ],
      thresholds: {
        lines: 85,
        statements: 85,
        functions: 85,
        branches: 80,
        'src/shared/kernel/**/*.ts': {
          lines: 95,
          statements: 95,
          functions: 95,
          branches: 90,
        },
        'src/modules/*/domain/**/*.ts': {
          lines: 95,
          statements: 95,
          functions: 95,
          branches: 90,
        },
      },
    },
  },

  plugins: [
    swc.vite({
      module: { type: 'es6' },
      jsc: {
        parser: { syntax: 'typescript', decorators: true },
        transform: { legacyDecorator: true, decoratorMetadata: true },
      },
    }),
  ],
});
