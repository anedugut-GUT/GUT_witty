/* Lets the server send only the rows that changed, instead of the whole book every 30 seconds.
   The server starts it: an answer with data.cursor means "ask me next time for what came after this".
   Without a cursor everything works as before, so the website can go live first.

   What the server does:
   - GET /book?since=<cursor>, or { since } next to the rows of a POST.
   - Answers { partial: true, data: { today, cursor, customers: [...], ... } } with only the rows that changed after the cursor.
     A table without changes may be left out. Undone rows come along with version -1.
   - When it cannot tell (an old cursor, or a row was removed), it answers with the whole book, without partial. */
const copyRow = ({ cells, version }) => ({ cells: cells.slice(), version });

export function createPartialAnswers(tables) {
  let cursor = '';
  let rows = {}; // by table, a Map from the id of a row to that row, as the server last sent it

  return {
    /** What to send along, or nothing when the server never gave a cursor. */
    get since() {
      return cursor;
    },
    /** Turns an answer into a whole book. The rows are copies, because merging changes them in place. */
    complete(answer) {
      const { data } = answer;
      if (!data || (!data.cursor && !answer.partial)) {
        // An older server, or an answer about something else. Ask for everything next time.
        if (data) cursor = '';
        return data;
      }
      if (!answer.partial) rows = {};
      for (const table of tables) {
        rows[table] ??= new Map();
        for (const row of data[table] ?? []) rows[table].set(row.cells[0], copyRow(row));
      }
      cursor = data.cursor;
      return { ...data, ...Object.fromEntries(tables.map((table) => [table, [...rows[table].values()].map(copyRow)])) };
    },
  };
}
