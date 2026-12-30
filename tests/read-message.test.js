import { expect, test } from 'vitest';
import { readMessage } from '../src/modules/sale/read-message.js';

const areas = ['Bình Thạnh', 'Quận 1', 'Quận 10', 'Hải Châu'];
const read = (text) => readMessage(text, { areas, agent: 'Minh' });

test('one message of a buyer fills the whole form', () => {
  const text =
    'Chào Minh, chị là Hương, cần mua căn hộ 2 phòng ngủ ở Bình Thạnh tầm 3 tỷ 2, tháng sau dọn. Gọi cho chị số 0900.000.123 nhé';
  expect(read(text)).toEqual({
    phone: '0900000123',
    name: 'Chị Hương',
    line: 'MB',
    kind: 'Căn hộ',
    budget: '2 đến 4 tỷ',
    area: 'Bình Thạnh',
    when: '1 đến 3 tháng',
    consentChannel: 'Gọi',
    note: 'Chào Minh, chị là Hương, cần mua căn hộ 2 phòng ngủ ở Bình Thạnh tầm 3 tỷ 2, tháng sau dọn. Gọi cho chị số nhé',
  });
});

test('a renter and a homestay owner', () => {
  expect(read('em tên Lan muốn thuê phòng q7 dưới 5tr, zalo +84 900 000 456')).toMatchObject({
    phone: '0900000456',
    name: 'Lan',
    line: 'CT',
    kind: 'Phòng',
    budget: 'Dưới 5 triệu',
    area: 'Quận 7',
  });
  expect(read('Anh Phong 0900000789 có biệt thự muốn gửi làm homestay, giao gấp')).toMatchObject({
    name: 'Anh Phong',
    line: 'HS',
    kind: 'Biệt thự',
    budget: '',
    when: 'Giao nhà ngay',
  });
});

test('the first wish decides between buying and renting', () => {
  expect(read('mua căn hộ để cho thuê').line).toBe('MB');
  expect(read('thuê trước, mua sau').line).toBe('CT');
  expect(read('còn căn nào không').line).toBe('');
});

test('the agent who is spoken to is never taken for the customer', () => {
  for (const text of ['Chào anh Minh, cho hỏi căn này', 'Anh Minh ơi còn căn này không', 'Dạ chị Thu ơi em hỏi chút', 'gửi Anh Tuấn'])
    expect(read(text).name, text).toBe('');
});

test('a small letter is no name', () => {
  for (const text of ['nhà này là của ai', 'giá là bao nhiêu vậy em', 'chị là khách cũ']) expect(read(text).name, text).toBe('');
});

test('numbers: every way to write one, and nothing when it is not sure', () => {
  for (const text of ['0900 000 123', '0900-000-123', '+84900000123', '84 900 000 123', 'sđt:0900000123.'])
    expect(read(text).phone, text).toBe('0900000123');
  for (const text of ['0900000123 hoặc 0900000456', '090000012', '09000001234', 'giá 3200000000']) expect(read(text).phone, text).toBe('');
});

test('money lands in the right range', () => {
  const cases = {
    'mua dưới 2 tỷ': 'Dưới 2 tỷ',
    'mua 2 tỷ': '2 đến 4 tỷ',
    'mua 3-4 tỷ': '2 đến 4 tỷ',
    'mua 4 tỷ rưỡi': '4 đến 7 tỷ',
    'mua 3 tỷ 2 phòng ngủ': '2 đến 4 tỷ',
    'mua 4 tỷ 2 phòng': '2 đến 4 tỷ',
    'mua 10 tỷ': 'Trên 7 tỷ',
    'mua tầm 4 tỷ 7, 3 phòng': '4 đến 7 tỷ',
    'mua tầm 4 tỷ 7.': '4 đến 7 tỷ',
    'mua đất 800 triệu': 'Dưới 2 tỷ',
    'thuê 12 triệu': '10 đến 20 triệu',
    'mua nhà': '',
  };
  for (const [text, budget] of Object.entries(cases)) expect(read(text).budget, text).toBe(budget);
});

test('Quận 1 is not found inside Quận 10', () => {
  expect(read('nhà quận 10').area).toBe('Quận 10');
  expect(read('nhà quận 1').area).toBe('Quận 1');
});

test('a yes to being called is never made up', () => {
  expect(read('Đừng gọi nha, nhắn zalo thôi').consentChannel).toBe('Zalo');
  expect(read('không cần gọi cho chị').consentChannel).toBe('');
  expect(read('Cần mua nhà, số em 0900000123').consentChannel).toBe('');
});

test('the number is not repeated in the note, and a long message is cut', () => {
  expect(read('Số 0900 000 123 nha').note).toBe('Số nha');
  expect(read('a'.repeat(900)).note).toHaveLength(300);
  expect(read('').phone).toBe('');
});
