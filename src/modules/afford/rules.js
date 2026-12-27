/* What price of home someone can reach, from their own money and what they can pay each month. Money is in million dong. */
import { buyingCosts, monthlyPayment } from '../customer/rules.js';

export const LOAN_SHARE = 0.7; // a bank lends at most this part of the price
export const RESERVE_MONTHS = 6;
const PRICE_STEP = 10; // the answer is rounded down to 10 million, never up

/* buyingCosts() only knows homes from 3 to 5 billion. Outside that: the same registration fee, and the other steps of the same notary
   fee table (circular 257/2016/TT-BTC). */
export function feesFor(price) {
  if (price >= 3000 && price <= 5000) {
    const { registration, notary } = buyingCosts(price);
    return { registration, notary };
  }
  const registration = price * 0.005;
  if (price < 1000) return { registration, notary: Math.max(0.1, price * 0.001) };
  if (price < 3000) return { registration, notary: 1 + (price - 1000) * 0.0006 };
  if (price <= 10_000) return { registration, notary: 3.2 + (price - 5000) * 0.0004 };
  return { registration, notary: 5.2 + (price - 10_000) * 0.0003 };
}

const totalFor = (price) => {
  const { registration, notary } = feesFor(price);
  return price + registration + notary;
};

/* The most a bank could lend for this monthly payment. The payment grows in step with the loan, so one division is enough. */
export const loanFor = (monthly, years, yearlyRate) => monthly / monthlyPayment(1, years, yearlyRate);

/* The highest price where own money + loan still covers price + fees. The missing amount only grows with the price, so halve until found. */
export function findAffordable({ own, monthly, years, rate }) {
  const mostLoan = loanFor(monthly, years, rate);
  const isWithin = (price) => totalFor(price) <= own + Math.min(mostLoan, price * LOAN_SHARE);
  let [low, high] = [0, own + mostLoan];
  for (let turn = 0; turn < 60; turn += 1) {
    const middle = (low + high) / 2;
    if (isWithin(middle)) low = middle;
    else high = middle;
  }
  const price = Math.floor(low / PRICE_STEP) * PRICE_STEP;
  const { registration, notary } = feesFor(price);
  const loan = Math.max(0, price + registration + notary - own);
  const payment = monthlyPayment(loan, years, rate);
  return {
    price,
    registration,
    notary,
    loan,
    ownUsed: price + registration + notary - loan,
    payment,
    reserve: payment * RESERVE_MONTHS,
    isAtLoanLimit: mostLoan > low * LOAN_SHARE,
  };
}
