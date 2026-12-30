/* Papers of a home. The customer reads the same answer on their own link: the server follows the same rule in src/customer-rules.js. */

/** Papers that still keep the customer from a safe deposit. isProblem: checked, and something is wrong. */
export const openPapers = (home) =>
  [
    { name: 'Sổ hồng', isDone: home.papersSeen === 'Có' },
    ...(home.line === 'MB'
      ? [
          { name: 'Quy hoạch', isDone: home.planningStatus === 'Không vướng', isProblem: home.planningStatus === 'Vướng quy hoạch' },
          { name: 'Thế chấp', isDone: isMortgageClear(home), isProblem: home.mortgage === 'Đang thế chấp' },
        ]
      : []),
  ].filter(({ isDone }) => !isDone);
export const missingPapers = (home) => openPapers(home).map(({ name }) => name);

export function isMortgageClear(home) {
  return home.line !== 'MB' || /^(Không|Đã giải chấp)$/.test(home.mortgage || '');
}
