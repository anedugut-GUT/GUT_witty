/* What the system can work out by itself, so the customer does not have to ask a person. Money is in million dong. */

/* Every month the same amount: interest on what is left, plus a part of the loan. */
export function monthlyPayment(loan, years, yearlyRate) {
  const months = years * 12;
  const monthlyRate = yearlyRate / 100 / 12;
  if (!loan) return 0;
  if (!monthlyRate) return loan / months;
  return (loan * monthlyRate) / (1 - (1 + monthlyRate) ** -months);
}

/* Registration fee 0.5% of the price. Notary fee for contracts from 3 to 5 billion: 2.2 million plus 0.05% of the part above 3 billion. */
export function buyingCosts(price) {
  if (price < 3000 || price > 5000) throw new RangeError('The notary fee here is only right for homes from 3 to 5 billion');
  const registration = price * 0.005;
  const notary = 2.2 + (price - 3000) * 0.0005;
  return { registration, notary, total: price + registration + notary };
}

export const formatMoney = (millions) =>
  millions >= 1000
    ? `${(millions / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`
    : `${millions.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu`;

/** Never rounded further than the book keeps it: a button must send exactly the price it shows. */
export const exactMoney = (millions) =>
  millions >= 1000
    ? `${(millions / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 3 })} tỷ`
    : `${millions.toLocaleString('vi-VN', { maximumFractionDigits: 3 })} triệu`;

/** A price somebody offers or accepts, to the last thousand dong: 3,2995 billion must never read as 3,3. */
export const exactPrice = (millions) =>
  millions >= 1000 ? `${(millions / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 6 })} tỷ` : exactMoney(millions);
