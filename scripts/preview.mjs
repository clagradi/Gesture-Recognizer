import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';

export async function checkProduction(check) {
  await mkdir('.test-output', { recursive: true });
  const server = await preview({
    logLevel: 'error',
    preview: { host: '127.0.0.1', port: 0 },
  });
  const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/';
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    await check(browser, url);
  } finally {
    await browser?.close();
    await server.close();
  }
}
