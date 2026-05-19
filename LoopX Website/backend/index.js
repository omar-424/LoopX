const express = require('express');
const bodyParser = require('body-parser');
const mysql = require('mysql2');
const dotenv = require('dotenv');
const cors = require('cors');
dotenv.config();
const app = express();
app.use(cors());
app.options(/.*/, cors())
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use('/images', express.static(require('path').join(__dirname, 'public')));
const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  charset: 'utf8mb4',
});
db.connect((err) => {
  if (err) throw err;
  console.log('Connected to MySQL');
});

// ===================== OOP Routers =====================
const createUserRouter = require('./users.services');
const createBrandRouter = require('./brands.services');
const createCustomerRouter = require('./customers.services');
const createConciergeRouter = require('./concierges.services');
const createWatchRouter = require('./watches.services');
const createWatchSpecRouter = require('./watch_specs.services');
const createOrderRouter = require('./orders.services');
const createOrderItemRouter = require('./order_items.services');
const createAmbassadorRouter = require('./ambassadors.services');
const createViewRouter = require('./views.services');
const createSchemaRouter = require('./schema.services');

app.use('/views', createViewRouter(db));
app.use('/users', createUserRouter(db));
app.use('/brands', createBrandRouter(db));
app.use('/customers', createCustomerRouter(db));
app.use('/concierges', createConciergeRouter(db));
app.use('/watches', createWatchRouter(db));
app.use('/watch_specs', createWatchSpecRouter(db));
app.use('/orders', createOrderRouter(db));
app.use('/order_items', createOrderItemRouter(db));
app.use('/ambassadors', createAmbassadorRouter(db));
app.use('/schema', createSchemaRouter(db));

app.get('/', (req, res) => {
  res.send('Server is running');
});

// ===================== USERS =====================
// NOTE: User routes are now handled by OOP service in users.services.js
/*
// GET all users
app.get('/users', (req, res) => {
  db.query('SELECT * FROM users', (err, results) => {
    if (err) {
      res.status(500).send('Error fetching users');
      return;
    }
    res.json(results);
  });
});

// GET login - must be BEFORE /:id so Express doesn't treat "login" as an ID
app.get('/users/login', (req, res) => {
  const { full_name, password } = req.query;
  if (!full_name || !password) {
    res.status(400).send('full_name and password are required');
    return;
  }
  db.query('SELECT * FROM users WHERE full_name = ?', [full_name], (err, results) => {
    if (err) {
      res.status(500).send('Error during login');
      return;
    }
    if (results.length === 0 || results[0].password !== password) {
      res.status(401).send('Invalid name or password');
      return;
    }
    const user = results[0];
    res.json({ message: 'Login successful', user_id: user.user_id, full_name: user.full_name, email: user.email, user_type: user.user_type });
  });
});

// GET search - must be BEFORE /:id
app.get('/users/search', (req, res) => {
  const { q } = req.query;
  if (!q) {
    res.status(400).send('Query parameter "q" is required');
    return;
  }
  const searchTerm = `%${q}%`;
  db.query(
    'SELECT * FROM users WHERE full_name LIKE ? OR email LIKE ? OR phone LIKE ?',
    [searchTerm, searchTerm, searchTerm],
    (err, results) => {
      if (err) {
        res.status(500).send('Error searching users');
        return;
      }
      res.json(results);
    }
  );
});

// GET user by ID
app.get('/users/:id', (req, res) => {
  db.query('SELECT * FROM users WHERE user_id = ?', [req.params.id], (err, results) => {
    if (err) {
      res.status(500).send('Error fetching user');
      return;
    }
    if (results.length === 0) {
      res.status(404).send('User not found');
      return;
    }
    res.json(results[0]);
  });
});

// POST - Create a new user
app.post('/users', (req, res) => {
  if (!req.body) {
    res.status(400).send('Request body is required. Send JSON with Content-Type: application/json');
    return;
  }
  const { full_name, email, phone, user_type, password } = req.body;
  if (!full_name || !email) {
    res.status(400).send('full_name and email are required');
    return;
  }
  db.query(
    'INSERT INTO users (full_name, email, phone, user_type, password) VALUES (?, ?, ?, ?, ?)',
    [full_name, email, phone || null, user_type || 'Customer', password],
    (err, result) => {
      if (err) {
        res.status(500).send('Error creating user');
        return;
      }
      res.status(201).json({ user_id: result.insertId, full_name, email, phone, user_type });
    }
  );
});

// PUT - Update a user by ID
app.put('/users/:id', (req, res) => {
  const { full_name, email, phone, user_type, password } = req.body;
  if (!full_name || !email) {
    res.status(400).send('full_name and email are required');
    return;
  }
  db.query(
    'UPDATE users SET full_name = ?, email = ?, phone = ?, user_type = ?, password = ? WHERE user_id = ?',
    [full_name, email, phone || null, user_type || 'Customer', password, req.params.id],
    (err, result) => {
      if (err) {
        res.status(500).send('Error updating user');
        return;
      }
      if (result.affectedRows === 0) {
        res.status(404).send('User not found');
        return;
      }
      res.json({ user_id: req.params.id, full_name, email, phone, user_type });
    }
  );
});

// DELETE - Delete a user by ID
app.delete('/users/:id', (req, res) => {
  db.query('DELETE FROM users WHERE user_id = ?', [req.params.id], (err, result) => {
    if (err) {
      res.status(500).send('Error deleting user');
      return;
    }
    if (result.affectedRows === 0) {
      res.status(404).send('User not found');
      return;
    }
    res.json({ message: 'User deleted successfully' });
  });
});
*/


