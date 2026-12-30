/* Is this app worth opening? Five numbers from the book itself, each with a bar that was set before anybody saw a number.
   They judge the app, never one agent: no name stands here. Too few customers means "not enough to say", not "bad". */

const DAY = 864e5;
const PERIOD = 30;
/** Fewer than this say nothing: one customer more or less would turn the answer around. */
export const ENOUGH = 20;
/** Set on 30/12/2026, before the trial. Moving a bar after seeing the number is fooling oneself. */
export const BARS = { cameByThemselves: 30, calledInADay: 90, hasNextStep: 95, stayed: 80, agentsUsingIt: 60 };

const CAME_BY_THEMSELVES = /^Khách tự bấm: để lại số/;
const isTalk = (entry) => entry.channel !== 'Tự động' && entry.channel !== 'Bàn giao';
const share = (part, all) => (all.length ? Math.round((part.length / all.length) * 100) : 0);

/** { id, percent, count, bar, isEnough, isGood }, in the order a customer meets them. */
export function measure(book) {
  const today = +book.TODAY;
  const since = (days) => today - days * DAY;
  const startOf = (customer) => +(customer.hist[0]?.date ?? 0);
  const isFree = (customer) => !book.wantsNoContact(customer) && !book.askedToDelete(customer);
  const recent = book.CUSTOMERS.filter((customer) => startOf(customer) >= since(PERIOD));
  // Whoever came today still has the day ahead.
  const due = recent.filter((customer) => startOf(customer) < today && isFree(customer));
  const calledInADay = due.filter((customer) => customer.hist.some((entry) => isTalk(entry) && entry.date - startOf(customer) <= DAY));
  const active = book.CUSTOMERS.filter((customer) => book.isActive(customer) && isFree(customer));
  const hasNextStep = active.filter((customer) => customer.callbackAt && +new Date(customer.callbackAt) >= today);
  const isLeft = (name) => Boolean(book.STAFF_BY_NAME[name]?.leftOn);
  const leftBehind = book.CUSTOMERS.filter((customer) => isLeft(customer.carer) || (customer.previousAgents ?? []).some(isLeft));
  const stayed = leftBehind.filter((customer) => {
    const moved = customer.hist.findLastIndex((entry) => entry.channel === 'Bàn giao');
    return !isLeft(customer.carer) && customer.hist.slice(moved + 1).some(isTalk);
  });
  const staff = book.activeStaff();
  const using = staff.filter(({ name }) =>
    book.CUSTOMERS.some((customer) => customer.hist.some((entry) => entry.who === name && isTalk(entry) && +entry.date >= since(7))),
  );
  const results = {
    cameByThemselves: [
      recent.filter((customer) => customer.hist.some((entry) => CAME_BY_THEMSELVES.test(entry.note ?? ''))),
      recent,
      ENOUGH,
    ],
    calledInADay: [calledInADay, due, ENOUGH],
    hasNextStep: [hasNextStep, active, ENOUGH],
    stayed: [stayed, leftBehind, 5],
    agentsUsingIt: [using, staff, 5],
  };
  return Object.entries(results).map(([id, [part, all, enough]]) => {
    const percent = share(part, all);
    return { id, percent, count: all.length, enough, bar: BARS[id], isEnough: all.length >= enough, isGood: percent >= BARS[id] };
  });
}

/** One thing to mend first: the number furthest below its bar. Nothing when all are good or too few. */
export const mendFirst = (measures) =>
  measures.filter(({ isEnough, isGood }) => isEnough && !isGood).sort((one, other) => one.percent / one.bar - other.percent / other.bar)[0];
