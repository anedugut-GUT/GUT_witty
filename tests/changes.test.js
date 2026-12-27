import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { sharedBook } from '../src/shared/book/index.js';

const page = readFileSync('changes.html', 'utf8');
const shows = (number, words) => expect(page).toContain(`<b>${number}</b>${words}`);
const customersOfLine = (line) => sharedBook.CUSTOMERS.filter((customer) => customer.line === line).length;

test('the page about real and assumed numbers says what the sample book really holds', () => {
  shows(sharedBook.CUSTOMERS.length, 'khách mẫu');
  shows(sharedBook.HOMES.length, 'căn nhà mẫu');
  shows(customersOfLine('MB'), 'khách mua bán');
  shows(customersOfLine('CT'), 'khách thuê');
  shows(customersOfLine('HS'), 'chủ nhà homestay');
  shows(sharedBook.activeStaff().length, 'sale');
  shows(sharedBook.PERIODS.month[2], 'căn chốt mỗi tháng');
  const { MB, CT, HS } = sharedBook.COMMISSION_RATES;
  expect(page).toContain(`Mua bán ${String(MB).replace('.', ',')}% giá bán, cho thuê ${CT} tháng tiền thuê, homestay ${HS}% tiền khách ở`);
});
