const path = require('path');
const fs = require('fs');
const os = require('os');
const { print, getPrinters } = require('pdf-to-printer');

// ─── Settings File Path ───
const SETTINGS_FILE = path.join(__dirname, '../../print-settings.json');

// ─── Default Settings ───
const DEFAULT_SETTINGS = {
  enabled: true,
  printerName: '',        // Empty = default printer
  autoPrint: true,        // Auto-print after order creation
  paperWidth: 70,         // 70mm thermal paper
  printCustomerReceipt: true,
  printKitchenTicket: true,
  restaurantName: '🍽️ المطعم',
  restaurantPhone: '',
  restaurantAddress: '',
  footerMessage: 'شكراً لزيارتكم ❤️',
};

class PrintService {
  /**
   * Load print settings from file
   */
  getSettings() {
    try {
      if (fs.existsSync(SETTINGS_FILE)) {
        const raw = fs.readFileSync(SETTINGS_FILE, 'utf-8');
        return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      }
    } catch (err) {
      console.error('[PRINT] Error reading settings:', err.message);
    }
    return { ...DEFAULT_SETTINGS };
  }

  /**
   * Save print settings to file
   */
  saveSettings(settings) {
    const merged = { ...DEFAULT_SETTINGS, ...settings };
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(merged, null, 2), 'utf-8');
    return merged;
  }

  /**
   * Get list of available printers on the system
   */
  async getAvailablePrinters() {
    try {
      const printers = await getPrinters();
      return printers;
    } catch (err) {
      console.error('[PRINT] Error getting printers:', err.message);
      return [];
    }
  }

  /**
   * Format currency for receipt
   */
  formatCurrency(amount) {
    const num = parseFloat(amount) || 0;
    return `${num.toFixed(2)} SDG`;
  }

  /**
   * Format date for receipt
   */
  formatDate(dateStr) {
    const d = new Date(dateStr);
    const day = d.getDate().toString().padStart(2, '0');
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const year = d.getFullYear();
    const hours = d.getHours().toString().padStart(2, '0');
    const minutes = d.getMinutes().toString().padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  }

  /**
   * Build HTML for the customer receipt (full invoice)
   */
  buildCustomerReceiptHTML(order, settings) {
    const paymentLabels = { cash: 'نقداً', bankak: 'بنكك' };

    // Compact number format for table cells — no currency, no trailing .00
    const fmtNum = (n) => {
      const num = parseFloat(n) || 0;
      return num % 1 === 0 ? num.toLocaleString('en-US') : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    const itemsRows = (order.items || [])
      .map(
        (item) => `
        <tr>
          <td class="name">${item.product_name}</td>
          <td class="qty">${item.quantity}</td>
          <td class="price">${item.unit_price}</td>
          <td class="total">${item.subtotal}</td>
        </tr>`
      )
      .join('');

    const discountRow =
      parseFloat(order.discount) > 0
        ? `<div class="summary-row" style="color:#dc2626;"><span>الخصم</span><span>-${this.formatCurrency(order.discount)}</span></div>`
        : '';

    const taxRow =
      parseFloat(order.tax) > 0
        ? `<div class="summary-row"><span>الضريبة</span><span>${this.formatCurrency(order.tax)}</span></div>`
        : '';

    return `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <style>
    @page { size: ${settings.paperWidth}mm auto; margin: 2mm; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Cairo', 'Segoe UI', 'Tahoma', Arial, sans-serif;
      font-size: 12px;
      color: #000;
      width: ${settings.paperWidth - 4}mm;
      direction: rtl;
      line-height: 1.3;
    }
    .header { text-align: center; padding-bottom: 6px; border-bottom: 1px dashed #000; margin-bottom: 6px; }
    .header h2 { font-size: 16px; font-weight: 700; margin-bottom: 2px; }
    .header .subtitle { font-size: 10px; color: #666; }
    .info { font-size: 10px; color: #333; text-align: center; margin-bottom: 6px; }

    table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 6px; }
    thead th { padding: 3px 2px; font-weight: 700; font-size: 10px; border-bottom: 1px solid #000; white-space: nowrap; }
    tbody td { padding: 4px 2px; border-bottom: 1px dotted #ccc; white-space: nowrap; }
    tbody tr:last-child td { border-bottom: none; }
    .name { text-align: right; }
    .qty  { text-align: center; }
    .price{ text-align: center; }
    .total{ text-align: left; font-weight: 600; }

    .totals { border-top: 1px dashed #000; padding-top: 6px; font-size: 11px; }
    .summary-row { display: flex; justify-content: space-between; margin-bottom: 2px; }
    .grand-total { display: flex; justify-content: space-between; font-size: 14px; font-weight: 700; border-top: 1px dashed #000; padding-top: 6px; margin-top: 4px; }
    .footer { text-align: center; font-size: 10px; color: #666; border-top: 1px dashed #000; padding-top: 6px; margin-top: 6px; }
  </style>
</head>
<body>
  <div class="header">
    <h2>${settings.restaurantName}</h2>
    <div class="subtitle">فاتورة ضريبية مبسطة</div>
  </div>

  <div class="info">
    <div>طلب رقم: <strong>#${order.order_number}</strong></div>
    <div>${this.formatDate(order.created_at)}</div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="name">الصنف</th>
        <th class="qty">الكمية</th>
        <th class="price">السعر</th>
        <th class="total">المجموع</th>
      </tr>
    </thead>
    <tbody>
      ${itemsRows}
    </tbody>
  </table>

  <div class="totals">
    <div class="summary-row"><span>المجموع الفرعي</span><span>${this.formatCurrency(order.subtotal)}</span></div>
    ${discountRow}
    ${taxRow}
    <div class="grand-total">
      <span>الإجمالي</span>
      <span>${this.formatCurrency(order.total)}</span>
    </div>
  </div>

  <div class="footer">
    <div>طريقة الدفع: <strong>${paymentLabels[order.payment_method] || order.payment_method}</strong></div>
    ${order.created_by_name ? `<div>الكاشير: ${order.created_by_name}</div>` : ''}
    ${settings.restaurantPhone ? `<div>الهاتف: ${settings.restaurantPhone}</div>` : ''}
    ${settings.restaurantAddress ? `<div>العنوان: ${settings.restaurantAddress}</div>` : ''}
    <div style="margin-top:6px;">${settings.footerMessage}</div>
  </div>
</body>
</html>`;
  }

  /**
   * Build HTML for the kitchen ticket (simplified)
   */
  buildKitchenTicketHTML(order, settings) {
    const itemsRows = (order.items || [])
      .map(
        (item) => `
        <tr>
          <td class="name">${item.product_name}</td>
          <td class="qty">${item.quantity}</td>
        </tr>`
      )
      .join('');

    return `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <style>
    @page { size: ${settings.paperWidth}mm auto; margin: 2mm; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Cairo', 'Segoe UI', 'Tahoma', Arial, sans-serif;
      font-size: 13px;
      color: #000;
      width: ${settings.paperWidth - 4}mm;
      direction: rtl;
      line-height: 1.3;
    }
    .header { text-align: center; padding: 6px 0; border-bottom: 2px solid #000; margin-bottom: 6px; }
    .header h2 { font-size: 18px; font-weight: 700; }
    .header .order-num { font-size: 22px; font-weight: 700; margin-top: 4px; }
    .header .time { font-size: 11px; color: #333; margin-top: 2px; }

    table { width: 100%; border-collapse: collapse; }
    thead th { padding: 4px 2px; font-weight: 700; font-size: 12px; border-bottom: 2px solid #000; }
    tbody td { padding: 5px 2px; border-bottom: 1px dashed #999; white-space: nowrap; }
    tbody tr:last-child td { border-bottom: none; }
    .name { text-align: right; font-size: 14px; font-weight: 600; }
    .qty { text-align: center; font-size: 18px; font-weight: 700; width: 40px; }

    .footer { text-align: center; font-size: 10px; border-top: 2px solid #000; padding-top: 6px; margin-top: 6px; }
  </style>
</head>
<body>
  <div class="header">
    <h2>🍳 تذكرة المطبخ</h2>
    <div class="order-num">طلب #${order.order_number}</div>
    <div class="time">${this.formatDate(order.created_at)}</div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="name">الصنف</th>
        <th class="qty">الكمية</th>
      </tr>
    </thead>
    <tbody>
      ${itemsRows}
    </tbody>
  </table>

  <div class="footer">
    ${order.created_by_name ? `<div>الكاشير: ${order.created_by_name}</div>` : ''}
  </div>
</body>
</html>`;
  }

  /**
   * Convert HTML to PDF using Edge/Chrome via puppeteer-core
   */
  async htmlToPdf(html, paperWidth = 80) {
    let browser = null;

    try {
      const puppeteer = require('puppeteer-core');

      // Find Edge or Chrome on Windows
      const possiblePaths = [
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      ];

      let executablePath = null;
      for (const p of possiblePaths) {
        if (fs.existsSync(p)) {
          executablePath = p;
          break;
        }
      }

      if (!executablePath) {
        throw new Error('لم يتم العثور على Chrome أو Edge. يرجى تثبيت أحدهما.');
      }

      browser = await puppeteer.launch({
        executablePath,
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
      });

      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'load' });

      // Generate PDF with receipt dimensions
      const pdfBuffer = await page.pdf({
        width: `${paperWidth}mm`,
        printBackground: true,
        margin: { top: '2mm', right: '2mm', bottom: '2mm', left: '2mm' },
      });

      return pdfBuffer;
    } finally {
      if (browser) {
        await browser.close().catch(() => {});
      }
    }
  }

  /**
   * Save buffer to temp file and return path
   */
  saveTempPdf(pdfBuffer, prefix = 'receipt') {
    const tmpDir = path.join(os.tmpdir(), 'pos-receipts');
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
    const filePath = path.join(tmpDir, `${prefix}-${Date.now()}.pdf`);
    fs.writeFileSync(filePath, pdfBuffer);
    return filePath;
  }

  /**
   * Clean up temp file
   */
  cleanupTempFile(filePath) {
    try {
      if (filePath && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (err) {
      // Ignore cleanup errors
    }
  }

  /**
   * Print a PDF file silently to the specified (or default) printer
   */
  async printPdf(pdfPath, printerName = '') {
    const options = {};
    if (printerName) {
      options.printer = printerName;
    }
    await print(pdfPath, options);
  }

  /**
   * Main method: Print an order (customer receipt + optional kitchen ticket)
   */
  async printOrder(order, overrideSettings = {}) {
    const settings = { ...this.getSettings(), ...overrideSettings };

    if (!settings.enabled) {
      return { success: false, message: 'الطباعة معطّلة في الإعدادات' };
    }

    const results = { customerReceipt: null, kitchenTicket: null };
    const errors = [];

    // 1. Print customer receipt
    if (settings.printCustomerReceipt) {
      let tempPath = null;
      try {
        const html = this.buildCustomerReceiptHTML(order, settings);
        const pdfBuffer = await this.htmlToPdf(html, settings.paperWidth);
        tempPath = this.saveTempPdf(pdfBuffer, 'customer');
        await this.printPdf(tempPath, settings.printerName);
        results.customerReceipt = 'success';
        console.log(`[PRINT] ✅ Customer receipt printed for order #${order.order_number}`);
      } catch (err) {
        results.customerReceipt = 'error';
        errors.push(`فاتورة العميل: ${err.message}`);
        console.error(`[PRINT] ❌ Customer receipt error:`, err.message);
      } finally {
        // Delay cleanup to allow print spooler to read the file
        if (tempPath) {
          setTimeout(() => this.cleanupTempFile(tempPath), 15000);
        }
      }
    }

    // 2. Print kitchen ticket
    if (settings.printKitchenTicket) {
      let tempPath = null;
      try {
        const html = this.buildKitchenTicketHTML(order, settings);
        const pdfBuffer = await this.htmlToPdf(html, settings.paperWidth);
        tempPath = this.saveTempPdf(pdfBuffer, 'kitchen');
        await this.printPdf(tempPath, settings.printerName);
        results.kitchenTicket = 'success';
        console.log(`[PRINT] ✅ Kitchen ticket printed for order #${order.order_number}`);
      } catch (err) {
        results.kitchenTicket = 'error';
        errors.push(`تذكرة المطبخ: ${err.message}`);
        console.error(`[PRINT] ❌ Kitchen ticket error:`, err.message);
      } finally {
        if (tempPath) {
          setTimeout(() => this.cleanupTempFile(tempPath), 15000);
        }
      }
    }

    const allSuccess = errors.length === 0;

    return {
      success: allSuccess,
      message: allSuccess
        ? `تمت طباعة الفاتورة بنجاح للطلب #${order.order_number}`
        : `أخطاء في الطباعة: ${errors.join(' | ')}`,
      results,
    };
  }

  /**
   * Test printing — prints a test receipt
   */
  async testPrint(printerName = '') {
    const settings = this.getSettings();

    const testOrder = {
      order_number: '0000',
      created_at: new Date().toISOString(),
      items: [
        { product_name: 'برجر دجاج', quantity: 2, unit_price: 500, subtotal: 1000 },
        { product_name: 'بيبسي', quantity: 3, unit_price: 200, subtotal: 600 },
      ],
      subtotal: 1600,
      discount: 0,
      tax: 0,
      total: 1600,
      payment_method: 'cash',
      created_by_name: 'اختبار',
    };

    let tempPath = null;
    try {
      const html = this.buildCustomerReceiptHTML(testOrder, settings);
      const pdfBuffer = await this.htmlToPdf(html, settings.paperWidth);
      tempPath = this.saveTempPdf(pdfBuffer, 'test');
      await this.printPdf(tempPath, printerName || settings.printerName);
      console.log('[PRINT] ✅ Test print successful');
      return { success: true, message: 'تمت طباعة الاختبار بنجاح' };
    } catch (err) {
      console.error('[PRINT] ❌ Test print error:', err.message);
      return { success: false, message: `فشل اختبار الطباعة: ${err.message}` };
    } finally {
      if (tempPath) {
        setTimeout(() => this.cleanupTempFile(tempPath), 15000);
      }
    }
  }
}

module.exports = new PrintService();
