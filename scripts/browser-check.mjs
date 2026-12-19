import assert from 'node:assert/strict';
import { checkProduction } from './preview.mjs';

await checkProduction(async (browser, url) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.cameraRequests = 0;
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: () => {
          window.cameraRequests++;
          const e = new Error('denied');
          e.name = 'NotAllowedError';
          return Promise.reject(e);
        },
      },
    });
  });
  await page.goto(url);
  await page.getByRole('heading', { name: 'Parla con le mani.' }).waitFor();
  assert.equal(await page.evaluate(() => window.cameraRequests), 0);
  await page.getByRole('button', { name: 'Pollice su' }).click();
  await page.getByText('Diapositiva 2 di 4').waitFor();
  await page.getByRole('button', { name: 'Pugno chiuso' }).click();
  await page.getByText('Schermo oscurato').waitFor();
  await page.getByRole('button', { name: 'Palmo aperto' }).click();
  await page.getByRole('heading', { name: 'Pollice giù per tornare.' }).waitFor();
  await page.getByRole('button', { name: 'Ricomincia' }).click();
  const checkFrame = async () => {
    const fits = await page.locator('.viewfinder').evaluate((frame) => {
      const area = frame.getBoundingClientRect();
      const joints = [...frame.querySelectorAll('circle')];
      return (
        joints.length === 21 &&
        joints.every((joint) => {
          const rect = joint.getBoundingClientRect();
          return (
            rect.width > 0 &&
            rect.left >= area.left &&
            rect.right <= area.right &&
            rect.top >= area.top &&
            rect.bottom <= area.bottom
          );
        })
      );
    });
    assert.ok(fits, 'The illustration should fit the preview without cropping');
  };
  await checkFrame();
  await page.screenshot({ path: '.test-output/desktop.png', fullPage: true });
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 480;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#263e34';
    ctx.fillRect(0, 0, 640, 480);
    ctx.fillStyle = '#d5df99';
    ctx.font = '48px sans-serif';
    ctx.fillText('La tua presentazione', 60, 250);
    return c.toDataURL('image/png').split(',')[1];
  });
  const buffer = Buffer.from(png, 'base64');
  await page.getByLabel('Scegli immagini delle slide').setInputFiles([
    { name: 'slide10.png', mimeType: 'image/png', buffer },
    { name: 'slide2.png', mimeType: 'image/png', buffer },
  ]);
  await page.getByText('Diapositiva 1 di 2').waitFor();
  await page.getByAltText('slide2.png').waitFor();
  await page.keyboard.press('ArrowRight');
  await page.getByAltText('slide10.png').waitFor();
  await page.getByRole('button', { name: 'Schermo intero', exact: true }).click();
  await page.waitForFunction(() => !!document.fullscreenElement || document.querySelector('.expanded'));
  assert.equal(await page.getByText('slide10.png').isVisible(), false);
  assert.equal(await page.getByRole('button', { name: 'Importa slide' }).isVisible(), false);
  await page.keyboard.press('Control+f');
  assert.equal(
    await page.evaluate(() => !!document.fullscreenElement || !!document.querySelector('.expanded')),
    true,
  );
  await page.screenshot({ path: '.test-output/presentation.png' });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.fullscreenElement && !document.querySelector('.expanded'));
  await page.evaluate(() => {
    window.revoked = 0;
    const revoke = URL.revokeObjectURL.bind(URL);
    URL.revokeObjectURL = (url) => {
      window.revoked++;
      revoke(url);
    };
  });
  await page.getByRole('button', { name: 'Torna alla demo' }).click();
  await page.getByText('Diapositiva 1 di 4').waitFor();
  assert.equal(await page.evaluate(() => window.revoked), 2);
  await page.evaluate(() => {
    Element.prototype.requestFullscreen = undefined;
  });
  await page.getByRole('button', { name: 'Schermo intero', exact: true }).click();
  await page.locator('.expanded').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.expanded').count(), 0);
  for (const width of [320, 650, 1024, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await checkFrame();
    assert.equal(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth > window.innerWidth ||
          [...document.querySelectorAll('.deck-controls,.import-controls,.gestures')].some(
            (el) => el.scrollWidth > el.clientWidth + 1,
          ),
      ),
      false,
      'Clipped controls at width ' + width,
    );
  }
  await page.screenshot({ path: '.test-output/mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'Webcam', exact: true }).click();
  await page.getByRole('alert').filter({ hasText: 'Accesso alla fotocamera negato' }).waitFor();
  assert.equal(await page.evaluate(() => window.cameraRequests), 1);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
  await page.screenshot({ path: '.test-output/denied.png', fullPage: true });
  assert.deepEqual(errors, []);
  const race = await browser.newPage();
  await race.addInitScript(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
    window.testStream = canvas.captureStream();
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: () =>
          new Promise((resolve) => {
            window.resolveCamera = () => resolve(window.testStream);
          }),
      },
    });
  });
  await race.goto(url);
  await race.getByRole('button', { name: 'Webcam', exact: true }).click();
  await race.getByRole('button', { name: 'Annulla avvio' }).click();
  await race.evaluate(() => window.resolveCamera());
  await race.waitForFunction(() => window.testStream.getTracks().every((t) => t.readyState === 'ended'));
  assert.equal(await race.locator('video').evaluate((el) => el.srcObject), null);
  console.log(
    'PASS browser: demo, commands, privacy, denied camera, import order, URL cleanup, fullscreen + fallback + Esc, keyboard, mobile no overflow, no runtime errors',
  );
});
