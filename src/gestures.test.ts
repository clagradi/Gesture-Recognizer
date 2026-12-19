import { describe, expect, it } from 'vitest';
import {
  cameraError,
  command,
  GestureGate,
  initialDeck,
  orderSlides,
  acceptedImage,
  demoLandmarks,
  gestures,
} from './gestures';
describe('presentation commands', () => {
  it('advances, clamps, reverses and returns to start', () => {
    let d = command(initialDeck, 'Thumb_Up', 4);
    expect(d.index).toBe(1);
    d = command(d, 'ILoveYou', 4);
    expect(d.index).toBe(3);
    expect(command(d, 'Thumb_Up', 4).index).toBe(3);
    expect(command(d, 'Thumb_Down', 4).index).toBe(2);
    expect(command(d, 'Pointing_Up', 4).index).toBe(0);
    expect(command(initialDeck, 'Thumb_Down', 4).index).toBe(0);
  });
  it('hides, reveals, pauses and resumes with victory', () => {
    expect(command(command(initialDeck, 'Closed_Fist', 4), 'Open_Palm', 4).hidden).toBe(false);
    const paused = command(initialDeck, 'Victory', 4);
    expect(paused.paused).toBe(true);
    expect(command(paused, 'Thumb_Up', 4)).toBe(paused);
    expect(command(paused, 'Closed_Fist', 4)).toBe(paused);
    expect(command(paused, 'Victory', 4).paused).toBe(false);
  });
  it('ignores unknown model categories', () => expect(command(initialDeck, 'None', 4)).toBe(initialDeck));
});
describe('stable gesture hold', () => {
  it('requires 650ms and fires once until released', () => {
    const gate = new GestureGate();
    expect(gate.update('Thumb_Up', 0.9, 0).fired).toBe(false);
    expect(gate.update('Thumb_Up', 0.9, 649).fired).toBe(false);
    expect(gate.update('Thumb_Up', 0.9, 650).fired).toBe(true);
    expect(gate.update('Thumb_Up', 0.9, 4000).fired).toBe(false);
    gate.update('None', 0, 4100);
    gate.update('None', 0, 4350);
    gate.update('Thumb_Up', 0.9, 4400);
    expect(gate.update('Thumb_Up', 0.9, 5050).fired).toBe(true);
  });
  it('does not rearm after a brief detector dropout', () => {
    const gate = new GestureGate();
    gate.update('Open_Palm', 0.9, 0);
    gate.update('Open_Palm', 0.9, 700);
    gate.update('None', 0, 800);
    expect(gate.update('Open_Palm', 0.9, 900).fired).toBe(false);
  });
  it('resets the hold when changing gesture', () => {
    const gate = new GestureGate();
    gate.update('Open_Palm', 0.9, 0);
    expect(gate.update('Thumb_Up', 0.9, 1000).progress).toBe(0);
  });
  it('requires a new hold after a missed frame during confirmation', () => {
    const gate = new GestureGate();
    gate.update('Thumb_Up', 0.9, 0);
    gate.update('None', 0, 500);
    expect(gate.update('Thumb_Up', 0.9, 700).progress).toBe(0);
    expect(gate.update('Thumb_Up', 0.9, 1350).fired).toBe(true);
  });
  it('rearms after a single low-confidence sample followed by a long release', () => {
    const gate = new GestureGate();
    gate.update('Thumb_Up', 0.9, 0);
    gate.update('Thumb_Up', 0.9, 700);
    gate.update('None', 0, 820);
    expect(gate.update('Thumb_Up', 0.9, 1210).progress).toBe(0);
    expect(gate.update('Thumb_Up', 0.9, 1900).fired).toBe(true);
  });
  it.each([NaN, 1.01, 0.64, 0])('rejects unusable confidence %s', (score) =>
    expect(new GestureGate().update('Thumb_Up', score, 1000).fired).toBe(false),
  );
  it('ignores unknown categories even at high confidence', () =>
    expect(new GestureGate().update('None', 1, 1000).progress).toBe(0));
});
it.each(['NotAllowedError', 'NotReadableError', 'NotFoundError'])('explains camera failure %s', (name) => {
  const e = new Error();
  e.name = name;
  expect(cameraError(e)).not.toContain('Avvio non riuscito');
});

it('naturally sorts slide names without mutating input', () => {
  const files = [{ name: 'slide10.png' }, { name: 'slide2.png' }, { name: 'slide1.png' }];
  expect(orderSlides(files).map((f) => f.name)).toEqual(['slide1.png', 'slide2.png', 'slide10.png']);
  expect(files[0].name).toBe('slide10.png');
});
it('restricts imports to supported raster formats', () => {
  expect(acceptedImage({ name: 'slide.PNG', type: 'image/png' })).toBe(true);
  expect(acceptedImage({ name: 'x.svg', type: 'image/svg+xml' })).toBe(false);
  expect(acceptedImage({ name: 'x.pdf', type: 'image/png' })).toBe(false);
});
it.each(gestures.map((g) => g.id))('illustrates 21 valid points for %s', (id) => {
  const points = demoLandmarks(id);
  expect(points).toHaveLength(21);
  for (const p of points) {
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.x).toBeLessThanOrEqual(1);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.y).toBeLessThanOrEqual(1);
  }
});
