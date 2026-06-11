const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const { Product, Order, OrderItem, User } = require('../models');

const exportProductsPDF = async (req, res) => {
  try {
    const products = await Product.findAll({ include: [{ model: require('../models').Category, as: 'category' }] });
    const doc = new PDFDocument({ margin: 40 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=products.pdf');
    doc.pipe(res);

    doc.fontSize(18).font('Helvetica-Bold').text('ArtShop - Daftar Produk', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).font('Helvetica');

    products.forEach((p, i) => {
      doc.text(`${i + 1}. ${p.name}`, { continued: true }).text(`  |  Kategori: ${p.category?.name || '-'}`, { continued: true })
         .text(`  |  Harga: Rp${Number(p.price).toLocaleString('id-ID')}`, { continued: true })
         .text(`  |  Stok: ${p.stock}`);
    });

    doc.end();
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const exportOrdersExcel = async (req, res) => {
  try {
    const orders = await Order.findAll({
      include: [{ model: User, as: 'user', attributes: ['name', 'email'] }],
      order: [['created_at', 'DESC']]
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Orders');
    sheet.columns = [
      { header: 'ID', key: 'id', width: 8 },
      { header: 'Customer', key: 'customer', width: 25 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Total', key: 'total', width: 18 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Tanggal', key: 'date', width: 20 }
    ];

    sheet.getRow(1).font = { bold: true };
    orders.forEach(o => {
      sheet.addRow({
        id: o.id, customer: o.user?.name, email: o.user?.email,
        total: `Rp${Number(o.total_price).toLocaleString('id-ID')}`,
        status: o.status, date: new Date(o.created_at).toLocaleString('id-ID')
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=orders.xlsx');
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { exportProductsPDF, exportOrdersExcel };
