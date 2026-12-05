// File helpers for the CLI: size-capped reads and loading extra question folders. Node-only.
import { readFileSync, statSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseQuestion } from '../bank.js';

/** Refuse files larger than this (bytes). */
export const MAX_FILE_BYTES = 2 * 1024 * 1024;

/**
 * Read a UTF-8 text file with a size cap.
 * @param {string} path
 */
export function readText(path) {
  const st = statSync(path);
  if (!st.isFile()) throw new Error(`${path} is not a file`);
  if (st.size > MAX_FILE_BYTES) throw new Error(`${path} is ${st.size} bytes; the limit is ${MAX_FILE_BYTES}`);
  return readFileSync(path, 'utf8');
}

/**
 * Read stdin fully with a size cap.
 * @returns {Promise<string>}
 */
export async function readStdin() {
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > MAX_FILE_BYTES) throw new Error(`stdin exceeds ${MAX_FILE_BYTES} bytes`);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/**
 * Load every question file (*.md) under a folder, recursively, sorted by path.
 * @param {string} dir
 */
export function loadQuestionDir(dir) {
  const files = readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('.md')).sort();
  return files.map((f) => parseQuestion(readText(join(dir, f)), join(dir, f)));
}
