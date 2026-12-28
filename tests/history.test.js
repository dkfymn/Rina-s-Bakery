import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { history } from '../src/data/history';

test('history contains 4-6 chronological moments ending with Sekarang', () => {
  expect(history.length).toBeGreaterThanOrEqual(4);
  expect(history.length).toBeLessThanOrEqual(6);

  const ids = history.map((item) => item.id);
  expect(new Set(ids).size).toBe(history.length);

  const orderedYears = history.map((item) =>
    typeof item.year === 'number' ? item.year : Number.POSITIVE_INFINITY,
  );
  expect([...orderedYears].sort((a, b) => a - b)).toEqual(orderedYears);
  expect(history.at(-1)?.year).toBe('Sekarang');
});

test('each history moment has a title, 1-2 sentences, and an existing image', () => {
  for (const item of history) {
    expect(item.id.trim().length).toBeGreaterThan(0);
    expect(item.title.trim().length).toBeGreaterThan(0);
    expect(item.description.trim().length).toBeGreaterThan(0);

    const sentenceEnds = item.description.trim().match(/[.!?](?=\s|$)/g) ?? [];
    expect(sentenceEnds.length).toBeGreaterThanOrEqual(1);
    expect(sentenceEnds.length).toBeLessThanOrEqual(2);

    const imageFiles = item.images?.length ? item.images : [item.image];
    expect(imageFiles[0]).toBe(item.image);

    for (const file of imageFiles) {
      expect(file.endsWith('.webp')).toBe(true);
      const imageUrl = new URL(
        `../src/assets/images/${file}`,
        import.meta.url,
      );
      expect(existsSync(fileURLToPath(imageUrl))).toBe(true);
    }
  }
});
