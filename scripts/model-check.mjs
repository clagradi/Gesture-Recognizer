// Optional integration test. The browser never receives a physical camera stream.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { checkProduction } from './preview.mjs';

async function fixture() {
  const local = '.test-output/thumb_up.jpg';
  let data;
  try {
    data = await readFile(local);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const response = await fetch('https://storage.googleapis.com/mediapipe-assets/thumb_up.jpg', {
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error('Google sample image unavailable: ' + response.status);
    data = Buffer.from(await response.arrayBuffer());
  }
  assert.equal(
    createHash('sha256').update(data).digest('hex'),
    '5d673c081ab13b8a1812269ff57047066f9c33c07db5f4178089e8cb3fdc0291',
  );
  await writeFile(local, data);
  return data;
}

await checkProduction(async (browser, url) => {
  const image = await fixture();
  for (const mirror of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    const errors = [];
    const remote = [];
    let modelRequests = 0;
    const origin = new URL(url).origin;
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (request) => {
      const target = new URL(request.url());
      if (['http:', 'https:'].includes(target.protocol) && target.origin !== origin)
        remote.push([request.method(), target.origin]);
      if (target.origin === origin && target.pathname.endsWith('/models/gesture_recognizer.task'))
        modelRequests++;
    });
    await page.route('**/fixture.jpg', (route) =>
      route.fulfill({ body: image, contentType: 'image/jpeg' }),
    );
    await page.addInitScript((mirrored) => {
      Object.defineProperty(navigator, 'mediaDevices', {
        value: {
          getUserMedia: async () => {
            const img = new Image();
            img.src = '/fixture.jpg';
            await img.decode();
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext('2d');
            if (mirrored) {
              ctx.translate(canvas.width, 0);
              ctx.scale(-1, 1);
            }
            const draw = () => ctx.drawImage(img, 0, 0);
            draw();
            window.drawTimer = setInterval(draw, 70);
            window.fixtureStream = canvas.captureStream(15);
            return window.fixtureStream;
          },
        },
      });
    }, mirror);
    await page.goto(url);
    assert.deepEqual(remote, []);
    assert.equal(modelRequests, 0);
    try {
      await page.getByRole('button', { name: 'Webcam', exact: true }).click();
      await page.getByText('Diapositiva 2 di 4').waitFor({ timeout: 35000 });
      assert.equal(await page.locator('.skeleton circle').count(), 21);
      assert.equal(await page.locator('.reading [aria-live]').innerText(), 'Pollice su');
      const confidence = await page.locator('.score').innerText();
      const bounds = await page.locator('video').evaluate((video) => {
        const rect = video.getBoundingClientRect();
        return [rect.width / rect.height, video.videoWidth / video.videoHeight];
      });
      assert.ok(Math.abs(bounds[0] - bounds[1]) < 0.02);
      await page.evaluate(() => clearInterval(window.drawTimer));
      if (mirror) {
        await page.evaluate(() =>
          window.fixtureStream.getVideoTracks()[0].dispatchEvent(new Event('ended')),
        );
        await page.getByText(/fotocamera è stata scollegata/).waitFor();
      } else {
        await page.getByRole('button', { name: 'Spegni fotocamera' }).click();
      }
      assert.equal(await page.locator('video').evaluate((el) => el.srcObject), null);
      assert.equal(
        await page.evaluate(() => window.fixtureStream.getTracks().every((t) => t.readyState === 'ended')),
        true,
      );
      assert.deepEqual(errors, []);
      assert.equal(modelRequests, 1);
      assert.deepEqual(remote, [], 'External connection during recognition');
      console.log(
        'PASS production video' +
          (mirror ? ' (mirrored)' : '') +
          ', Thumb_Up, ' +
          confidence +
          ', 21 points, next slide and camera release.',
      );
    } catch (error) {
      console.error(
        errors,
        await page.locator('.reading').innerText(),
        await page.getByRole('alert').allTextContents(),
      );
      throw error;
    } finally {
      await page.close();
    }
  }
});
