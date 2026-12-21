import os from 'node:os';
import path from 'node:path';
import { AnalyticsStore } from '../src/analyticsStore.js';

const DATA_FILE = path.join(os.tmpdir(), 'amrutveni-quiz-events.json');

let sharedStore;
export function getStore() {
  if (!sharedStore) {
    sharedStore = new AnalyticsStore(DATA_FILE);
  } else {
    sharedStore.load();
  }
  return sharedStore;
}