// ===================== BRANDS =====================
// NOTE: Brand routes are now handled by OOP service in brands.services.js
/*
// GET all brands
app.get('/brands', (req, res) => {
  db.query('SELECT * FROM brands', (err, results) => {
    if (err) {
      res.status(500).send('Error fetching brands');
      return;
    }
    res.json(results);
  });
});

// GET brand by ID
app.get('/brands/:id', (req, res) => {
  db.query('SELECT * FROM brands WHERE brand_id = ?', [req.params.id], (err, results) => {
    if (err) {
      res.status(500).send('Error fetching brand');
      return;
    }
    if (results.length === 0) {
      res.status(404).send('Brand not found');
      return;
    }
    res.json(results[0]);
  });
});

// POST - Create a new brand
app.post('/brands', (req, res) => {
  const { brand_name, country_origin } = req.body;
  if (!brand_name) {
    res.status(400).send('brand_name is required');
    return;
  }
  db.query(
    'INSERT INTO brands (brand_name, country_origin) VALUES (?, ?)',
    [brand_name, country_origin || null],
    (err, result) => {
      if (err) {
        res.status(500).send('Error creating brand');
        return;
      }
      res.status(201).json({ brand_id: result.insertId, brand_name, country_origin });
    }
  );
});

// PUT - Update a brand by ID
app.put('/brands/:id', (req, res) => {
  const { brand_name, country_origin } = req.body;
  if (!brand_name) {
    res.status(400).send('brand_name is required');
    return;
  }
  db.query(
    'UPDATE brands SET brand_name = ?, country_origin = ? WHERE brand_id = ?',
    [brand_name, country_origin || null, req.params.id],
    (err, result) => {
      if (err) {
        res.status(500).send('Error updating brand');
        return;
      }
      if (result.affectedRows === 0) {
        res.status(404).send('Brand not found');
        return;
      }
      res.json({ brand_id: req.params.id, brand_name, country_origin });
    }
  );
});

// DELETE - Delete a brand by ID
app.delete('/brands/:id', (req, res) => {
  db.query('DELETE FROM brands WHERE brand_id = ?', [req.params.id], (err, result) => {
    if (err) {
      res.status(500).send('Error deleting brand');
      return;
    }
    if (result.affectedRows === 0) {
      res.status(404).send('Brand not found');
      return;
    }
    res.json({ message: 'Brand deleted successfully' });
  });
});
*/

