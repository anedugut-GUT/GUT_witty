import { book } from '../state.js';

var ESTIMATE = '<span class="estimate">Tạm tính</span>';

/* Where the money of one customer stands: deposit, signed, money in at the company, paid to the agent. */
function moneySteps(c) {
  var at = book.moneyStepOf(c);
  return (
    '<ol class="money-steps" aria-label="Tiền hoa hồng đang ở bước nào">' +
    book.MONEY_STEPS.map(function (name, i) {
      return (
        '<li class="' +
        (i <= at ? 'done' : i === at + 1 ? 'next' : '') +
        '"' +
        (i === at ? ' aria-current="step"' : '') +
        '>' +
        name +
        '</li>'
      );
    }).join('') +
    '</ol>'
  );
}

export { moneySteps, ESTIMATE };
