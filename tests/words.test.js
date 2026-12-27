import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { commissionSplit } from '../src/shared/book/commission.js';

const sources = readdirSync('src', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
  .map((entry) => join(entry.parentPath, entry.name));
const filesWith = (pattern) => sources.filter((file) => pattern.test(readFileSync(file, 'utf8')));

test('the screens say about commission what the book works out: whoever cares for the customer at signing gets all of it', () => {
  expect(commissionSplit({ carer: 'Lan', previousAgents: ['Minh'] })).toEqual({ Lan: 1 });
  expect(filesWith(/một nửa[^.<`']*hoa hồng|hưởng một nửa/i)).toEqual([]);
});

test('nobody is sent to a team leader: the company has none any more', () => {
  expect(filesWith(/trưởng nhóm/i)).toEqual([]);
});