// ===================== CUSTOMERS =====================
// NOTE: Customer routes are now handled by OOP service in customers.services.js
/*
// GET all customers
app.get('/customers', (req, res) => {
  db.query('SELECT * FROM customers', (err, results) => {
    if (err) {
      res.status(500).send('Error fetching customers');
      return;
    }
    res.json(results);
  });
});

// GET customer by user_id
app.get('/customers/:id', (req, res) => {
  db.query('SELECT * FROM customers WHERE user_id = ?', [req.params.id], (err, results) => {
    if (err) {
      res.status(500).send('Error fetching customer');
      return;
    }
    if (results.length === 0) {
      res.status(404).send('Customer not found');
      return;
    }
    res.json(results[0]);
  });
});

// POST - Create a new customer
app.post('/customers', (req, res) => {
  const { user_id, loyalty_tier, total_spent } = req.body;
  if (!user_id) {
    res.status(400).send('user_id is required');
    return;
  }
  db.query(
    'INSERT INTO customers (user_id, loyalty_tier, total_spent) VALUES (?, ?, ?)',
    [user_id, loyalty_tier || 'Silver', total_spent || 0.00],
    (err, result) => {
      if (err) {
        res.status(500).send('Error creating customer');
        return;
      }
      res.status(201).json({ user_id, loyalty_tier, total_spent });
    }
  );
});

// PUT - Update a customer by user_id
app.put('/customers/:id', (req, res) => {
  const { loyalty_tier, total_spent } = req.body;
  db.query(
    'UPDATE customers SET loyalty_tier = ?, total_spent = ? WHERE user_id = ?',
    [loyalty_tier || 'Silver', total_spent || 0.00, req.params.id],
    (err, result) => {
      if (err) {
        res.status(500).send('Error updating customer');
        return;
      }
      if (result.affectedRows === 0) {
        res.status(404).send('Customer not found');
        return;
      }
      res.json({ user_id: req.params.id, loyalty_tier, total_spent });
    }
  );
});

// DELETE - Delete a customer by user_id
app.delete('/customers/:id', (req, res) => {
  db.query('DELETE FROM customers WHERE user_id = ?', [req.params.id], (err, result) => {
    if (err) {
      res.status(500).send('Error deleting customer');
      return;
    }
    if (result.affectedRows === 0) {
      res.status(404).send('Customer not found');
      return;
    }
    res.json({ message: 'Customer deleted successfully' });
  });
});
*/

// ===================== CONCIERGES =====================
// NOTE: Concierge routes are now handled by OOP service in concierges.services.js
/*
// GET all concierges
app.get('/concierges', (req, res) => {
  db.query('SELECT * FROM concierges', (err, results) => {
    if (err) {
      res.status(500).send('Error fetching concierges');
      return;
    }
    res.json(results);
  });
});

// GET concierge by user_id
app.get('/concierges/:id', (req, res) => {
  db.query('SELECT * FROM concierges WHERE user_id = ?', [req.params.id], (err, results) => {
    if (err) {
      res.status(500).send('Error fetching concierge');
      return;
    }
    if (results.length === 0) {
      res.status(404).send('Concierge not found');
      return;
    }
    res.json(results[0]);
  });
});

// POST - Create a new concierge
app.post('/concierges', (req, res) => {
  const { user_id, expertise_area, years_experience } = req.body;
  if (!user_id) {
    res.status(400).send('user_id is required');
    return;
  }
  db.query(
    'INSERT INTO concierges (user_id, expertise_area, years_experience) VALUES (?, ?, ?)',
    [user_id, expertise_area || null, years_experience || null],
    (err, result) => {
      if (err) {
        res.status(500).send('Error creating concierge');
        return;
      }
      res.status(201).json({ user_id, expertise_area, years_experience });
    }
  );
});

// PUT - Update a concierge by user_id
app.put('/concierges/:id', (req, res) => {
  const { expertise_area, years_experience } = req.body;
  db.query(
    'UPDATE concierges SET expertise_area = ?, years_experience = ? WHERE user_id = ?',
    [expertise_area || null, years_experience || null, req.params.id],
    (err, result) => {
      if (err) {
        res.status(500).send('Error updating concierge');
        return;
      }
      if (result.affectedRows === 0) {
        res.status(404).send('Concierge not found');
        return;
      }
      res.json({ user_id: req.params.id, expertise_area, years_experience });
    }
  );
});

// DELETE - Delete a concierge by user_id
app.delete('/concierges/:id', (req, res) => {
  db.query('DELETE FROM concierges WHERE user_id = ?', [req.params.id], (err, result) => {
    if (err) {
      res.status(500).send('Error deleting concierge');
      return;
    }
    if (result.affectedRows === 0) {
      res.status(404).send('Concierge not found');
      return;
    }
    res.json({ message: 'Concierge deleted successfully' });
  });
});
*/

