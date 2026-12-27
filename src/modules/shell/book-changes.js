/* An open page asks the server only for the rows that changed since the revision it holds. Here they go on top of the rows it has. */
export const TABLES = ['customers', 'care', 'homes', 'tasks', 'commission', 'staff'];

/** A new book from the one this page holds. The rows that did not change are the very same objects, so nobody may write in them.
    Changed rows keep their place, new ones come at the end, as on the server. */
export function applyChanges(held, changes) {
  const next = { ...held, today: changes.today, revision: changes.revision };
  for (const table of TABLES) {
    if (!changes[table].length) continue;
    const byId = new Map(changes[table].map((row) => [row.cells[0], row]));
    const rows = held[table].map((row) => {
      const changed = byId.get(row.cells[0]);
      if (changed) byId.delete(row.cells[0]);
      return changed ?? row;
    });
    next[table] = [...rows, ...byId.values()];
  }
  return next;
}

/** The rows that differ from the ones this page holds: { table, row }. Rows that are the same object are not looked into. */
export function listNewRows(held, answer) {
  return TABLES.flatMap((table) => {
    if (answer[table] === held[table]) return [];
    const objects = new Set(held[table]);
    const others = answer[table].filter((row) => !objects.has(row));
    if (!others.length) return [];
    const known = new Set(held[table].map((row) => JSON.stringify(row)));
    return others.filter((row) => !known.has(JSON.stringify(row))).map((row) => ({ table, row }));
  });
}
