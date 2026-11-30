import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // New in eslint-plugin-react-hooks 6+: advisory rules for adopting React's compiler.
    // They flag patterns that work correctly today, so they are shown as warnings instead of
    // blocking a build. The safety rules (rules-of-hooks, exhaustive-deps) keep their usual level.
    rules: {
      'react-hooks/refs': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/purity': 'warn',
    },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts', 'public/**', 'node_modules/**']),
])