// ===================== WATCHES =====================
// NOTE: Watch routes are now handled by OOP service in watches.services.js
/*
// GET all watches
app.get('/watches', (req, res) => {
  db.query('SELECT * FROM watches', (err, results) => {
    if (err) {
      res.status(500).send('Error fetching watches');
      return;
    }
    res.json(results);
  });
});

// GET watch by ID
app.get('/watches/:id', (req, res) => {
  db.query('SELECT * FROM watches WHERE watch_id = ?', [req.params.id], (err, results) => {
    if (err) {
      res.status(500).send('Error fetching watch');
      return;
    }
    if (results.length === 0) {
      res.status(404).send('Watch not found');
      return;
    }
    res.json(results[0]);
  });
});

// POST - Create a new watch
app.post('/watches', (req, res) => {
  const { brand_id, model_name, reference_number, price, watch_condition, stock_count } = req.body;
  if (!model_name || !price) {
    res.status(400).send('model_name and price are required');
    return;
  }
  db.query(
    'INSERT INTO watches (brand_id, model_name, reference_number, price, watch_condition, stock_count) VALUES (?, ?, ?, ?, ?, ?)',
    [brand_id || null, model_name, reference_number || null, price, watch_condition || 'New', stock_count || 1],
    (err, result) => {
      if (err) {
        res.status(500).send('Error creating watch');
        return;
      }
      res.status(201).json({ watch_id: result.insertId, brand_id, model_name, reference_number, price, watch_condition, stock_count });
    }
  );
});

// PUT - Update a watch by ID
app.put('/watches/:id', (req, res) => {
  const { brand_id, model_name, reference_number, price, watch_condition, stock_count } = req.body;
  if (!model_name || !price) {
    res.status(400).send('model_name and price are required');
    return;
  }
  db.query(
    'UPDATE watches SET brand_id = ?, model_name = ?, reference_number = ?, price = ?, watch_condition = ?, stock_count = ? WHERE watch_id = ?',
    [brand_id || null, model_name, reference_number || null, price, watch_condition || 'New', stock_count || 1, req.params.id],
    (err, result) => {
      if (err) {
        res.status(500).send('Error updating watch');
        return;
      }
      if (result.affectedRows === 0) {
        res.status(404).send('Watch not found');
        return;
      }
      res.json({ watch_id: req.params.id, brand_id, model_name, reference_number, price, watch_condition, stock_count });
    }
  );
});

// DELETE - Delete a watch by ID
app.delete('/watches/:id', (req, res) => {
  db.query('DELETE FROM watches WHERE watch_id = ?', [req.params.id], (err, result) => {
    if (err) {
      res.status(500).send('Error deleting watch');
      return;
    }
    if (result.affectedRows === 0) {
      res.status(404).send('Watch not found');
      return;
    }
    res.json({ message: 'Watch deleted successfully' });
  });
});
*/

