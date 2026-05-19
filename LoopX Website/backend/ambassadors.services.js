const express = require('express');

// ===================== AMBASSADOR SERVICE (OOP - handles DB logic) =====================
class AmbassadorService {
  constructor(db) {
    this.db = db;
  }

  getAll() {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM ambassadors ORDER BY id', (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  getById(id) {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM ambassadors WHERE id = ?', [id], (err, results) => {
        if (err) return reject(err);
        resolve(results[0] || null);
      });
    });
  }

  create(name, occupation, networth, image_filename) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'INSERT INTO ambassadors (name, occupation, networth, image_filename) VALUES (?, ?, ?, ?)',
        [name, occupation, networth, image_filename],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  update(id, name, occupation, networth, image_filename) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'UPDATE ambassadors SET name = ?, occupation = ?, networth = ?, image_filename = ? WHERE id = ?',
        [name, occupation, networth, image_filename, id],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  delete(id) {
    return new Promise((resolve, reject) => {
      this.db.query('DELETE FROM ambassadors WHERE id = ?', [id], (err, result) => {
        if (err) return reject(err);
        resolve(result);
      });
    });
  }
}

// ===================== AMBASSADOR CONTROLLER (OOP - handles routes) =====================
class AmbassadorController {
  constructor(ambassadorService) {
    this.ambassadorService = ambassadorService;
    this.router = express.Router();
    this.initRoutes();
  }

  initRoutes() {
    this.router.get('/', (req, res) => this.getAll(req, res));
    this.router.get('/:id', (req, res) => this.getById(req, res));
    this.router.post('/', (req, res) => this.create(req, res));
    this.router.put('/:id', (req, res) => this.update(req, res));
    this.router.delete('/:id', (req, res) => this.delete(req, res));
  }

  async getAll(req, res) {
    try {
      const ambassadors = await this.ambassadorService.getAll();
      res.json(ambassadors);
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch ambassadors' });
    }
  }

  async getById(req, res) {
    try {
      const ambassador = await this.ambassadorService.getById(req.params.id);
      if (!ambassador) return res.status(404).json({ error: 'Ambassador not found' });
      res.json(ambassador);
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch ambassador' });
    }
  }

  async create(req, res) {
    const { name, occupation, networth, image_filename } = req.body;
    if (!name || !occupation || !networth || !image_filename) {
      return res.status(400).json({ error: 'name, occupation, networth, and image_filename are required' });
    }
    try {
      const result = await this.ambassadorService.create(name, occupation, networth, image_filename);
      res.status(201).json({ message: 'Ambassador created', id: result.insertId });
    } catch (err) {
      res.status(500).json({ error: 'Failed to create ambassador' });
    }
  }

  async update(req, res) {
    const { name, occupation, networth, image_filename } = req.body;
    try {
      await this.ambassadorService.update(req.params.id, name, occupation, networth, image_filename);
      res.json({ message: 'Ambassador updated' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update ambassador' });
    }
  }

  async delete(req, res) {
    try {
      await this.ambassadorService.delete(req.params.id);
      res.json({ message: 'Ambassador deleted' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete ambassador' });
    }
  }
}

module.exports = (db) => {
  const service = new AmbassadorService(db);
  const controller = new AmbassadorController(service);
  return controller.router;
};
