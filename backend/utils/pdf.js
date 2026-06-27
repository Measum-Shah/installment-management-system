import puppeteer from "puppeteer";

let browserInstance = null;

async function getBrowser() {
  if (!browserInstance) {
    browserInstance = await puppeteer.launch({
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });
  }
  return browserInstance;
}

function formatCurrency(amount) {
  return `PKR ${Number(amount || 0).toLocaleString()}`;
}

function receiptHtml(receipt) {
  const customer = receipt.customer || {};
  const account = receipt.account || {};
  const payment = receipt.payment || {};

  const lateFeeHtml = receipt.lateFeeApplied > 0
    ? `<div><div class="label" style="color: #d93025;">Late Fee Applied</div><div class="value" style="color: #d93025;">+ ${formatCurrency(receipt.lateFeeApplied)}</div></div>`
    : "";

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Arial, sans-serif; color: #111; width: 72mm; padding: 4px 6px; font-size: 11px; }
    .header { text-align: center; border-bottom: 1px solid #1a3a5c; padding-bottom: 8px; margin-bottom: 10px; }
    .logo { font-size: 16px; font-weight: bold; color: #1a3a5c; }
    .grid { display: grid; grid-template-columns: 1fr; gap: 4px; margin-bottom: 10px; }
    .label { color: #666; font-size: 9px; text-transform: uppercase; }
    .value { font-size: 11px; font-weight: 600; word-break: break-word; }
    .amount-box { background: #f3f6fa; border: 1px solid #d7e2ef; padding: 8px; border-radius: 4px; margin: 12px 0; }
    .barcode { margin-top: 14px; text-align: center; font-family: monospace; letter-spacing: 2px; border-top: 1px dashed #999; padding-top: 10px; font-size: 11px; }
    .footer { margin-top: 14px; font-size: 9px; color: #666; text-align: center; }
  </style>
</head>
<body>
  <div class="header">
    <div class="logo">IMS Store</div>
    <div>Installment Payment Receipt</div>
  </div>

  <div class="grid">
    <div><div class="label">Receipt No</div><div class="value">${receipt.receiptNumber}</div></div>
    <div><div class="label">Date</div><div class="value">${new Date(receipt.printedAt).toLocaleString()}</div></div>
    <div><div class="label">Customer</div><div class="value">${customer.fullName || ""}</div></div>
    <div><div class="label">Customer ID</div><div class="value">${customer.customerId || ""}</div></div>
    <div><div class="label">Account</div><div class="value">${account.accountNumber || ""}</div></div>
    <div><div class="label">Product</div><div class="value">${receipt.productName || ""}</div></div>
    <div><div class="label">Payment ID</div><div class="value">${payment.paymentId || ""}</div></div>
    <div><div class="label">Installment #</div><div class="value">${payment.installmentNumber || ""}</div></div>
    <div><div class="label">Collected By</div><div class="value">${receipt.employeeName || ""}</div></div>
  </div>

  <div class="amount-box">
    <div class="grid">
      <div><div class="label">Payment Amount</div><div class="value">${formatCurrency(receipt.paymentAmount)}</div></div>
      ${lateFeeHtml}
      <div><div class="label">Previous Balance (Incl. Fee)</div><div class="value">${formatCurrency(receipt.previousBalance)}</div></div>
      <div><div class="label">Current Balance</div><div class="value">${formatCurrency(receipt.currentBalance)}</div></div>
      <div><div class="label">Total Paid</div><div class="value">${formatCurrency(receipt.totalPaid)}</div></div>
      <div><div class="label">Remaining Balance</div><div class="value">${formatCurrency(receipt.remainingBalance)}</div></div>
    </div>
  </div>

  <div class="barcode">|||| ${receipt.receiptNumber} ||||</div>
  <div class="footer">Thank you for your payment. Please keep this receipt for your records.</div>
</body>
</html>`;
}

export async function generateReceiptPdf(receipt) {
  const browser = await getBrowser();
  let page;
  try {
    page = await browser.newPage();
    await page.setContent(receiptHtml(receipt), { waitUntil: "networkidle0" });
    return await page.pdf({
      width: "80mm",
      height: "200mm",
      printBackground: true,
      margin: { top: "4mm", bottom: "4mm", left: "3mm", right: "3mm" },
    });
  } finally {
    if (page) await page.close();
  }
}

export async function generateMonthlyReportPdf({ month, totalRevenue, payments }) {
  const rows = payments
    .map(
      (p) => `<tr>
        <td>${new Date(p.paymentDate).toLocaleDateString()}</td>
        <td>${p.customer?.fullName || ""}</td>
        <td>${p.account?.accountNumber || ""}</td>
        <td>${formatCurrency(p.amount)}</td>
      </tr>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8" />
<style>
  body { font-family: Arial, sans-serif; padding: 24px; }
  h1 { color: #1a3a5c; }
  table { width: 100%; border-collapse: collapse; margin-top: 20px; }
  th, td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 12px; }
  th { background: #1a3a5c; color: white; }
</style></head><body>
  <h1>Monthly Report - ${month}</h1>
  <p><strong>Total Revenue:</strong> ${formatCurrency(totalRevenue)}</p>
  <p><strong>Total Payments:</strong> ${payments.length}</p>
  <table>
    <thead><tr><th>Date</th><th>Customer</th><th>Account</th><th>Amount</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
</body></html>`;

  const browser = await getBrowser();
  let page;
  try {
    page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    return await page.pdf({ format: "A4", printBackground: true });
  } finally {
    if (page) await page.close();
  }
}