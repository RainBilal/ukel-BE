const { Order, OrderItem, Product, User, Payment, sequelize } = require('../models');
const { Op } = require('sequelize');

const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.findAll({
      include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
        { model: OrderItem, as: 'items', include: [{ model: Product, as: 'product', attributes: ['id', 'name'] }] },
        { model: Payment, as: 'payment' }
      ],
      order: [['created_at', 'DESC']]
    });
    res.json({ success: true, data: orders });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const updateOrderStatus = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    await order.update({ status: req.body.status });
    res.json({ success: true, data: order });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const verifyPayment = async (req, res) => {
  try {
    const payment = await Payment.findByPk(req.params.id, { include: [{ model: Order, as: 'order' }] });
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });
    const { status } = req.body; // 'verified' or 'rejected'
    await payment.update({ status });
    if (status === 'verified') await payment.order.update({ status: 'processing' });
    if (status === 'rejected') await payment.order.update({ status: 'pending' });
    res.json({ success: true, data: payment });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.findAll({
      include: [{ model: Order, as: 'order', include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email'] }] }],
      order: [['created_at', 'DESC']]
    });
    res.json({ success: true, data: payments });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const getDashboard = async (req, res) => {
  try {
    const totalOrders = await Order.count();
    const totalRevenue = await Order.sum('total_price', { where: { status: { [Op.in]: ['completed', 'processing', 'shipped'] } } });
    const totalProducts = await Product.count();
    const totalUsers = await User.count({ where: { role: 'user' } });

    const topProducts = await OrderItem.findAll({
      attributes: ['product_id', [sequelize.fn('SUM', sequelize.col('quantity')), 'total_sold']],
      include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'price'] }],
      group: ['product_id', 'product.id'],
      order: [[sequelize.fn('SUM', sequelize.col('quantity')), 'DESC']],
      limit: 5
    });

    res.json({ success: true, data: { totalOrders, totalRevenue: totalRevenue || 0, totalProducts, totalUsers, topProducts } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getAllOrders, updateOrderStatus, verifyPayment, getAllPayments, getDashboard };
