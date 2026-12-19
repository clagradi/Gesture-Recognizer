import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const model = 'public/models/gesture_recognizer.task';
const url =
  'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task';
const expected = '97952348cf6a6a4915c2ea1496b4b37ebabc50cbbf80571435643c455f2b0482';
const verify = (data) => createHash('sha256').update(data).digest('hex') === expected;
await mkdir('public/models', { recursive: true });
await mkdir('public/wasm', { recursive: true });
const sdk = 'node_modules/@mediapipe/tasks-vision/';
await cp(sdk + 'wasm', 'public/wasm', { recursive: true });
for (const name of ['LICENSE', 'NOTICE']) await cp(sdk + name, 'public/wasm/' + name + '.txt');

// Fetch the pinned asset during setup. Camera sessions only request local files.
let valid = false;
try {
  valid = verify(await readFile(model));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
if (!valid) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error('Cannot fetch gesture model (HTTP ' + response.status + ')');
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!verify(bytes)) throw new Error('Unexpected MediaPipe model checksum. Aborting build.');
  await writeFile(model, bytes);
}
