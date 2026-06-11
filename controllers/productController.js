const { Product, Category } = require('../models');
const { Op } = require('sequelize');
const path = require('path');
const fs = require('fs');

// Fungsi helper pencetak URL lengkap untuk Client (Flutter)
const imageUrl = (image) => image ? `${process.env.BASE_URL}/uploads/products/${image}` : null;

const getAll = async (req, res) => {
  try {
    const { category_id, search, page = 1, limit = 12 } = req.query;
    const where = {};
    if (category_id) where.category_id = category_id;
    if (search) where.name = { [Op.like]: `%${search}%` };
    const offset = (page - 1) * limit;
    
    const { count, rows } = await Product.findAndCountAll({
      where, 
      include: [{ model: Category, as: 'category', attributes: ['id', 'name'] }],
      limit: parseInt(limit), 
      offset: parseInt(offset), 
      order: [['created_at', 'DESC']]
    });
    
    const products = rows.map(p => ({ ...p.toJSON(), image: imageUrl(p.image) }));
    res.json({ success: true, data: products, meta: { total: count, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(count / limit) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const getOne = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, { include: [{ model: Category, as: 'category' }] });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, data: { ...product.toJSON(), image: imageUrl(product.image) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const create = async (req, res) => {
  try {
    const { category_id, name, description, price, stock } = req.body;
    if (!category_id || !name || !price) return res.status(400).json({ success: false, message: 'category_id, name, price required' });
    
    // Pastikan req.file benar-benar ada sebelum mengambil filename
    const image = req.file ? req.file.filename : null;
    
    const product = await Product.create({ 
      category_id, 
      name, 
      description, 
      price: parseFloat(price), 
      stock: stock ? parseInt(stock) : 0, 
      image // Simpan nama file murni ke DB
    });
    
    res.status(201).json({ 
      success: true, 
      message: 'Produk berhasil dibuat!',
      data: { ...product.toJSON(), image: imageUrl(product.image) } 
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const update = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    const { category_id, name, description, price, stock } = req.body;
    
    // KUNCI PENGAMAN: Ambil data nama file asli langsung dari database saat ini
    let finalImage = product.image; 

    if (req.file && req.file.filename) {
      // Skenario: Jika user mengunggah file baru, hapus file lama dan pasang yang baru
      if (finalImage) { 
        const oldFile = path.join(__dirname, `../uploads/products/${finalImage}`); 
        if (fs.existsSync(oldFile)) {
          try { fs.unlinkSync(oldFile); } catch (e) { console.log("Gagal hapus fisik foto lama:", e.message); }
        }
      }
      finalImage = req.file.filename;
    }
    // Jika tidak ada req.file, variabel finalImage TETAP mempertahankan nama file lama dari DB murni, 
    // kiriman bodi teks 'image' dari flutter berupa URL lengkap akan diabaikan dan tidak akan merusak DB.

    const parsedPrice = (price !== undefined && price !== '') ? parseFloat(price) : product.price;
    const parsedStock = (stock !== undefined && stock !== '') ? parseInt(stock) : product.stock;

    if (isNaN(parsedPrice) || isNaN(parsedStock)) {
      return res.status(400).json({ success: false, message: 'Harga dan Stok harus berupa angka!' });
    }

    await product.update({
      category_id: (category_id && category_id !== 'null' && category_id !== '') ? category_id : product.category_id,
      name: (name && name.trim() !== '') ? name : product.name,
      description: description !== undefined ? description : product.description,
      price: parsedPrice,
      stock: parsedStock,
      image: finalImage // Amankan penulisan kembali ke DB
    });

    // Ambil ulang data fresh dari DB pasca-update
    await product.reload();

    res.json({ 
      success: true, 
      message: 'Produk berhasil diperbarui!',
      data: { ...product.toJSON(), image: imageUrl(product.image) } 
    });
  } catch (err) { 
    console.error("=== ERROR UPDATE PRODUK ===");
    console.error(err);
    console.error("===========================");
    res.status(500).json({ success: false, message: err.message }); 
  }
};

const remove = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    if (product.image) { const img = path.join(__dirname, `../uploads/products/${product.image}`); if (fs.existsSync(img)) fs.unlinkSync(img); }
    await product.destroy();
    res.json({ success: true, message: 'Product deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getAll, getOne, create, update, remove };