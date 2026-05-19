const express = require('express');
const Validators = require('./validators');

// ===================== CONCIERGE SERVICE (OOP - handles DB logic) =====================
class ConciergeService {
  constructor(db) {
    this.db = db;
  }

  getAll() {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM concierges', (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  getById(id) {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM concierges WHERE user_id = ?', [id], (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  create(user_id, expertise_area, years_experience) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'INSERT INTO concierges (user_id, expertise_area, years_experience) VALUES (?, ?, ?)',
        [user_id, expertise_area || null, years_experience || null],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  update(id, expertise_area, years_experience) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'UPDATE concierges SET expertise_area = ?, years_experience = ? WHERE user_id = ?',
        [expertise_area || null, years_experience || null, id],
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
    });
  }

  delete(id) {
    return new Promise((resolve, reject) => {
      // Use transaction to ensure both deletions succeed or fail together
      this.db.beginTransaction((err) => {
        if (err) return reject(err);

        // Step 1: Delete concierge
        this.db.query(
          'DELETE FROM concierges WHERE user_id = ?',
          [id],
          (err, result) => {
            if (err) {
              return this.db.rollback(() => reject(err));
            }

            // Step 2: Delete user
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
      });
    });
  }

  search(query) {
    return new Promise((resolve, reject) => {
      const searchTerm = `%${query}%`;
      this.db.query(
        'SELECT * FROM concierges WHERE expertise_area LIKE ?',
        [searchTerm],
        (err, results) => {
          if (err) return reject(err);
          resolve(results);
        }
      );
    });
  }
}

// ===================== CONCIERGE CONTROLLER (OOP - handles routes) =====================
class ConciergeController {
  constructor(conciergeService) {
    this.conciergeService = conciergeService;
  }

  async getAll(req, res) {
    try {
      const concierges = await this.conciergeService.getAll();
      res.json(concierges);
    } catch (err) {
      res.status(500).send('Error fetching concierges');
    }
  }

  async getById(req, res) {
    try {
      const results = await this.conciergeService.getById(req.params.id);
      if (results.length === 0) {
        res.status(404).send('Concierge not found');
        return;
      }
      res.json(results[0]);
    } catch (err) {
      res.status(500).send('Error fetching concierge');
    }
  }

  async create(req, res) {
    if (!req.body) {
      res.status(400).json({ error: 'Request body is required. Send JSON with Content-Type: application/json' });
      return;
    }
    const { user_id, expertise_area, years_experience } = req.body;
    
    // Validation
    if (!Validators.isValidPositiveInt(user_id)) {
      res.status(400).json({ error: 'user_id is required and must be a positive integer' });
      return;
    }
    if (expertise_area && !Validators.isValidStringLength(expertise_area, 1, 100)) {
      res.status(400).json({ error: 'expertise_area must be 1-100 characters' });
      return;
    }
    if (years_experience && !Validators.isValidNonNegativeInt(years_experience)) {
      res.status(400).json({ error: 'years_experience must be a non-negative integer' });
      return;
    }
    
    try {
      const result = await this.conciergeService.create(user_id, expertise_area, years_experience);
      res.status(201).json({ user_id, expertise_area, years_experience, message: 'Concierge created successfully' });
    } catch (err) {
      console.error('Error creating concierge:', err.message);
      res.status(500).json({ error: 'Error creating concierge', details: err.message });
    }
  }

  async update(req, res) {
    const { expertise_area, years_experience } = req.body;
    
    // Validation
    if (!Validators.isValidPositiveInt(req.params.id)) {
      res.status(400).json({ error: 'Invalid concierge ID' });
      return;
    }
    if (expertise_area && !Validators.isValidStringLength(expertise_area, 1, 100)) {
      res.status(400).json({ error: 'expertise_area must be 1-100 characters' });
      return;
    }
    if (years_experience && !Validators.isValidNonNegativeInt(years_experience)) {
      res.status(400).json({ error: 'years_experience must be a non-negative integer' });
      return;
    }
    
    try {
      const result = await this.conciergeService.update(req.params.id, expertise_area, years_experience);
      if (result.affectedRows === 0) {
        res.status(404).send('Concierge not found');
        return;
      }
      res.json({ user_id: req.params.id, expertise_area, years_experience, message: 'Concierge updated successfully' });
    } catch (err) {
      console.error('Error updating concierge:', err.message);
      res.status(500).json({ error: 'Error updating concierge', details: err.message });
    }
  }

  async delete(req, res) {
    try {
      const result = await this.conciergeService.delete(req.params.id);
      if (result.affectedRows === 0) {
        res.status(404).send('Concierge not found');
        return;
      }
      res.json({ message: 'Concierge deleted successfully' });
    } catch (err) {
      console.error('Error deleting concierge:', err.message);
      res.status(500).json({ error: 'Error deleting concierge', details: err.message });
    }
  }

  async search(req, res) {
    const { q } = req.query;
    if (!q) {
      res.status(400).send('Query parameter "q" is required');
      return;
    }
    try {
      const results = await this.conciergeService.search(q);
      res.json(results);
    } catch (err) {
      res.status(500).send('Error searching concierges');
    }
  }
}

// ===================== SETUP ROUTES =====================
function createConciergeRouter(db) {
  const router = express.Router();
  const conciergeService = new ConciergeService(db);
  const conciergeController = new ConciergeController(conciergeService);

  router.get('/',       (req, res) => conciergeController.getAll(req, res));
  router.get('/search', (req, res) => conciergeController.search(req, res));
  router.get('/:id',    (req, res) => conciergeController.getById(req, res));
  router.post('/',      (req, res) => conciergeController.create(req, res));
  router.put('/:id',    (req, res) => conciergeController.update(req, res));
  router.delete('/:id', (req, res) => conciergeController.delete(req, res));

  return router;
}

module.exports = createConciergeRouter;
