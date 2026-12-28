import { firebaseConfig } from './config.js';
export const isDemo = !firebaseConfig.apiKey;
export const db = isDemo
  ? (await import('./demo-backend.js')).default
  : (await import('./firebase-backend.js')).default;
