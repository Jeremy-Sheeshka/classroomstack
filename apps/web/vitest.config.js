import { defineConfig } from 'vitest/config';

// Unit tests for the app's plain-JS helpers (kit). Components are covered by the Playwright e2e suite.
export default defineConfig({ test: { include: ['src/**/*.test.js'], environment: 'node' } });
