import { receiptPrintStyles } from "../../utils/receiptPrintStyles";

const escape = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );

export function printPosReceipt(checkout) {
  const popup = window.open("", "_blank", "width=800,height=800");
  if (!popup) throw new Error("Allow pop-ups to print this receipt.");
  const money = (value) =>
    `${escape(checkout.currency)} ${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  popup.document
    .write(`<!doctype html><html><head><meta charset="utf-8"><title>${escape(checkout.receipt_number)}</title>
    <style>*{box-sizing:border-box}body{padding:20px}.receipt{max-width:600px;margin:auto;padding:20px}.header{text-align:center;border-bottom:2px solid;padding-bottom:12px}table{width:100%;border-collapse:collapse;margin:20px 0}th,td{padding:8px 3px;border-bottom:1px solid;text-align:left}.right{text-align:right}.row{display:flex;justify-content:space-between;gap:12px;margin:8px 0}.total-row{border-top:2px solid;padding-top:10px}.footer{text-align:center;border-top:1px solid;margin-top:20px;padding-top:10px}.no-print{text-align:center;margin-top:20px}${receiptPrintStyles}</style>
    </head><body><div class="receipt"><div class="header"><h1>${escape(checkout.business_name)}</h1><p>${escape(checkout.business_address)}</p><p>${escape(checkout.business_phone)}</p><p>${escape(checkout.receipt_number)} · ${escape(new Date(checkout.created_at).toLocaleString())}</p></div>
    <p>Customer: ${escape(checkout.customer_name || "Walk-in customer")}</p>${checkout.customer_phone ? `<p>Phone: ${escape(checkout.customer_phone)}</p>` : ""}
    ${checkout.order_id ? `<p>Laundry order: #${escape(checkout.order_id)}${checkout.order?.due_date ? ` · Due: ${escape(checkout.order.due_date)}` : ""}</p>` : ""}
    <table><thead><tr><th>Item</th><th>Quantity</th><th class="right">Price</th><th class="right">Amount</th></tr></thead><tbody>${checkout.lines.map((line) => `<tr><td>${escape(line.name)}<br><small>${line.type === "service" ? "Laundry service" : "Retail product"}</small></td><td>${escape(Number(line.quantity))} ${escape(line.unit)}</td><td class="right">${money(line.unit_price)}</td><td class="right">${money(line.subtotal)}</td></tr>`).join("")}</tbody></table>
    <div class="row"><span>Laundry services</span><span>${money(checkout.service_total)}</span></div><div class="row"><span>Retail products</span><span>${money(checkout.retail_total)}</span></div><div class="row total-row"><span>Total</span><span>${money(checkout.total_amount)}</span></div><div class="row"><span>Paid at checkout</span><span>${money(checkout.amount_paid)}</span></div><div class="row"><span>Balance at checkout</span><span>${money(Number(checkout.total_amount) - Number(checkout.amount_paid))}</span></div><div class="row"><span>Payment method</span><span>${escape(checkout.payment_method.replaceAll("_", " "))}${checkout.bank_label ? " · " + escape(checkout.bank_label) : ""}</span></div>
    ${Number(checkout.change_given) > 0 ? `<div class="row"><span>Cash received</span><span>${money(checkout.tendered_amount)}</span></div><div class="row"><span>Change</span><span>${money(checkout.change_given)}</span></div>` : ""}
    ${checkout.notes ? `<p style="white-space:pre-wrap">${escape(checkout.notes)}</p>` : ""}
    <div class="footer"><p>Thank you for your business!</p>${checkout.order_id ? "<p>Please keep this receipt for collection or delivery.</p>" : ""}</div></div><div class="no-print"><button onclick="window.print()">Print / Save as PDF</button></div></body></html>`);
  popup.document.close();
  popup.focus();
  popup.print();
}
