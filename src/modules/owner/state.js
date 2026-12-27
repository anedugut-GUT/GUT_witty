/* Values that more than one file changes. */
const ui = {
  period: 'month',
  filters: { line: '', team: '', level: '', showLeft: false, showAll: false, customerLine: '', homeLine: '', homeStep: '' },
  view: { tab: 'overview', current: 'overview', hist: [], filter: null },
  pickedCustomer: '',
  leavingReason: 'Chuyển việc',
  lastHandover: null,
  toastTimer: undefined,
  tourStep: -1,
  tourTarget: null,
};

const doneTasks = {};
export { doneTasks, ui };
