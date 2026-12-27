/* How money is shown, and the loan the customer plays with on the screen. Money is in million dong.
   Fees, totals, free times and the advice about the deposit are worked out only on the server (src/customer-rules.js there). */

/* Every month the same amount: interest on what is left, plus a part of the loan. */
export function monthlyPayment(loan, years, yearlyRate) {
  const months = years * 12;
  const monthlyRate = yearlyRate / 100 / 12;
  if (!loan) return 0;
  if (!monthlyRate) return loan / months;
  return (loan * monthlyRate) / (1 - (1 + monthlyRate) ** -months);
}

/** Never rounded further than the book keeps it: a button must send exactly the price it shows. */
export const formatMoney = (millions) =>
  millions >= 1000
    ? `${(millions / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 3 })} tỷ`
    : `${millions.toLocaleString('vi-VN', { maximumFractionDigits: 3 })} triệu`;
