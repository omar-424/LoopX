const express = require('express');
const Validators = require('./validators');

// ===================== WATCH SERVICE (OOP - handles DB logic) =====================
class WatchService {
  constructor(db) {
    this.db = db;
  }

  getAll() {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM watches', (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  getById(id) {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM watches WHERE watch_id = ?', [id], (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  create(brand_id, model_name, reference_number, price, watch_condition, stock_count) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'INSERT INTO watches (brand_id, model_name, reference_number, price, watch_condition, stock_count) VALUES (?, ?, ?, ?, ?, ?)',
        [brand_id || null, model_name, reference_number || null, price, watch_condition || 'New', stock_count || 1],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  update(id, brand_id, model_name, reference_number, price, watch_condition, stock_count) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'UPDATE watches SET brand_id = ?, model_name = ?, reference_number = ?, price = ?, watch_condition = ?, stock_count = ? WHERE watch_id = ?',
        [brand_id || null, model_name, reference_number || null, price, watch_condition || 'New', stock_count || 1, id],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  delete(id) {
    return new Promise((resolve, reject) => {
      this.db.query('DELETE FROM watches WHERE watch_id = ?', [id], (err, result) => {
        if (err) return reject(err);
        resolve(result);
      });
    });
  }

  search(query) {
    return new Promise((resolve, reject) => {
      const searchTerm = `%${query}%`;
      this.db.query(
        'SELECT * FROM watches WHERE model_name LIKE ? OR reference_number LIKE ? OR watch_condition LIKE ?',
        [searchTerm, searchTerm, searchTerm],
        (err, results) => {
          if (err) return reject(err);
          resolve(results);
        }
      );
    });
  }
}

// ===================== WATCH CONTROLLER (OOP - handles routes) =====================
class WatchController {
  constructor(watchService) {
    this.watchService = watchService;
  }

  async getAll(req, res) {
    try {
      const watches = await this.watchService.getAll();
      res.json(watches);
    } catch (err) {
      res.status(500).send('Error fetching watches');
    }
  }

  async getById(req, res) {
    try {
      const results = await this.watchService.getById(req.params.id);
      if (results.length === 0) {
        res.status(404).send('Watch not found');
        return;
      }
      res.json(results[0]);
    } catch (err) {
      res.status(500).send('Error fetching watch');
    }
  }

  async create(req, res) {
    const { brand_id, model_name, reference_number, price, watch_condition, stock_count } = req.body;
    
    // Validation
    if (!Validators.isValidStringLength(model_name, 1, 100)) {
      res.status(400).json({ error: 'model_name is required and must be 1-100 characters' });
      return;
    }
    if (!Validators.isValidPositiveNumber(price)) {
      res.status(400).json({ error: 'price must be a positive number' });
      return;
    }
    if (brand_id && !Validators.isValidPositiveInt(brand_id)) {
      res.status(400).json({ error: 'Invalid brand_id' });
      return;
    }
    if (reference_number && !Validators.isValidStringLength(reference_number, 1, 50)) {
      res.status(400).json({ error: 'reference_number must be 1-50 characters' });
      return;
    }
    if (watch_condition && !Validators.isValidWatchCondition(watch_condition)) {
      res.status(400).json({ error: 'watch_condition must be New, Pre-owned, or Vintage' });
      return;
    }
    if (stock_count && !Validators.isValidNonNegativeInt(stock_count)) {
      res.status(400).json({ error: 'stock_count must be a non-negative integer' });
      return;
    }
    
    try {
      const result = await this.watchService.create(brand_id, model_name, reference_number, price, watch_condition, stock_count);
      res.status(201).json({ watch_id: result.insertId, brand_id, model_name, reference_number, price, watch_condition, stock_count, message: 'Watch created successfully' });
    } catch (err) {
      console.error('Error creating watch:', err.message);
      res.status(500).json({ error: 'Error creating watch', details: err.message });
    }
  }

  async update(req, res) {
    const { brand_id, model_name, reference_number, price, watch_condition, stock_count } = req.body;
    
    // Validation
    if (!Validators.isValidStringLength(model_name, 1, 100)) {
      res.status(400).json({ error: 'model_name is required and must be 1-100 characters' });
      return;
    }
    if (!Validators.isValidPositiveNumber(price)) {
      res.status(400).json({ error: 'price must be a positive number' });
      return;
    }
    if (brand_id && !Validators.isValidPositiveInt(brand_id)) {
      res.status(400).json({ error: 'Invalid brand_id' });
      return;
    }
    if (reference_number && !Validators.isValidStringLength(reference_number, 1, 50)) {
      res.status(400).json({ error: 'reference_number must be 1-50 characters' });
      return;
    }
    if (watch_condition && !Validators.isValidWatchCondition(watch_condition)) {
      res.status(400).json({ error: 'watch_condition must be New, Pre-owned, or Vintage' });
      return;
    }
    if (stock_count && !Validators.isValidNonNegativeInt(stock_count)) {
      res.status(400).json({ error: 'stock_count must be a non-negative integer' });
      return;
    }
    if (!Validators.isValidPositiveInt(req.params.id)) {
      res.status(400).json({ error: 'Invalid watch ID' });
      return;
    }
    
    try {
      const result = await this.watchService.update(req.params.id, brand_id, model_name, reference_number, price, watch_condition, stock_count);
      if (result.affectedRows === 0) {
        res.status(404).send('Watch not found');
        return;
      }
      res.json({ watch_id: req.params.id, brand_id, model_name, reference_number, price, watch_condition, stock_count, message: 'Watch updated successfully' });
    } catch (err) {
      console.error('Error updating watch:', err.message);
      res.status(500).json({ error: 'Error updating watch', details: err.message });
    }
  }

  async delete(req, res) {
    try {
      const result = await this.watchService.delete(req.params.id);
      if (result.affectedRows === 0) {
        res.status(404).send('Watch not found');
        return;
      }
      res.json({ message: 'Watch deleted successfully' });
    } catch (err) {
      console.error('Error deleting watch:', err.message);
      res.status(500).json({ error: 'Error deleting watch', details: err.message });
    }
  }

  async search(req, res) {
    const { q } = req.query;
    if (!q) {
      res.status(400).send('Query parameter "q" is required');
      return;
    }
    try {
      const results = await this.watchService.search(q);
      res.json(results);
    } catch (err) {
      console.error('Error searching watches:', err.message);
      res.status(500).json({ error: 'Error searching watches', details: err.message });
    }
  }
}

// ===================== SETUP ROUTES =====================
function createWatchRouter(db) {
  const router = express.Router();
  const watchService = new WatchService(db);
  const watchController = new WatchController(watchService);

  router.get('/',       (req, res) => watchController.getAll(req, res));
  router.get('/search', (req, res) => watchController.search(req, res));
  router.get('/:id',    (req, res) => watchController.getById(req, res));
  router.post('/',      (req, res) => watchController.create(req, res));
  router.put('/:id',    (req, res) => watchController.update(req, res));
  router.delete('/:id', (req, res) => watchController.delete(req, res));

  return router;
}

module.exports = createWatchRouter;
