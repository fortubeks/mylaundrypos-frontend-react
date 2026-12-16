// Shared by order and booking printouts, including the booking PDF export.
export const receiptPrintStyles = `
  .receipt {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 13px;
    font-weight: 700;
    line-height: 1.4;
    color: #000;
    overflow-wrap: anywhere;
  }
  .receipt * { color: #000 !important; font-weight: 700; }
  .receipt .header h1 { font-size: 24px; }
  .receipt .header p,
  .receipt .section,
  .receipt .order-info,
  .receipt .customer-info,
  .receipt table,
  .receipt .notes-box,
  .receipt .footer { font-size: 13px; }
  .receipt .section-title,
  .receipt .badge { font-size: 12px; }
  .receipt .total-row,
  .receipt .summary-row.total { font-size: 16px; font-weight: 700; }
  .receipt .header,
  .receipt th,
  .receipt td,
  .receipt .total-row,
  .receipt .summary,
  .receipt .notes-box,
  .receipt .footer { border-color: #000; }
  .receipt thead,
  .receipt .badge,
  .receipt .notes-box { background: #fff; }
  @media print {
    body { padding: 0; background: #fff; }
    .receipt {
      width: 100%;
      max-width: 600px;
      margin: 0 auto;
      padding: 0;
      border: none;
      box-shadow: none;
    }
    .no-print { display: none; }
  }
`;
