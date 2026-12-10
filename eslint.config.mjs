import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const eslintConfig = defineConfig([
    ...nextVitals,
    ...nextTs,
    {
        rules: {
            // 78 existing `any` usages; tightened to "error" once shared API types land (see tasks/todo.md).
            '@typescript-eslint/no-explicit-any': 'warn',
        },
    },
    // Override default ignores of eslint-config-next.
    globalIgnores([
        // Default ignores of eslint-config-next:
        '.next/**',
        'out/**',
        'build/**',
        'next-env.d.ts',
        // Generated/vendored files (copied from node_modules by scripts/copy-mediapipe.mjs)
        'public/mediapipe/**',
    ]),
]);

export default eslintConfig;
