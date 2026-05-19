const express = require('express');
const Validators = require('./validators');

// ===================== BRAND SERVICE (OOP - handles DB logic) =====================
class BrandService {
  constructor(db) {
    this.db = db;
  }

  getAll() {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM brands', (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  getById(id) {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM brands WHERE brand_id = ?', [id], (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  create(brand_name, country_origin) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'INSERT INTO brands (brand_name, country_origin) VALUES (?, ?)',
        [brand_name, country_origin || null],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  update(id, brand_name, country_origin) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'UPDATE brands SET brand_name = ?, country_origin = ? WHERE brand_id = ?',
        [brand_name, country_origin || null, id],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  delete(id) {
    return new Promise((resolve, reject) => {
      this.db.query('DELETE FROM brands WHERE brand_id = ?', [id], (err, result) => {
        if (err) return reject(err);
        resolve(result);
      });
    });
  }

  search(query) {
    return new Promise((resolve, reject) => {
      const searchTerm = `%${query}%`;
      this.db.query(
        'SELECT * FROM brands WHERE brand_name LIKE ? OR country_origin LIKE ?',
        [searchTerm, searchTerm],
        (err, results) => {
          if (err) return reject(err);
          resolve(results);
        }
      );
    });
  }
}

// ===================== BRAND CONTROLLER (OOP - handles routes) =====================
class BrandController {
  constructor(brandService) {
    this.brandService = brandService;
  }

  async getAll(req, res) {
    try {
      const brands = await this.brandService.getAll();
      res.json(brands);
    } catch (err) {
      res.status(500).send('Error fetching brands');
    }
  }

  async getById(req, res) {
    try {
      const results = await this.brandService.getById(req.params.id);
      if (results.length === 0) {
        res.status(404).send('Brand not found');
        return;
      }
      res.json(results[0]);
    } catch (err) {
      res.status(500).send('Error fetching brand');
    }
  }

  async create(req, res) {
    const { brand_name, country_origin } = req.body;
    
    // Validation
    if (!Validators.isValidStringLength(brand_name, 1, 100)) {
      res.status(400).json({ error: 'brand_name is required and must be 1-100 characters' });
      return;
    }
    if (country_origin && !Validators.isValidStringLength(country_origin, 1, 50)) {
      res.status(400).json({ error: 'country_origin must be 1-50 characters' });
      return;
    }
    
    try {
      const result = await this.brandService.create(brand_name, country_origin);
      res.status(201).json({ brand_id: result.insertId, brand_name, country_origin, message: 'Brand created successfully' });
    } catch (err) {
      console.error('Error creating brand:', err.message);
      res.status(500).json({ error: 'Error creating brand', details: err.message });
    }
  }

  async update(req, res) {
    const { brand_name, country_origin } = req.body;
    
    // Validation
    if (!Validators.isValidStringLength(brand_name, 1, 100)) {
      res.status(400).json({ error: 'brand_name is required and must be 1-100 characters' });
      return;
    }
    if (country_origin && !Validators.isValidStringLength(country_origin, 1, 50)) {
      res.status(400).json({ error: 'country_origin must be 1-50 characters' });
      return;
    }
    if (!Validators.isValidPositiveInt(req.params.id)) {
      res.status(400).json({ error: 'Invalid brand ID' });
      return;
    }
    
    try {
      const result = await this.brandService.update(req.params.id, brand_name, country_origin);
      if (result.affectedRows === 0) {
        res.status(404).send('Brand not found');
        return;
      }
      res.json({ brand_id: req.params.id, brand_name, country_origin, message: 'Brand updated successfully' });
    } catch (err) {
      console.error('Error updating brand:', err.message);
      res.status(500).json({ error: 'Error updating brand', details: err.message });
    }
  }

  async delete(req, res) {
    try {
      const result = await this.brandService.delete(req.params.id);
      if (result.affectedRows === 0) {
        res.status(404).send('Brand not found');
        return;
      }
      res.json({ message: 'Brand deleted successfully' });
    } catch (err) {
      console.error('Error deleting brand:', err.message);
      res.status(500).json({ error: 'Error deleting brand', details: err.message });
    }
  }

  async search(req, res) {
    const { q } = req.query;
    if (!q) {
      res.status(400).send('Query parameter "q" is required');
      return;
    }
    try {
      const results = await this.brandService.search(q);
      res.json(results);
    } catch (err) {
      res.status(500).send('Error searching brands');
    }
  }
}

// ===================== SETUP ROUTES =====================
function createBrandRouter(db) {
  const router = express.Router();
  const brandService = new BrandService(db);
  const brandController = new BrandController(brandService);

  router.get('/',       (req, res) => brandController.getAll(req, res));
  router.get('/search', (req, res) => brandController.search(req, res));
  router.get('/:id',    (req, res) => brandController.getById(req, res));
  router.post('/',      (req, res) => brandController.create(req, res));
  router.put('/:id',    (req, res) => brandController.update(req, res));
  router.delete('/:id', (req, res) => brandController.delete(req, res));

  return router;
}

module.exports = createBrandRouter;
