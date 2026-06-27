import ExcelJS from "exceljs";

export async function generateDailyReportExcel(payments, date) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Daily Report");

  sheet.columns = [
    { header: "Payment ID", key: "paymentId", width: 15 },
    { header: "Date", key: "date", width: 20 },
    { header: "Customer", key: "customer", width: 25 },
    { header: "Account", key: "account", width: 15 },
    { header: "Product", key: "product", width: 25 },
    { header: "Amount", key: "amount", width: 15 },
    { header: "Collected By", key: "collectedBy", width: 20 },
  ];

  payments.forEach((payment) => {
    sheet.addRow({
      paymentId: payment.paymentId,
      date: new Date(payment.paymentDate).toLocaleString(),
      customer: payment.customer?.fullName || "",
      account: payment.account?.accountNumber || "",
      product: payment.account?.productName || "",
      amount: payment.amount,
      collectedBy: payment.collectedBy?.name || "",
    });
  });

  sheet.getRow(1).font = { bold: true };
  sheet.insertRow(1, [`Daily Report - ${date.toISOString().slice(0, 10)}`]);
  sheet.mergeCells("A1:G1");
  sheet.getCell("A1").font = { bold: true, size: 14 };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
