// Converts a Turso result into plain objects: [{ id: 1, name: 'Men' }, ...]
function plain(result) {
  return result.rows.map((row) =>
    Object.fromEntries(result.columns.map((col, i) => [col, row[i]]))
  );
}

// Returns the first row, or undefined if there are none
function one(result) {
  return plain(result)[0];
}

module.exports = { plain, one };