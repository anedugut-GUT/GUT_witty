/* One refused row must never cost the rest. The server refuses a whole save and does not say which row it was,
   so the rows are sent again in parts that belong together. The part that is refused is set aside, as little of it as possible. */

const lines = (text) => String(text).split('\n').filter(Boolean);
const CLOSING_LINE = /\| (?:Khách ký, căn đã chốt|Chủ nhà ký, giao công ty quản lý|Khách trả giá: .*)$/;
const LOCKED_RATE_NOTE = /^Mức hoa hồng khi ký: /;
const FEED = 'Vừa xảy ra';

/** "Anh Ban" does not name "Anh Ba". */
const names = (text, name) =>
  text
    .split(name)
    .slice(1)
    .some((rest) => !/^\p{L}/u.test(rest));

/** fields: the names of the cells of each table. depositNames: how the book writes a deposit and a signature.
    getSaved: the cells last saved of a row, or undefined for a new one. */
export function refusedRows({ fields, depositNames, getSaved }) {
  const cellAt = (table, field) => fields[table].indexOf(field);
  const read = ({ table, cells }, field) => String(cells[cellAt(table, field)] ?? '');
  const signalsOf = (row) => read(row, 'signals').split(', ').filter(Boolean);
  const isNew = (row) => !getSaved(row.table, row.cells[0]);
  const hasDeposit = (row) => row.table === 'care' && !row.undo && signalsOf(row).some((name) => depositNames.includes(name));
  const customerIdOf = (row) =>
    row.table === 'customers' ? row.cells[0] : row.table === 'care' || row.table === 'tasks' ? read(row, 'customerId') : '';

  /** Rows in parts the server can take or refuse on their own, in the order they have to go. A deposit goes with its home. */
  function splitRows(changed) {
    const customers = new Map();
    const homes = [];
    const others = [];
    for (const row of changed) {
      const id = customerIdOf(row);
      if (id) customers.set(id, [...(customers.get(id) ?? []), row]);
      else if (row.table === 'homes') homes.push(row);
      else others.push(row);
    }
    const alone = [];
    for (const home of homes) {
      const buyer = [...customers.values()].find(
        (rows) => rows.some(hasDeposit) && rows.some((row) => row.table === 'customers' && read(row, 'homeId') === home.cells[0]),
      );
      if (buyer) buyer.push(home);
      else alone.push([home]);
    }
    const parts = [...customers.values()].sort((a, b) => b.some((row) => row.undo) - a.some((row) => row.undo));
    const tasks = others.filter((row) => row.table === 'tasks');
    const single = others.filter((row) => row.table !== 'tasks').map((row) => [row]);
    return [...alone, ...parts, ...single, ...(tasks.length ? [tasks] : [])];
  }

  const putBack = (row, names) => {
    const before = getSaved(row.table, row.cells[0]);
    const cells = row.cells.slice();
    for (const name of names) cells[cellAt(row.table, name)] = before?.[cellAt(row.table, name)] ?? '';
    return { ...row, cells };
  };

  /** The words of the talk stay. Only the deposit and what followed from it go. */
  function withoutDeposit(row, customerId, homeId) {
    if (row.table === 'care' && read(row, 'customerId') === customerId && isNew(row)) {
      if (LOCKED_RATE_NOTE.test(read(row, 'note'))) return null;
      const cells = row.cells.slice();
      cells[cellAt('care', 'signals')] = signalsOf(row)
        .filter((name) => !depositNames.includes(name))
        .join(', ');
      return { ...row, cells };
    }
    if (row.table === 'customers' && row.cells[0] === customerId) return putBack(row, ['stage', 'price', 'agreedPrice', 'finalSplit']);
    const before = row.table === 'homes' && row.cells[0] === homeId && getSaved('homes', homeId);
    if (!before) return row;
    const at = cellAt('homes', 'history');
    const known = lines(before[at]).length;
    const kept = lines(row.cells[at]).filter((line, i) => i < known || !CLOSING_LINE.test(line));
    const home = kept.length < lines(row.cells[at]).length ? putBack(row, ['step']) : { ...row, cells: row.cells.slice() };
    home.cells[at] = kept.join('\n');
    return home;
  }

  /** Takes the refused part out of everything that changed. Returns the rows to keep, and which part it was, in words for the agent. */
  function setAside(part, changed) {
    const customerId = customerIdOf(part[0]);
    const customerRow = part.find((row) => row.table === 'customers');
    const name = read(customerRow ?? { table: 'customers', cells: getSaved('customers', customerId) ?? [] }, 'name');
    const isFeedAbout = (row) => row.table === 'tasks' && read(row, 'type') === FEED && name && names(read(row, 'text'), name);
    const isAbout = (row) => customerIdOf(row) === customerId || isFeedAbout(row);

    if (customerId && part.some(hasDeposit)) {
      const homeId = customerRow && read(customerRow, 'homeId');
      const kept = changed.filter((row) => !isFeedAbout(row)).map((row) => withoutDeposit(row, customerId, homeId));
      return { kept: kept.filter(Boolean), what: `cọc hoặc ký của ${name}. Lời khách nói vẫn giữ` };
    }
    // Known customer: what was written about the talk does not depend on the change to the customer.
    if (customerRow && !isNew(customerRow) && part.length > 1)
      return {
        kept: changed.filter((row) => row.table !== 'customers' || row.cells[0] !== customerId),
        what: `phần vừa sửa ở hồ sơ ${name}`,
      };

    const refused = new Set(part.map((row) => `${row.table}|${row.cells[0]}`));
    const isGone = (row) => refused.has(`${row.table}|${row.cells[0]}`) || (customerRow && isNew(customerRow) && isAbout(row));
    const kept = changed.filter((row) => !isGone(row));
    if (!customerId) return { kept, what: part[0].table === 'homes' ? `phần vừa sửa ở căn ${read(part[0], 'name')}` : 'một thông báo' };
    const words = part.filter((row) => row.table === 'care' && read(row, 'said')).map((row) => `“${read(row, 'said')}”`);
    const written = words.length ? ` Bạn đã ghi: ${words.join(' ')}` : '';
    if (customerRow && isNew(customerRow)) return { kept, what: `khách mới ${name}, số ${read(customerRow, 'phone')}.${written}` };
    return { kept, what: `lần ghi của ${name}.${written}` };
  }

  return { splitRows, setAside };
}
