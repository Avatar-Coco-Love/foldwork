// Module Web Worker for Prove & share (L3): runs core/prove.js proveLevel
// off the main thread. Message in: { id, level }; out: { id, progress }
// now and then, then { id, result }. Cancel terminates the worker.

import { proveMessage } from '../core/prove.js';

self.onmessage = (e) => proveMessage(e.data, (msg) => self.postMessage(msg));
