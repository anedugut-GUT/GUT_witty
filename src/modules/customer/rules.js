/* What the system can work out by itself, so the customer does not have to ask a person. Money is in million dong. */

/* Every month the same amount: interest on what is left, plus a part of the loan. */
export function monthlyPayment(loan, years, yearlyRate) {
  const months = years * 12;
  const monthlyRate = yearlyRate / 100 / 12;
  if (!loan) return 0;
  if (!monthlyRate) return loan / months;
  return (loan * monthlyRate) / (1 - (1 + monthlyRate) ** -months);
}

/* The next two are only for the sample. A real link shows what the server worked out (src/customer-rules.js there). */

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

/** Never rounded further than the book keeps it: a button must send exactly the price it shows. */
export const exactMoney = (millions) =>
  millions >= 1000
    ? `${(millions / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 3 })} tỷ`
    : `${millions.toLocaleString('vi-VN', { maximumFractionDigits: 3 })} triệu`;

/* People write a price in many ways: "3,45", "3 tỷ 4", "3450", "3.450 triệu". The answer is in million dong, or null when it is unclear
   or too far from the asked price to be meant. */
export function readOffer(text, askedPrice) {
  const words = text.toLowerCase().replace(/\s+/g, ' ').trim();
  const spoken = /^(\d+) ?tỷ ?(\d{1,2})$/.exec(words);
  const plain = /^([\d.,]+) ?(tỷ|triệu|tr)?$/.exec(words);
  let millions = null;
  if (spoken) millions = Number(`${spoken[1]}.${spoken[2]}`) * 1000;
  else if (plain) {
    const number = Number(plain[1].replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
    millions = plain[2]?.startsWith('tr') || (!plain[2] && number >= 100) ? number : number * 1000;
  }
  if (!millions) return null;
  const rounded = Math.round(millions / 10) * 10;
  return rounded >= askedPrice * 0.5 && rounded <= askedPrice * 1.2 ? rounded : null;
}
