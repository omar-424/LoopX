const express = require('express');
const Validators = require('./validators');

// ===================== ORDER SERVICE (OOP - handles DB logic) =====================
class OrderService {
  constructor(db) {
    this.db = db;
  }

  getAll() {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM orders', (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  getById(id) {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM orders WHERE order_id = ?', [id], (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  create(payload) {
    const {
      customer_id,
      concierge_id,
      total_amount,
      status,
      payment_method,
      street_address,
      billing_city,
      billing_zip,
      billing_country,
      installment_plan_id,
      installment_months,
      installment_monthly,
      installment_interest,
    } = payload;

    return new Promise((resolve, reject) => {
      this.db.query(
        `INSERT INTO orders (
          customer_id, concierge_id, total_amount, status, payment_method,
          street_address, billing_city, billing_zip, billing_country,
          installment_plan_id, installment_months, installment_monthly, installment_interest
        ) VALUES (?, ?, ?, ?, ?,  ?, ?, ?, ?,  ?, ?, ?, ?)`,
        [
          customer_id,
          (concierge_id === null || concierge_id === undefined || concierge_id === '') ? null : Number(concierge_id),
          total_amount || null,
          status || 'Pending',
          payment_method || null,
          street_address || null,
          billing_city || null,
          billing_zip || null,
          billing_country || null,
          installment_plan_id || null,
          installment_months || null,
          installment_monthly != null ? installment_monthly : null,
          installment_interest != null ? installment_interest : null,
        ],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  update(id, payload) {
    const {
      customer_id,
      concierge_id,
      total_amount,
      status,
      payment_method,
      street_address,
      billing_city,
      billing_zip,
      billing_country,
      installment_plan_id,
      installment_months,
      installment_monthly,
      installment_interest,
    } = payload;

    return new Promise((resolve, reject) => {
      this.db.query(
        `UPDATE orders SET
          customer_id = ?, concierge_id = ?, total_amount = ?, status = ?, payment_method = ?,
          street_address = ?, billing_city = ?, billing_zip = ?, billing_country = ?,
          installment_plan_id = ?, installment_months = ?, installment_monthly = ?, installment_interest = ?
         WHERE order_id = ?`,
        [
          customer_id,
          (concierge_id === null || concierge_id === undefined || concierge_id === '') ? null : Number(concierge_id),
          total_amount || null,
          status || 'Pending',
          payment_method || null,
          street_address || null,
          billing_city || null,
          billing_zip || null,
          billing_country || null,
          installment_plan_id || null,
          installment_months || null,
          installment_monthly != null ? installment_monthly : null,
          installment_interest != null ? installment_interest : null,
          id,
        ],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  delete(id) {
    return new Promise((resolve, reject) => {
      this.db.query('DELETE FROM orders WHERE order_id = ?', [id], (err, result) => {
        if (err) return reject(err);
        resolve(result);
      });
    });
  }

  search(query) {
    return new Promise((resolve, reject) => {
      const searchTerm = `%${query}%`;
      this.db.query(
        'SELECT * FROM orders WHERE status LIKE ? OR CAST(total_amount AS CHAR) LIKE ?',
        [searchTerm, searchTerm],
        (err, results) => {
          if (err) return reject(err);
          resolve(results);
        }
      );
    });
  }
}

// ===================== ORDER CONTROLLER (OOP - handles routes) =====================
class OrderController {
  constructor(orderService) {
    this.orderService = orderService;
  }

  async getAll(req, res) {
    try {
      const orders = await this.orderService.getAll();
      res.json(orders);
    } catch (err) {
      res.status(500).send('Error fetching orders');
    }
  }

  async getById(req, res) {
    try {
      const results = await this.orderService.getById(req.params.id);
      if (results.length === 0) {
        res.status(404).send('Order not found');
        return;
      }
      res.json(results[0]);
    } catch (err) {
      res.status(500).send('Error fetching order');
    }
  }

  async create(req, res) {
    const {
      customer_id, concierge_id, total_amount, status, payment_method,
      street_address, billing_city, billing_zip, billing_country,
      installment_plan_id, installment_months, installment_monthly, installment_interest,
    } = req.body || {};

    // Validation
    if (!Validators.isValidPositiveInt(customer_id)) {
      res.status(400).json({ error: 'customer_id is required and must be a positive integer' });
      return;
    }
    if (total_amount && !Validators.isValidPositiveNumber(total_amount)) {
      res.status(400).json({ error: 'total_amount must be a positive number' });
      return;
    }
    if (status && !Validators.isValidOrderStatus(status)) {
      res.status(400).json({ error: 'status must be Pending, Authenticating, Shipped, or Delivered' });
      return;
    }
    if (installment_months != null && ![1, 3, 6, 12, 24].includes(Number(installment_months))) {
      res.status(400).json({ error: 'installment_months must be one of 1, 3, 6, 12, 24' });
      return;
    }
    if (installment_plan_id && !['full','3m','6m','12m','24m'].includes(installment_plan_id)) {
      res.status(400).json({ error: 'installment_plan_id must be one of full, 3m, 6m, 12m, 24m' });
      return;
    }

    try {
      const payload = {
        customer_id, concierge_id, total_amount, status, payment_method,
        street_address, billing_city, billing_zip, billing_country,
        installment_plan_id, installment_months, installment_monthly, installment_interest,
      };
      const result = await this.orderService.create(payload);
      res.status(201).json({ order_id: result.insertId, ...payload, message: 'Order created successfully' });
    } catch (err) {
      console.error('Error creating order:', err.message);
      res.status(500).json({ error: 'Error creating order', details: err.message });
    }
  }

  async update(req, res) {
    const {
      customer_id, concierge_id, total_amount, status, payment_method,
      street_address, billing_city, billing_zip, billing_country,
      installment_plan_id, installment_months, installment_monthly, installment_interest,
    } = req.body || {};

    // Validation
    if (!Validators.isValidPositiveInt(customer_id)) {
      res.status(400).json({ error: 'customer_id is required and must be a positive integer' });
      return;
    }
    if (total_amount && !Validators.isValidPositiveNumber(total_amount)) {
      res.status(400).json({ error: 'total_amount must be a positive number' });
      return;
    }
    if (status && !Validators.isValidOrderStatus(status)) {
      res.status(400).json({ error: 'status must be Pending, Authenticating, Shipped, or Delivered' });
      return;
    }
    if (!Validators.isValidPositiveInt(req.params.id)) {
      res.status(400).json({ error: 'Invalid order ID' });
      return;
    }
    if (installment_months != null && ![1, 3, 6, 12, 24].includes(Number(installment_months))) {
      res.status(400).json({ error: 'installment_months must be one of 1, 3, 6, 12, 24' });
      return;
    }
    if (installment_plan_id && !['full','3m','6m','12m','24m'].includes(installment_plan_id)) {
      res.status(400).json({ error: 'installment_plan_id must be one of full, 3m, 6m, 12m, 24m' });
      return;
    }

    try {
      const payload = {
        customer_id, concierge_id, total_amount, status, payment_method,
        street_address, billing_city, billing_zip, billing_country,
        installment_plan_id, installment_months, installment_monthly, installment_interest,
      };
      const result = await this.orderService.update(req.params.id, payload);
      if (result.affectedRows === 0) {
        res.status(404).send('Order not found');
        return;
      }
      res.json({ order_id: req.params.id, ...payload, message: 'Order updated successfully' });
    } catch (err) {
      console.error('Error updating order:', err.message);
      res.status(500).json({ error: 'Error updating order', details: err.message });
    }
  }

  async delete(req, res) {
    try {
      const result = await this.orderService.delete(req.params.id);
      if (result.affectedRows === 0) {
        res.status(404).send('Order not found');
        return;
      }
      res.json({ message: 'Order deleted successfully' });
    } catch (err) {
      console.error('Error deleting order:', err.message);
      res.status(500).json({ error: 'Error deleting order', details: err.message });
    }
  }

  async search(req, res) {
    const { q } = req.query;
    if (!q) {
      res.status(400).send('Query parameter "q" is required');
      return;
    }
    try {
      const results = await this.orderService.search(q);
      res.json(results);
    } catch (err) {
      console.error('Error searching orders:', err.message);
      res.status(500).json({ error: 'Error searching orders', details: err.message });
    }
  }
}

// ===================== SETUP ROUTES =====================
function createOrderRouter(db) {
  const router = express.Router();
  const orderService = new OrderService(db);
  const orderController = new OrderController(orderService);

  router.get('/',       (req, res) => orderController.getAll(req, res));
  router.get('/search', (req, res) => orderController.search(req, res));
  router.get('/:id',    (req, res) => orderController.getById(req, res));
  router.post('/',      (req, res) => orderController.create(req, res));
  router.put('/:id',    (req, res) => orderController.update(req, res));
  router.delete('/:id', (req, res) => orderController.delete(req, res));

  return router;
}

module.exports = createOrderRouter;
