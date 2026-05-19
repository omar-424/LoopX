const express = require('express');
const Validators = require('./validators');

// ===================== ORDER ITEM SERVICE (OOP - handles DB logic) =====================
class OrderItemService {
  constructor(db) {
    this.db = db;
  }

  getAll() {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM order_items', (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  getById(id) {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM order_items WHERE item_id = ?', [id], (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  create(order_id, watch_id, price_at_sale) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'INSERT INTO order_items (order_id, watch_id, price_at_sale) VALUES (?, ?, ?)',
        [order_id, watch_id, price_at_sale || null],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  update(id, order_id, watch_id, price_at_sale) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'UPDATE order_items SET order_id = ?, watch_id = ?, price_at_sale = ? WHERE item_id = ?',
        [order_id, watch_id, price_at_sale || null, id],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  delete(id) {
    return new Promise((resolve, reject) => {
      this.db.query('DELETE FROM order_items WHERE item_id = ?', [id], (err, result) => {
        if (err) return reject(err);
        resolve(result);
      });
    });
  }

  search(query) {
    return new Promise((resolve, reject) => {
      const searchTerm = `%${query}%`;
      this.db.query(
        'SELECT * FROM order_items WHERE CAST(order_id AS CHAR) LIKE ? OR CAST(watch_id AS CHAR) LIKE ? OR CAST(price_at_sale AS CHAR) LIKE ?',
        [searchTerm, searchTerm, searchTerm],
        (err, results) => {
          if (err) return reject(err);
          resolve(results);
        }
      );
    });
  }
}

// ===================== ORDER ITEM CONTROLLER (OOP - handles routes) =====================
class OrderItemController {
  constructor(orderItemService) {
    this.orderItemService = orderItemService;
  }

  async getAll(req, res) {
    try {
      const items = await this.orderItemService.getAll();
      res.json(items);
    } catch (err) {
      res.status(500).send('Error fetching order items');
    }
  }

  async getById(req, res) {
    try {
      const results = await this.orderItemService.getById(req.params.id);
      if (results.length === 0) {
        res.status(404).send('Order item not found');
        return;
      }
      res.json(results[0]);
    } catch (err) {
      res.status(500).send('Error fetching order item');
    }
  }

  async create(req, res) {
    const { order_id, watch_id, price_at_sale } = req.body;
    
    // Validation
    if (!Validators.isValidPositiveInt(order_id)) {
      res.status(400).json({ error: 'order_id is required and must be a positive integer' });
      return;
    }
    if (!Validators.isValidPositiveInt(watch_id)) {
      res.status(400).json({ error: 'watch_id is required and must be a positive integer' });
      return;
    }
    if (price_at_sale && !Validators.isValidPositiveNumber(price_at_sale)) {
      res.status(400).json({ error: 'price_at_sale must be a positive number' });
      return;
    }
    
    try {
      const result = await this.orderItemService.create(order_id, watch_id, price_at_sale);
      res.status(201).json({ item_id: result.insertId, order_id, watch_id, price_at_sale, message: 'Order item created successfully' });
    } catch (err) {
      console.error('Error creating order item:', err.message);
      res.status(500).json({ error: 'Error creating order item', details: err.message });
    }
  }

  async update(req, res) {
    const { order_id, watch_id, price_at_sale } = req.body;
    
    // Validation
    if (!Validators.isValidPositiveInt(order_id)) {
      res.status(400).json({ error: 'order_id is required and must be a positive integer' });
      return;
    }
    if (!Validators.isValidPositiveInt(watch_id)) {
      res.status(400).json({ error: 'watch_id is required and must be a positive integer' });
      return;
    }
    if (price_at_sale && !Validators.isValidPositiveNumber(price_at_sale)) {
      res.status(400).json({ error: 'price_at_sale must be a positive number' });
      return;
    }
    if (!Validators.isValidPositiveInt(req.params.id)) {
      res.status(400).json({ error: 'Invalid item ID' });
      return;
    }
    
    try {
      const result = await this.orderItemService.update(req.params.id, order_id, watch_id, price_at_sale);
      if (result.affectedRows === 0) {
        res.status(404).send('Order item not found');
        return;
      }
      res.json({ item_id: req.params.id, order_id, watch_id, price_at_sale, message: 'Order item updated successfully' });
    } catch (err) {
      console.error('Error updating order item:', err.message);
      res.status(500).json({ error: 'Error updating order item', details: err.message });
    }
  }

  async delete(req, res) {
    try {
      const result = await this.orderItemService.delete(req.params.id);
      if (result.affectedRows === 0) {
        res.status(404).send('Order item not found');
        return;
      }
      res.json({ message: 'Order item deleted successfully' });
    } catch (err) {
      console.error('Error deleting order item:', err.message);
      res.status(500).json({ error: 'Error deleting order item', details: err.message });
    }
  }

  async search(req, res) {
    const { q } = req.query;
    if (!q) {
      res.status(400).send('Query parameter "q" is required');
      return;
    }
    try {
      const results = await this.orderItemService.search(q);
      res.json(results);
    } catch (err) {
      console.error('Error searching order items:', err.message);
      res.status(500).json({ error: 'Error searching order items', details: err.message });
    }
  }
}

// ===================== SETUP ROUTES =====================
function createOrderItemRouter(db) {
  const router = express.Router();
  const orderItemService = new OrderItemService(db);
  const orderItemController = new OrderItemController(orderItemService);

  router.get('/',       (req, res) => orderItemController.getAll(req, res));
  router.get('/search', (req, res) => orderItemController.search(req, res));
  router.get('/:id',    (req, res) => orderItemController.getById(req, res));
  router.post('/',      (req, res) => orderItemController.create(req, res));
  router.put('/:id',    (req, res) => orderItemController.update(req, res));
  router.delete('/:id', (req, res) => orderItemController.delete(req, res));

  return router;
}

module.exports = createOrderItemRouter;
