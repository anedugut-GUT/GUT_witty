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

/* The advice about the deposit follows the papers. Nobody types it. */
export function depositAdvice(papers) {
  const doneCount = papers.filter((paper) => paper.status === 'done').length;
  const missing = papers.filter((paper) => paper.status !== 'done').map((paper) => paper.name.toLowerCase());
  return missing.length
    ? {
        isReady: false,
        text: 'Chưa nên đặt cọc',
        detail: `Đã kiểm ${doneCount} trên ${papers.length} giấy. Còn chờ ${missing.join(', ')}.`,
      }
    : { isReady: true, text: 'Đủ giấy để đặt cọc', detail: `Đã kiểm đủ ${papers.length} giấy.` };
}

export const formatMoney = (millions) =>
  millions >= 1000
    ? `${(millions / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`
    : `${millions.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu`;
