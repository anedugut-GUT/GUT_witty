/* An agent who signed in gets their own customers, and of customers who moved on after a deposit only the money.
   These two kinds are kept apart from the start, so a customer of somebody else can never be shown, changed or sent. */

/** { customers, moved }: the agent's own rows, and the rows about money. Without an agent the whole book is theirs to see. */
export const ownPart = (rows, agent, carerCell) => ({
  customers: agent ? rows.filter(({ cells }) => cells[carerCell] === agent) : rows,
  moved: agent ? rows.filter(({ cells }) => cells[carerCell] !== agent) : [],
});

/* Where a row names its customer: the id of the row, the customer of a care entry, the customer of a task. */
const CUSTOMER_CELL = { customers: 0, care: 2, tasks: 6 };
const TASK_TYPE_CELL = 2;
const TASK_TEXT_CELL = 5;

/** True when this row is about the customer. A new line of what happened has no id of the customer, only the name in its words. */
export function isAbout({ table, cells }, { id, name }, isNew = false) {
  if (table in CUSTOMER_CELL && cells[CUSTOMER_CELL[table]] === id) return true;
  return (
    table === 'tasks' && isNew && Boolean(name) && cells[TASK_TYPE_CELL] === 'Vừa xảy ra' && String(cells[TASK_TEXT_CELL]).includes(name)
  );
}
