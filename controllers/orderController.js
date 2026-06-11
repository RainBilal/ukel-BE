const { Order, OrderItem, Product, Payment, sequelize } = require('../models');

const createOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { items } = req.body; // [{ product_id, quantity }]
    if (!items || !items.length) return res.status(400).json({ success: false, message: 'Items required' });

    let total = 0;
    const orderItemsData = [];

    for (const item of items) {
      const product = await Product.findByPk(item.product_id, { transaction: t, lock: true });
      if (!product) throw new Error(`Product ${item.product_id} not found`);
      if (product.stock < item.quantity) throw new Error(`Insufficient stock for ${product.name}`);

      total += parseFloat(product.price) * item.quantity;
      orderItemsData.push({ product_id: product.id, quantity: item.quantity, price: product.price });

      await product.update({ stock: product.stock - item.quantity }, { transaction: t });
    }

    const order = await Order.create({ user_id: req.user.id, total_price: total, status: 'pending' }, { transaction: t });

    const finalItems = orderItemsData.map(i => ({ ...i, order_id: order.id }));
    await OrderItem.bulkCreate(finalItems, { transaction: t });

    await t.commit();
    res.status(201).json({ success: true, message: 'Order created', data: { order_id: order.id, total_price: total } });
  } catch (err) {
    await t.rollback();
    res.status(400).json({ success: false, message: err.message });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.findAll({
      where: { user_id: req.user.id },
      include: [
        { model: OrderItem, as: 'items', include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'image'] }] },
        { model: Payment, as: 'payment' }
      ],
      order: [['created_at', 'DESC']]
    });
    res.json({ success: true, data: orders });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const getOrderById = async (req, res) => {
  try {
    const order = await Order.findOne({
      where: { id: req.params.id, user_id: req.user.id },
      include: [
        { model: OrderItem, as: 'items', include: [{ model: Product, as: 'product' }] },
        { model: Payment, as: 'payment' }
      ]
    });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    res.json({ success: true, data: order });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { createOrder, getMyOrders, getOrderById };