// ===================== WATCH SPECS =====================
// NOTE: Watch specs routes are now handled by OOP service in watch_specs.services.js
/*
// GET all watch specs
app.get('/watch-specs', (req, res) => {
  db.query('SELECT * FROM watch_specs', (err, results) => {
    if (err) {
      res.status(500).send('Error fetching watch specs');
      return;
    }
    res.json(results);
  });
});

// GET watch specs by watch_id
app.get('/watch-specs/:id', (req, res) => {
  db.query('SELECT * FROM watch_specs WHERE watch_id = ?', [req.params.id], (err, results) => {
    if (err) {
      res.status(500).send('Error fetching watch specs');
      return;
    }
    if (results.length === 0) {
      res.status(404).send('Watch specs not found');
      return;
    }
    res.json(results[0]);
  });
});

// POST - Create watch specs
app.post('/watch-specs', (req, res) => {
  const { watch_id, movement, case_material, water_resistance_m, crystal_type } = req.body;
  if (!watch_id) {
    res.status(400).send('watch_id is required');
    return;
  }
  db.query(
    'INSERT INTO watch_specs (watch_id, movement, case_material, water_resistance_m, crystal_type) VALUES (?, ?, ?, ?, ?)',
    [watch_id, movement || null, case_material || null, water_resistance_m || null, crystal_type || null],
    (err, result) => {
      if (err) {
        res.status(500).send('Error creating watch specs');
        return;
      }
      res.status(201).json({ watch_id, movement, case_material, water_resistance_m, crystal_type });
    }
  );
});

// PUT - Update watch specs by watch_id
app.put('/watch-specs/:id', (req, res) => {
  const { movement, case_material, water_resistance_m, crystal_type } = req.body;
  db.query(
    'UPDATE watch_specs SET movement = ?, case_material = ?, water_resistance_m = ?, crystal_type = ? WHERE watch_id = ?',
    [movement || null, case_material || null, water_resistance_m || null, crystal_type || null, req.params.id],
    (err, result) => {
      if (err) {
        res.status(500).send('Error updating watch specs');
        return;
      }
      if (result.affectedRows === 0) {
        res.status(404).send('Watch specs not found');
        return;
      }
      res.json({ watch_id: req.params.id, movement, case_material, water_resistance_m, crystal_type });
    }
  );
});

// DELETE - Delete watch specs by watch_id
app.delete('/watch-specs/:id', (req, res) => {
  db.query('DELETE FROM watch_specs WHERE watch_id = ?', [req.params.id], (err, result) => {
    if (err) {
      res.status(500).send('Error deleting watch specs');
      return;
    }
    if (result.affectedRows === 0) {
      res.status(404).send('Watch specs not found');
      return;
    }
    res.json({ message: 'Watch specs deleted successfully' });
  });
});
*/

