import { expect, test } from 'vitest';
import { FACINGS, shinesOn, sunAnswer, sunAt, sunnyHours } from '../src/shared/widgets/sun.js';

test('the sun rises in the east, stands high at noon and sets in the west', () => {
  for (const day of ['2027-03-21', '2027-06-21', '2027-12-21']) {
    const morning = sunAt(day, 7);
    const evening = sunAt(day, 17);
    expect(morning.azimuth, day).toBeGreaterThan(60);
    expect(morning.azimuth, day).toBeLessThan(125);
    expect(evening.azimuth, day).toBeGreaterThan(235);
    expect(evening.azimuth, day).toBeLessThan(300);
    expect(sunAt(day, 11.75).height, day).toBeGreaterThan(49);
    expect(sunAt(day, 23).height, day).toBeLessThan(0);
  }
});

test('the highest sun of the year matches the latitude of Da Nang', () => {
  const highest = (day) => Math.max(...Array.from({ length: 49 }, (_, i) => sunAt(day, 10.5 + i / 20).height));
  expect(highest('2027-12-21')).toBeCloseTo(90 - 16.05 - 23.44, 0);
  expect(highest('2027-06-21')).toBeCloseTo(90 - (23.44 - 16.05), 0);
  // At noon in June the sun stands north of Da Nang, in December south of it.
  expect(Math.cos((sunAt('2027-06-21', 11.8).azimuth * Math.PI) / 180)).toBeGreaterThan(0);
  expect(Math.cos((sunAt('2027-12-21', 11.8).azimuth * Math.PI) / 180)).toBeLessThan(0);
});

test('a home to the east has morning sun, one to the west afternoon sun', () => {
  expect(sunAnswer('2027-03-21', 'Đông')[0]).toBe('Mặt tiền có nắng sáng');
  expect(sunAnswer('2027-03-21', 'Tây')[0]).toBe('Mặt tiền có nắng chiều');
  expect(sunnyHours('2027-12-21', 'Bắc')).toBeNull();
  expect(sunAnswer('2027-12-21', 'Nam')[0]).toBe('Mặt tiền có nắng gần cả ngày');
  expect(shinesOn({ azimuth: 90, height: 1 }, FACINGS['Đông'])).toBe(false); // still behind the houses across the street
});
