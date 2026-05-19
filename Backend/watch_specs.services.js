const express = require('express');const Validators = require('./validators');
// ===================== WATCH SPEC SERVICE (OOP - handles DB logic) =====================
class WatchSpecService {
  constructor(db) {
    this.db = db;
  }

  getAll() {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM watch_specs', (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  getById(id) {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM watch_specs WHERE watch_id = ?', [id], (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  create(watch_id, movement, case_material, water_resistance_m, crystal_type) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'INSERT INTO watch_specs (watch_id, movement, case_material, water_resistance_m, crystal_type) VALUES (?, ?, ?, ?, ?)',
        [watch_id, movement || null, case_material || null, water_resistance_m || null, crystal_type || null],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  update(id, movement, case_material, water_resistance_m, crystal_type) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'UPDATE watch_specs SET movement = ?, case_material = ?, water_resistance_m = ?, crystal_type = ? WHERE watch_id = ?',
        [movement || null, case_material || null, water_resistance_m || null, crystal_type || null, id],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  delete(id) {
    return new Promise((resolve, reject) => {
      this.db.query('DELETE FROM watch_specs WHERE watch_id = ?', [id], (err, result) => {
        if (err) return reject(err);
        resolve(result);
      });
    });
  }

  search(query) {
    return new Promise((resolve, reject) => {
      const searchTerm = `%${query}%`;
      this.db.query(
        'SELECT * FROM watch_specs WHERE movement LIKE ? OR case_material LIKE ? OR crystal_type LIKE ?',
        [searchTerm, searchTerm, searchTerm],
        (err, results) => {
          if (err) return reject(err);
          resolve(results);
        }
      );
    });
  }
}

// ===================== WATCH SPEC CONTROLLER (OOP - handles routes) =====================
class WatchSpecController {
  constructor(watchSpecService) {
    this.watchSpecService = watchSpecService;
  }

  async getAll(req, res) {
    try {
      const specs = await this.watchSpecService.getAll();
      res.json(specs);
    } catch (err) {
      res.status(500).send('Error fetching watch specs');
    }
  }

  async getById(req, res) {
    try {
      const results = await this.watchSpecService.getById(req.params.id);
      if (results.length === 0) {
        res.status(404).send('Watch specs not found');
        return;
      }
      res.json(results[0]);
    } catch (err) {
      res.status(500).send('Error fetching watch specs');
    }
  }

  async create(req, res) {
    if (!req.body) {
      res.status(400).json({ error: 'Request body is required. Send JSON with Content-Type: application/json' });
      return;
    }
    const { watch_id, movement, case_material, water_resistance_m, crystal_type } = req.body;
    
    // Validation
    if (!Validators.isValidPositiveInt(watch_id)) {
      res.status(400).json({ error: 'watch_id is required and must be a positive integer' });
      return;
    }
    if (movement && !Validators.isValidMovement(movement)) {
      res.status(400).json({ error: 'movement must be Automatic, Manual, or Quartz' });
      return;
    }
    if (case_material && !Validators.isValidStringLength(case_material, 1, 50)) {
      res.status(400).json({ error: 'case_material must be 1-50 characters' });
      return;
    }
    if (water_resistance_m && !Validators.isValidNonNegativeInt(water_resistance_m)) {
      res.status(400).json({ error: 'water_resistance_m must be a non-negative integer' });
      return;
    }
    if (crystal_type && !Validators.isValidStringLength(crystal_type, 1, 50)) {
      res.status(400).json({ error: 'crystal_type must be 1-50 characters' });
      return;
    }
    
    try {
      const result = await this.watchSpecService.create(watch_id, movement, case_material, water_resistance_m, crystal_type);
      res.status(201).json({ watch_id, movement, case_material, water_resistance_m, crystal_type, message: 'Watch specs created successfully' });
    } catch (err) {
      console.error('Error creating watch specs:', err.message);
      res.status(500).json({ error: 'Error creating watch specs', details: err.message });
    }
  }

  async update(req, res) {
    const { movement, case_material, water_resistance_m, crystal_type } = req.body;
    
    // Validation
    if (!Validators.isValidPositiveInt(req.params.id)) {
      res.status(400).json({ error: 'Invalid watch ID' });
      return;
    }
    if (movement && !Validators.isValidMovement(movement)) {
      res.status(400).json({ error: 'movement must be Automatic, Manual, or Quartz' });
      return;
    }
    if (case_material && !Validators.isValidStringLength(case_material, 1, 50)) {
      res.status(400).json({ error: 'case_material must be 1-50 characters' });
      return;
    }
    if (water_resistance_m && !Validators.isValidNonNegativeInt(water_resistance_m)) {
      res.status(400).json({ error: 'water_resistance_m must be a non-negative integer' });
      return;
    }
    if (crystal_type && !Validators.isValidStringLength(crystal_type, 1, 50)) {
      res.status(400).json({ error: 'crystal_type must be 1-50 characters' });
      return;
    }
    
    try {
      const result = await this.watchSpecService.update(req.params.id, movement, case_material, water_resistance_m, crystal_type);
      if (result.affectedRows === 0) {
        res.status(404).send('Watch specs not found');
        return;
      }
      res.json({ watch_id: req.params.id, movement, case_material, water_resistance_m, crystal_type, message: 'Watch specs updated successfully' });
    } catch (err) {
      console.error('Error updating watch specs:', err.message);
      res.status(500).json({ error: 'Error updating watch specs', details: err.message });
    }
  }

  async delete(req, res) {
    try {
      const result = await this.watchSpecService.delete(req.params.id);
      if (result.affectedRows === 0) {
        res.status(404).send('Watch specs not found');
        return;
      }
      res.json({ message: 'Watch specs deleted successfully' });
    } catch (err) {
      console.error('Error deleting watch specs:', err.message);
      res.status(500).json({ error: 'Error deleting watch specs', details: err.message });
    }
  }

  async search(req, res) {
    const { q } = req.query;
    if (!q) {
      res.status(400).send('Query parameter "q" is required');
      return;
    }
    try {
      const results = await this.watchSpecService.search(q);
      res.json(results);
    } catch (err) {
      console.error('Error searching watch specs:', err.message);
      res.status(500).json({ error: 'Error searching watch specs', details: err.message });
    }
  }
}

// ===================== SETUP ROUTES =====================
function createWatchSpecRouter(db) {
  const router = express.Router();
  const watchSpecService = new WatchSpecService(db);
  const watchSpecController = new WatchSpecController(watchSpecService);

  router.get('/',       (req, res) => watchSpecController.getAll(req, res));
  router.get('/search', (req, res) => watchSpecController.search(req, res));
  router.get('/:id',    (req, res) => watchSpecController.getById(req, res));
  router.post('/',      (req, res) => watchSpecController.create(req, res));
  router.put('/:id',    (req, res) => watchSpecController.update(req, res));
  router.delete('/:id', (req, res) => watchSpecController.delete(req, res));

  return router;
}

module.exports = createWatchSpecRouter;
