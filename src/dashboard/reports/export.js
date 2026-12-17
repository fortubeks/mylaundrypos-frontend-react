export function groupCollections(rows = [], banks = false) {
  const sums = new Map();
  for (const row of rows) {
    if (banks && row.method !== "Bank transfer") continue;
    const key = banks ? row.bank_label || "Unassigned account" : row.method;
    sums.set(key, (sums.get(key) || 0) + Math.round(Number(row.total) * 100));
  }
  return [...sums]
    .map(([key, cents]) => [key, cents / 100])
    .sort((a, b) => b[1] - a[1]);
}

export function reportRows(summary, period, services, orders) {
  const cur = summary.current;
  const methods = groupCollections(summary.collections);
  const banks = groupCollections(summary.collections, true);
  return [
    [summary.business || "Business report", period],
    ["Sales and orders", "Value"],
    ["Laundry revenue", Number(cur.laundry_revenue)],
    ["Retail revenue", Number(cur.retail_revenue)],
    ["Total revenue", Number(cur.total_revenue)],
    ["Orders", cur.total_orders],
    ["New customers", cur.total_customers],
    [
      "Average laundry order",
      cur.total_orders ? Number(cur.laundry_revenue) / cur.total_orders : 0,
    ],
    ["Payment methods", "Collected (NGN)"],
    ...methods,
    ["Total collected", methods.reduce((sum, [, amount]) => sum + amount, 0)],
    ["Bank collections", "Collected (NGN)"],
    ...banks,
    ["Total transfers", banks.reduce((sum, [, amount]) => sum + amount, 0)],
    ["Order status", "Count"],
    ...["pending", "processing", "ready", "delivered"].map((status) => [
      status,
      orders.filter((o) => o.status === status).length,
    ]),
    ["Top services", "Revenue (NGN)"],
    ...services.map((s) => [s.name, s.revenue]),
  ];
}

export async function exportExcel(rows) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Report");
  sheet.columns = [{ width: 60 }, { width: 32 }];
  for (const row of rows) {
    const line = sheet.addRow(row);
    line.alignment = { wrapText: true };
    if (typeof row[1] === "string") {
      line.font = { bold: true, color: { argb: "FFFFFFFF" } };
      line.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF145C91" },
      };
    } else line.getCell(2).numFmt = "#,##0.00";
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([await workbook.xlsx.writeBuffer()], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  link.download = "laundry-report.xlsx";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function printReport(rows) {
  const popup = window.open("", "_blank");
  if (!popup) throw new Error("Allow popups to print the report.");
  const doc = popup.document;
  doc.title = "Laundry report";
  const style = doc.createElement("style");
  style.textContent =
    "body{font:14px Arial;color:#111}table{width:100%;border-collapse:collapse}td,th{padding:8px;text-align:left;border-bottom:1px solid #ddd;overflow-wrap:anywhere}th{font-size:16px;border-top:2px solid #222}tr>*:last-child{text-align:right}tr{break-inside:avoid}";
  doc.head.append(style);
  const table = doc.createElement("table");
  doc.body.append(table);
  for (const row of rows) {
    const tr = table.insertRow();
    for (const value of row) {
      const cell = doc.createElement(typeof row[1] === "string" ? "th" : "td");
      cell.textContent =
        typeof value === "number"
          ? value.toLocaleString("en-NG", { maximumFractionDigits: 2 })
          : value;
      tr.append(cell);
    }
  }
  popup.focus();
  popup.print();
}
