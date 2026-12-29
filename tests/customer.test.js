import { expect, test } from 'vitest';
import { calendarFile, calendarTime, familyMessage } from '../src/modules/customer/calendar.js';
import { buyingCosts, monthlyPayment } from '../src/modules/customer/rules.js';

test('money is worked out right', () => {
  expect(monthlyPayment(2100, 20, 9)).toBeCloseTo(18.89, 2);
  expect(monthlyPayment(1200, 10, 0)).toBe(10);
  expect(monthlyPayment(0, 20, 9)).toBe(0);
  expect(buyingCosts(3600).registration).toBeCloseTo(18);
  expect(buyingCosts(3600).notary).toBeCloseTo(2.5);
  expect(() => buyingCosts(2000)).toThrow(RangeError);
});

test('the calendar gets the time in Vietnam and a reminder one hour before', () => {
  expect(calendarTime('2027-01-02T09:30')).toBe('20270102T023000Z');
  expect(calendarTime('2027-01-02T06:00')).toBe('20270101T230000Z');
  expect(calendarTime('2027-01-02T09:45', 30)).toBe('20270102T031500Z');
  const file = calendarFile({ title: 'Xem nhà', place: 'Kiệt 12, Hoa Sen', startsAt: '2027-01-02T09:30' });
  expect(file).toContain('LOCATION:Kiệt 12\\, Hoa Sen\r\n');
  expect(file).toContain('TRIGGER:-PT1H');
});

test('the message to the family has the time and the place, and no link', () => {
  const message = familyMessage({ title: 'Lịch xem nhà', time: 'Thứ Bảy, 9:30', date: '02/01', place: 'Gặp ở đầu kiệt 12 Hoa Sen' });
  expect(message).toBe('Lịch xem nhà: Thứ Bảy, 9:30, ngày 02/01. Gặp ở đầu kiệt 12 Hoa Sen.');
});
