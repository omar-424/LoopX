const express = require('express');

// ===================== VIEW SERVICE =====================
// Read-only endpoints backed by the SQL Views defined in the schema:
//   - view_user_auth          (unified login lookup)
//   - view_customer_profiles  (customer profile join)
class ViewService {
  constructor(db) {
    this.db = db;
  }

  // Unified auth: returns the user row + customer_id / concierge_id (NULL when N/A)
  authByEmail(email) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'SELECT * FROM view_user_auth WHERE email = ?',
        [email],
        (err, results) => (err ? reject(err) : resolve(results))
      );
    });
  }

  customerProfile(user_id) {
    return new Promise((resolve, reject) => {
      this.db.query(
        'SELECT * FROM view_customer_profiles WHERE user_id = ?',
        [user_id],
        (err, results) => (err ? reject(err) : resolve(results))
      );
    });
  }

  allCustomerProfiles() {
    return new Promise((resolve, reject) => {
      this.db.query(
        'SELECT * FROM view_customer_profiles',
        (err, results) => (err ? reject(err) : resolve(results))
      );
    });
  }
}

// ===================== VIEW CONTROLLER =====================
class ViewController {
  constructor(viewService) {
    this.viewService = viewService;
  }

  // POST /views/auth   { email, password }
  async authByEmail(req, res) {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }
    try {
      const rows = await this.viewService.authByEmail(email);
      if (rows.length === 0 || rows[0].password !== password) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      const u = rows[0];
      res.json({
        message: 'Login successful',
        user_id: u.user_id,
        full_name: u.full_name,
        email: u.email,
        phone: u.phone,
        user_type: u.user_type,
        customer_id: u.customer_id,   // NULL when not a customer
        concierge_id: u.concierge_id, // NULL when not a concierge
      });
    } catch (err) {
      console.error('view auth error:', err.message);
      res.status(500).json({ error: 'Auth view query failed', details: err.message });
    }
  }

  // GET /views/customer-profiles/:id
  async customerProfile(req, res) {
    try {
      const rows = await this.viewService.customerProfile(req.params.id);
      if (rows.length === 0) return res.status(404).json({ error: 'Customer profile not found' });
      res.json(rows[0]);
    } catch (err) {
      res.status(500).json({ error: 'Customer profile view failed', details: err.message });
    }
  }

  // GET /views/customer-profiles
  async allCustomerProfiles(req, res) {
    try {
      const rows = await this.viewService.allCustomerProfiles();
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: 'Customer profile view failed', details: err.message });
    }
  }
}

function createViewRouter(db) {
  const router = express.Router();
  const svc = new ViewService(db);
  const ctl = new ViewController(svc);

  router.post('/auth',                    (req, res) => ctl.authByEmail(req, res));
  router.get('/customer-profiles',        (req, res) => ctl.allCustomerProfiles(req, res));
  router.get('/customer-profiles/:id',    (req, res) => ctl.customerProfile(req, res));

  return router;
}

module.exports = createViewRouter;
