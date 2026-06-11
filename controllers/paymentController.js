const { Payment, Order } = require('../models');

const uploadProof = async (req, res) => {
  try {
    const order = await Order.findOne({ where: { id: req.params.orderId, user_id: req.user.id } });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (!req.file) return res.status(400).json({ success: false, message: 'Proof image required' });

    const [payment, created] = await Payment.findOrCreate({
      where: { order_id: order.id },
      defaults: { order_id: order.id, proof_image: req.file.filename, status: 'pending' }
    });
    if (!created) await payment.update({ proof_image: req.file.filename, status: 'pending' });
    await order.update({ status: 'paid' });

    res.json({ success: true, message: 'Payment proof uploaded', data: payment });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const getMyPayments = async (req, res) => {
  try {
    const payments = await Payment.findAll({
      include: [{ model: Order, as: 'order', where: { user_id: req.user.id } }]
    });
    res.json({ success: true, data: payments });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { uploadProof, getMyPayments };
