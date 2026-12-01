// Password hashing is slow on purpose (scrypt), so tests that sign in several times get more time.
import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { testTimeout: 30_000 } });
