const express = require('express');
const Validators = require('./validators');

// ===================== USER SERVICE (OOP - handles DB logic) =====================
class UserService {
  constructor(db) {
    this.db = db;
  }

  getAll() {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM users', (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  getById(id) {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM users WHERE user_id = ?', [id], (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  create(full_name, email, phone, user_type, password) {
    return new Promise((resolve, reject) => {
      const userTypeNormalized = (user_type || 'Customer').toLowerCase();

      this.db.beginTransaction((txErr) => {
        if (txErr) return reject(txErr);

        // Step 1: Insert user
        this.db.query(
          'INSERT INTO users (full_name, email, phone, user_type, password) VALUES (?, ?, ?, ?, ?)',
          [full_name, email, phone || null, user_type || 'Customer', password],
          (err, result) => {
            if (err) {
              return this.db.rollback(() => reject(err));
            }

            const newUserId = result.insertId;

            const finishCommit = () => {
              this.db.commit((commitErr) => {
                if (commitErr) {
                  return this.db.rollback(() => reject(commitErr));
                }
                resolve(result);
              });
            };

            // Step 2: Insert role-specific profile (denormalized full_name copied in)
            if (userTypeNormalized === 'customer') {
              this.db.query(
                'INSERT INTO customers (user_id, full_name, loyalty_tier, total_spent) VALUES (?, ?, ?, ?)',
                [newUserId, full_name, 'Silver', 0.00],
                (custErr) => {
                  if (custErr) {
                    return this.db.rollback(() => reject(custErr));
                  }
                  finishCommit();
                }
              );
            } else if (userTypeNormalized === 'concierge') {
              this.db.query(
                'INSERT INTO concierges (user_id, full_name, expertise_area, years_experience) VALUES (?, ?, ?, ?)',
                [newUserId, full_name, null, 0],
                (conErr) => {
                  if (conErr) {
                    return this.db.rollback(() => reject(conErr));
                  }
                  finishCommit();
                }
              );
            } else {
              finishCommit();
            }
          }
        );
      });
    });
  }

  update(id, full_name, email, phone, user_type, password) {
    return new Promise((resolve, reject) => {
      this.db.beginTransaction((txErr) => {
        if (txErr) return reject(txErr);

        // Step 1: update users
        this.db.query(
          'UPDATE users SET full_name = ?, email = ?, phone = ?, user_type = ?, password = ? WHERE user_id = ?',
          [full_name, email, phone || null, user_type || 'Customer', password, id],
          (err, result) => {
            if (err) return this.db.rollback(() => reject(err));

            // Step 2: keep denormalized full_name in role tables in sync
            this.db.query('UPDATE customers  SET full_name = ? WHERE user_id = ?', [full_name, id], (e1) => {
              if (e1) return this.db.rollback(() => reject(e1));
              this.db.query('UPDATE concierges SET full_name = ? WHERE user_id = ?', [full_name, id], (e2) => {
                if (e2) return this.db.rollback(() => reject(e2));
                this.db.commit((cErr) => {
                  if (cErr) return this.db.rollback(() => reject(cErr));
                  resolve(result);
                });
              });
            });
          }
        );
      });
    });
  }

  delete(id) {
    return new Promise((resolve, reject) => {
      this.db.query('DELETE FROM users WHERE user_id = ?', [id], (err, result) => {
        if (err) return reject(err);
        resolve(result);
      });
    });
  }

  search(query) {
    return new Promise((resolve, reject) => {
      const searchTerm = `%${query}%`;
      this.db.query(
        'SELECT * FROM users WHERE full_name LIKE ? OR email LIKE ? OR phone LIKE ?',
        [searchTerm, searchTerm, searchTerm],
        (err, results) => {
          if (err) return reject(err);
          resolve(results);
        }
      );
    });
  }

  findByName(full_name) {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM users WHERE full_name = ?', [full_name], (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }

  findByEmail(email) {
    return new Promise((resolve, reject) => {
      this.db.query('SELECT * FROM users WHERE email = ?', [email], (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });
  }
}

// ===================== USER CONTROLLER (OOP - handles routes) =====================
class UserController {
  constructor(userService) {
    this.userService = userService;
  }

  async getAll(req, res) {
    try {
      const users = await this.userService.getAll();
      res.json(users);
    } catch (err) {
      res.status(500).send('Error fetching users');
    }
  }

  async getById(req, res) {
    try {
      const results = await this.userService.getById(req.params.id);
      if (results.length === 0) {
        res.status(404).send('User not found');
        return;
      }
      res.json(results[0]);
    } catch (err) {
      res.status(500).send('Error fetching user');
    }
  }

  async create(req, res) {
    if (!req.body) {
      res.status(400).json({ error: 'Request body is required. Send JSON with Content-Type: application/json' });
      return;
    }
    const { full_name, email, phone, user_type, password } = req.body;
    
    // Validation
    if (!Validators.isValidStringLength(full_name, 1, 150)) {
      res.status(400).json({ error: 'full_name is required and must be 1-150 characters' });
      return;
    }
    if (!Validators.isValidEmail(email)) {
      res.status(400).json({ error: 'Valid email format is required' });
      return;
    }
    if (phone && !Validators.isValidPhone(phone)) {
      res.status(400).json({ error: 'Phone format is invalid' });
      return;
    }
    if (user_type && !Validators.isValidUserType(user_type)) {
      res.status(400).json({ error: 'user_type must be Customer, Concierge, or Admin' });
      return;
    }
    if (password && !Validators.isValidPassword(password)) {
      res.status(400).json({ error: 'Password must be at least 6 characters' });
      return;
    }
    
    try {
      const result = await this.userService.create(full_name, email, phone, user_type, req.body.password);
      const finalUserType = user_type || 'Customer';
      let message = 'User created successfully';
      
      if (finalUserType.toLowerCase() === 'customer') {
        message = 'User and Customer profile created successfully';
      } else if (finalUserType.toLowerCase() === 'concierge') {
        message = 'User and Concierge profile created successfully';
      }
      
      res.status(201).json({ 
        user_id: result.insertId, 
        full_name, 
        email, 
        phone, 
        user_type: finalUserType,
        message 
      });
    } catch (err) {
      console.error('Error creating user:', err.message);
      res.status(500).json({ error: 'Error creating user', details: err.message });
    }
  }

  async update(req, res) {
    const { full_name, email, phone, user_type, password } = req.body;
    
    // Validation
    if (!Validators.isValidStringLength(full_name, 1, 150)) {
      res.status(400).json({ error: 'full_name is required and must be 1-150 characters' });
      return;
    }
    if (!Validators.isValidEmail(email)) {
      res.status(400).json({ error: 'Valid email format is required' });
      return;
    }
    if (phone && !Validators.isValidPhone(phone)) {
      res.status(400).json({ error: 'Phone format is invalid' });
      return;
    }
    if (user_type && !Validators.isValidUserType(user_type)) {
      res.status(400).json({ error: 'user_type must be Customer, Concierge, or Admin' });
      return;
    }
    if (password && !Validators.isValidPassword(password)) {
      res.status(400).json({ error: 'Password must be at least 6 characters' });
      return;
    }
    if (!Validators.isValidPositiveInt(req.params.id)) {
      res.status(400).json({ error: 'Invalid user ID' });
      return;
    }
    
    try {
      const result = await this.userService.update(req.params.id, full_name, email, phone, user_type, req.body.password);
      if (result.affectedRows === 0) {
        res.status(404).send('User not found');
        return;
      }
      res.json({ user_id: req.params.id, full_name, email, phone, user_type, message: 'User updated successfully' });
    } catch (err) {
      console.error('Error updating user:', err.message);
      res.status(500).json({ error: 'Error updating user', details: err.message });
    }
  }

  async delete(req, res) {
    try {
      const result = await this.userService.delete(req.params.id);
      if (result.affectedRows === 0) {
        res.status(404).send('User not found');
        return;
      }
      res.json({ message: 'User deleted successfully' });
    } catch (err) {
      console.error('Error deleting user:', err.message);
      res.status(500).json({ error: 'Error deleting user', details: err.message });
    }
  }

  async search(req, res) {
    const { q } = req.query;
    if (!q) {
      res.status(400).send('Query parameter "q" is required');
      return;
    }
    try {
      const results = await this.userService.search(q);
      res.json(results);
    } catch (err) {
      console.error('Error searching users:', err.message);
      res.status(500).json({ error: 'Error searching users', details: err.message });
    }
  }

  async login(req, res) {
    const { full_name, password } = req.query;
    
    // Validation
    if (!Validators.isValidStringLength(full_name, 1, 150)) {
      res.status(400).json({ error: 'full_name is required' });
      return;
    }
    if (!Validators.isValidStringLength(password, 1, 255)) {
      res.status(400).json({ error: 'password is required' });
      return;
    }
    
    try {
      const results = await this.userService.findByName(full_name);
      if (results.length === 0) {
        res.status(401).send('Invalid name or password');
        return;
      }
      const user = results[0];
      if (user.password !== password) {
        res.status(401).send('Invalid name or password');
        return;
      }
      res.json({ message: 'Login successful', user_id: user.user_id, full_name: user.full_name, email: user.email, user_type: user.user_type });
    } catch (err) {
      console.error('Error during login:', err.message);
      res.status(500).json({ error: 'Error during login', details: err.message });
    }
  }

  async loginByEmail(req, res) {
    if (!req.body) {
      res.status(400).json({ error: 'Request body is required' });
      return;
    }
    const { email, password } = req.body;
    if (!Validators.isValidEmail(email)) {
      res.status(400).json({ error: 'Valid email is required' });
      return;
    }
    if (!Validators.isValidStringLength(password, 1, 255)) {
      res.status(400).json({ error: 'Password is required' });
      return;
    }
    try {
      const results = await this.userService.findByEmail(email);
      if (results.length === 0 || results[0].password !== password) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }
      const user = results[0];
      res.json({
        message: 'Login successful',
        user_id: user.user_id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        user_type: user.user_type,
      });
    } catch (err) {
      console.error('Error during login:', err.message);
      res.status(500).json({ error: 'Error during login', details: err.message });
    }
  }
}

// ===================== SETUP ROUTES =====================
// Factory function: receives db connection, wires up OOP classes, returns router
function createUserRouter(db) {
  const router = express.Router();
  const userService = new UserService(db);
  const userController = new UserController(userService);

  router.get('/',       (req, res) => userController.getAll(req, res));
  router.get('/login', (req, res) => userController.login(req, res));
  router.post('/login', (req, res) => userController.loginByEmail(req, res));
  router.get('/search', (req, res) => userController.search(req, res));
  router.get('/:id',    (req, res) => userController.getById(req, res));
  router.post('/',      (req, res) => userController.create(req, res));
  router.put('/:id',    (req, res) => userController.update(req, res));
  router.delete('/:id', (req, res) => userController.delete(req, res));

  return router;
}

module.exports = createUserRouter;
