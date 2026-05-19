const express = require('express');
const Validators = require('./validators');

// ===================== CUSTOMER SERVICE (OOP - handles DB logic) =====================
class CustomerService {
  constructor(db) {
    this.db = db;
  }

  getAll() {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM customers', (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  getById(id) {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM customers WHERE user_id = ?', [id], (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  create(user_id, loyalty_tier, total_spent) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'INSERT INTO customers (user_id, loyalty_tier, total_spent) VALUES (?, ?, ?)',
        [user_id, loyalty_tier || 'Silver', total_spent || 0.00],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  update(id, loyalty_tier, total_spent) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'UPDATE customers SET loyalty_tier = ?, total_spent = ? WHERE user_id = ?',
        [loyalty_tier || 'Silver', total_spent || 0.00, id],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  delete(id) {
    return new Promise((resolve, reject) => {
      // Use transaction to ensure all deletions succeed or fail together
      this.db.beginTransaction((err) => {
        if (err) return reject(err);

        // Step 1: Delete order items
        this.db.query(
          'DELETE FROM order_items WHERE order_id IN (SELECT order_id FROM orders WHERE customer_id = ?)',
          [id],
          (err) => {
            if (err) {
              return this.db.rollback(() => reject(err));
            }

            // Step 2: Delete orders
            this.db.query(
              'DELETE FROM orders WHERE customer_id = ?',
              [id],
              (err) => {
                if (err) {
                  return this.db.rollback(() => reject(err));
                }

                // Step 3: Delete customer
                this.db.query(
                  'DELETE FROM customers WHERE user_id = ?',
                  [id],
                  (err, result) => {
                    if (err) {
                      return this.db.rollback(() => reject(err));
                    }

                    // Step 4: Delete user
                    this.db.query(
                      'DELETE FROM users WHERE user_id = ?',
                      [id],
                      (err) => {
                        if (err) {
                          return this.db.rollback(() => reject(err));
                        }

                        // Commit transaction
                        this.db.commit((err) => {
                          if (err) {
                            return this.db.rollback(() => reject(err));
                          }
                          resolve(result);
                        });
                      }
                    );
                  }
                );
              }
            );
          }
        );
      });
    });
  }

  search(query) {
    return new Promise((resolve, reject) => {
      const searchTerm = `%${query}%`;
      this.db.query(
        'SELECT * FROM customers WHERE loyalty_tier LIKE ?',
        [searchTerm],
        (err, results) => {
          if (err) return reject(err);
          resolve(results);
        }
      );
    });
  }
}

// ===================== CUSTOMER CONTROLLER (OOP - handles routes) =====================
class CustomerController {
  constructor(customerService) {
    this.customerService = customerService;
  }

  async getAll(req, res) {
    try {
      const customers = await this.customerService.getAll();
      res.json(customers);
    } catch (err) {
      res.status(500).send('Error fetching customers');
    }
  }

  async getById(req, res) {
    try {
      const results = await this.customerService.getById(req.params.id);
      if (results.length === 0) {
        res.status(404).send('Customer not found');
        return;
      }
      res.json(results[0]);
    } catch (err) {
      res.status(500).send('Error fetching customer');
    }
  }

  async create(req, res) {
    const { user_id, loyalty_tier, total_spent } = req.body;
    
    // Validation
    if (!Validators.isValidPositiveInt(user_id)) {
      res.status(400).json({ error: 'user_id is required and must be a positive integer' });
      return;
    }
    if (loyalty_tier && !Validators.isValidLoyaltyTier(loyalty_tier)) {
      res.status(400).json({ error: 'loyalty_tier must be Silver, Gold, or Platinum' });
      return;
    }
    if (total_spent && !Validators.isValidNonNegativeInt(total_spent)) {
      res.status(400).json({ error: 'total_spent must be a non-negative number' });
      return;
    }
    
    try {
      const result = await this.customerService.create(user_id, loyalty_tier, total_spent);
      res.status(201).json({ user_id, loyalty_tier, total_spent });
    } catch (err) {
      console.error('Error creating customer:', err.message);
      res.status(500).json({ error: 'Error creating customer', details: err.message });
    }
  }

  async update(req, res) {
    const { loyalty_tier, total_spent } = req.body;
    
    // Validation
    if (!Validators.isValidPositiveInt(req.params.id)) {
      res.status(400).json({ error: 'Invalid user ID' });
      return;
    }
    if (loyalty_tier && !Validators.isValidLoyaltyTier(loyalty_tier)) {
      res.status(400).json({ error: 'loyalty_tier must be Silver, Gold, or Platinum' });
      return;
    }
    if (total_spent && !Validators.isValidNonNegativeInt(total_spent)) {
      res.status(400).json({ error: 'total_spent must be a non-negative number' });
      return;
    }
    
    try {
      const result = await this.customerService.update(req.params.id, loyalty_tier, total_spent);
      if (result.affectedRows === 0) {
        res.status(404).send('Customer not found');
        return;
      }
      res.json({ user_id: req.params.id, loyalty_tier, total_spent });
    } catch (err) {
      console.error('Error updating customer:', err.message);
      res.status(500).json({ error: 'Error updating customer', details: err.message });
    }
  }

  async delete(req, res) {
    try {
      const result = await this.customerService.delete(req.params.id);
      if (result.affectedRows === 0) {
        res.status(404).send('Customer not found');
        return;
      }
      res.json({ message: 'Customer deleted successfully' });
    } catch (err) {
      console.error('Error deleting customer:', err.message);
      res.status(500).json({ error: 'Error deleting customer', details: err.message });
    }
  }

  async search(req, res) {
    const { q } = req.query;
    if (!q) {
      res.status(400).send('Query parameter "q" is required');
      return;
    }
    try {
      const results = await this.customerService.search(q);
      res.json(results);
    } catch (err) {
      console.error('Error searching customers:', err.message);
      res.status(500).json({ error: 'Error searching customers', details: err.message });
    }
  }
}

// ===================== SETUP ROUTES =====================
function createCustomerRouter(db) {
  const router = express.Router();
  const customerService = new CustomerService(db);
  const customerController = new CustomerController(customerService);

  router.get('/',       (req, res) => customerController.getAll(req, res));
  router.get('/search', (req, res) => customerController.search(req, res));
  router.get('/:id',    (req, res) => customerController.getById(req, res));
  router.post('/',      (req, res) => customerController.create(req, res));
  router.put('/:id',    (req, res) => customerController.update(req, res));
  router.delete('/:id', (req, res) => customerController.delete(req, res));

  return router;
}

module.exports = createCustomerRouter;
