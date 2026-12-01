import { runStoreContract } from './contract.ts';
import { createMemoryStore } from '../src/index.ts';

runStoreContract('memory', () => createMemoryStore());
