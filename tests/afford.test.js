import { expect, test } from 'vitest';
import { LOAN_SHARE, feesFor, findAffordable, loanFor } from '../src/modules/afford/rules.js';
import { buyingCosts, monthlyPayment } from '../src/modules/customer/rules.js';

const usual = { own: 1000, monthly: 15, years: 20, rate: 9 };

test('with nothing to pay each month, only the own money counts', () => {
  const { price, loan, payment, registration, notary } = findAffordable({ ...usual, monthly: 0 });
  expect(loan).toBe(0);
  expect(payment).toBe(0);
  expect(price + registration + notary).toBeLessThanOrEqual(usual.own);
  expect(price).toBe(990);
});

test('the loan stops at 70% of the price, however much could be paid each month', () => {
  const rich = findAffordable({ ...usual, monthly: 100 });
  expect(rich.isAtLoanLimit).toBe(true);
  expect(rich.loan).toBeLessThanOrEqual(rich.price * LOAN_SHARE);
  expect(findAffordable({ ...usual, monthly: 90 }).price).toBe(rich.price);
  expect(findAffordable(usual).isAtLoanLimit).toBe(false);
});

test('price and costs never exceed the money, and the loan never exceeds what the payment carries', () => {
  for (const own of [100, 450, 1000, 3000, 5000, 10_000])
    for (const monthly of [0, 1, 8, 25, 60, 100])
      for (const years of [5, 12, 25])
        for (const rate of [5, 9, 15]) {
          const result = findAffordable({ own, monthly, years, rate });
          const total = result.price + result.registration + result.notary;
          expect(result.ownUsed).toBeLessThanOrEqual(own + 1e-6);
          expect(result.ownUsed + result.loan).toBeCloseTo(total, 6);
          expect(result.loan).toBeLessThanOrEqual(result.price * LOAN_SHARE + 1e-6);
          expect(result.loan).toBeLessThanOrEqual(loanFor(monthly, years, rate) + 1e-6);
          expect(result.payment).toBeLessThanOrEqual(monthly + 1e-6);
        }
});

test('the answer is found closely: ten million more would not fit', () => {
  const { price } = findAffordable(usual);
  const next = price + 10;
  const { registration, notary } = feesFor(next);
  expect(next + registration + notary).toBeGreaterThan(usual.own + Math.min(loanFor(15, 20, 9), next * LOAN_SHARE));
});

test('more money, a bigger payment or more years never lower the price, and more interest never raises it', () => {
  const prices = (field, values) => values.map((value) => findAffordable({ ...usual, [field]: value }).price);
  const range = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, index) => from + index * step);
  for (const [field, values] of [
    ['own', range(100, 10_000, 50)],
    ['monthly', range(0, 100, 1)],
    ['years', range(5, 25, 1)],
    ['rate', range(5, 15, 0.5).reverse()],
  ]) {
    const found = prices(field, values);
    expect(found, field).toEqual([...found].sort((first, second) => first - second));
  }
});

test('the loan is what the monthly payment can carry', () => {
  expect(monthlyPayment(loanFor(15, 20, 9), 20, 9)).toBeCloseTo(15, 9);
});

test('the fees are those of buyingCosts where it works, with no jump at the steps of the table', () => {
  const { registration, notary } = buyingCosts(3600);
  expect(feesFor(3600)).toEqual({ registration, notary });
  for (const step of [100, 1000, 3000, 5000, 10_000]) expect(feesFor(step + 0.001).notary).toBeCloseTo(feesFor(step - 0.001).notary, 2);
});