// ===================== ORDERS =====================
// NOTE: Order routes are now handled by OOP service in orders.services.js
/*
// GET all orders
app.get('/orders', (req, res) => {
  db.query('SELECT * FROM orders', (err, results) => {
    if (err) {
      res.status(500).send('Error fetching orders');
      return;
    }
    res.json(results);
  });
});

// GET order by ID
app.get('/orders/:id', (req, res) => {
  db.query('SELECT * FROM orders WHERE order_id = ?', [req.params.id], (err, results) => {
    if (err) {
      res.status(500).send('Error fetching order');
      return;
    }
    if (results.length === 0) {
      res.status(404).send('Order not found');
      return;
    }
    res.json(results[0]);
  });
});

// POST - Create a new order
app.post('/orders', (req, res) => {
  const { customer_id, total_amount, status } = req.body;
  if (!customer_id) {
    res.status(400).send('customer_id is required');
    return;
  }
  db.query(
    'INSERT INTO orders (customer_id, total_amount, status) VALUES (?, ?, ?)',
    [customer_id, total_amount || null, status || 'Pending'],
    (err, result) => {
      if (err) {
        res.status(500).send('Error creating order');
        return;
      }
      res.status(201).json({ order_id: result.insertId, customer_id, total_amount, status });
    }
  );
});

// PUT - Update an order by ID
app.put('/orders/:id', (req, res) => {
  const { customer_id, total_amount, status } = req.body;
  if (!customer_id) {
    res.status(400).send('customer_id is required');
    return;
  }
  db.query(
    'UPDATE orders SET customer_id = ?, total_amount = ?, status = ? WHERE order_id = ?',
    [customer_id, total_amount || null, status || 'Pending', req.params.id],
    (err, result) => {
      if (err) {
        res.status(500).send('Error updating order');
        return;
      }
      if (result.affectedRows === 0) {
        res.status(404).send('Order not found');
        return;
      }
      res.json({ order_id: req.params.id, customer_id, total_amount, status });
    }
  );
});

// DELETE - Delete an order by ID
app.delete('/orders/:id', (req, res) => {
  db.query('DELETE FROM orders WHERE order_id = ?', [req.params.id], (err, result) => {
    if (err) {
      res.status(500).send('Error deleting order');
      return;
    }
    if (result.affectedRows === 0) {
      res.status(404).send('Order not found');
      return;
    }
    res.json({ message: 'Order deleted successfully' });
  });
});
*/

// ===================== ORDER ITEMS =====================
// NOTE: Order item routes are now handled by OOP service in order_items.services.js
/*
// GET all order items
app.get('/order-items', (req, res) => {
  db.query('SELECT * FROM order_items', (err, results) => {
    if (err) {
      res.status(500).send('Error fetching order items');
      return;
    }
    res.json(results);
  });
});

// GET order item by ID
app.get('/order-items/:id', (req, res) => {
  db.query('SELECT * FROM order_items WHERE item_id = ?', [req.params.id], (err, results) => {
    if (err) {
      res.status(500).send('Error fetching order item');
      return;
    }
    if (results.length === 0) {
      res.status(404).send('Order item not found');
      return;
    }
    res.json(results[0]);
  });
});

// POST - Create a new order item
app.post('/order-items', (req, res) => {
  const { order_id, watch_id, price_at_sale } = req.body;
  if (!order_id || !watch_id) {
    res.status(400).send('order_id and watch_id are required');
    return;
  }
  db.query(
    'INSERT INTO order_items (order_id, watch_id, price_at_sale) VALUES (?, ?, ?)',
    [order_id, watch_id, price_at_sale || null],
    (err, result) => {
      if (err) {
        res.status(500).send('Error creating order item');
        return;
      }
      res.status(201).json({ item_id: result.insertId, order_id, watch_id, price_at_sale });
    }
  );
});

// PUT - Update an order item by ID
app.put('/order-items/:id', (req, res) => {
  const { order_id, watch_id, price_at_sale } = req.body;
  if (!order_id || !watch_id) {
    res.status(400).send('order_id and watch_id are required');
    return;
  }
  db.query(
    'UPDATE order_items SET order_id = ?, watch_id = ?, price_at_sale = ? WHERE item_id = ?',
    [order_id, watch_id, price_at_sale || null, req.params.id],
    (err, result) => {
      if (err) {
        res.status(500).send('Error updating order item');
        return;
      }
      if (result.affectedRows === 0) {
        res.status(404).send('Order item not found');
        return;
      }
      res.json({ item_id: req.params.id, order_id, watch_id, price_at_sale });
    }
  );
});

// DELETE - Delete an order item by ID
app.delete('/order-items/:id', (req, res) => {
  db.query('DELETE FROM order_items WHERE item_id = ?', [req.params.id], (err, result) => {
    if (err) {
      res.status(500).send('Error deleting order item');
      return;
    }
    if (result.affectedRows === 0) {
      res.status(404).send('Order item not found');
      return;
    }
    res.json({ message: 'Order item deleted successfully' });
  });
});
*/

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
