function escapeCsvCell(value) {
  if (value === null || value === undefined) return "";
  const str = value instanceof Date ? value.toISOString() : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(rows = [], columns = []) {
  if (!Array.isArray(columns) || columns.length === 0) {
    if (!rows.length) return "";
    columns = Object.keys(rows[0]).map((key) => ({ key, label: key }));
  }

  const headerLine = columns.map((col) => escapeCsvCell(col.label || col.key)).join(",");
  const bodyLines = rows.map((row) =>
    columns
      .map((col) => {
        const raw = typeof col.value === "function" ? col.value(row) : row[col.key];
        return escapeCsvCell(raw);
      })
      .join(",")
  );

  return [headerLine, ...bodyLines].join("\r\n");
}

function parseCsvLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }

  result.push(current.trim());
  return result;
}

function parseCsv(text) {
  if (!text || typeof text !== "string") return [];
  const lines = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((line) => line.trim().length > 0);

  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const cells = parseCsvLine(line);
    const obj = {};
    headers.forEach((header, idx) => {
      obj[header] = cells[idx] !== undefined ? cells[idx] : "";
    });
    return obj;
  });
}

function sendCsvResponse(res, filename, csvContent) {
  const safeName = String(filename || "report.csv").replace(/[^a-zA-Z0-9._-]/g, "_");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${safeName}"`);
  res.status(200).send(csvContent);
}

module.exports = {
  escapeCsvCell,
  toCsv,
  parseCsvLine,
  parseCsv,
  sendCsvResponse,
};
