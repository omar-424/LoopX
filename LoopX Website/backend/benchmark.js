/*
 * benchmark.js — Chapter 4 CRUD timing harness.
 *
 * For each entity (brands, watches, customers, concierges, orders,
 * ambassadors) we exercise Create/Read/Update/Delete N times and average the
 * per-call round-trip latency in milliseconds.
 *
 * Two clients are compared:
 *   - URL      : axios (the same client the React frontend uses, so this
 *                represents the "frontend → API" path).
 *   - Postman  : Node's built-in `http` module (raw HTTP request, mirroring
 *                what a tool like Postman issues against the same endpoint).
 *
 * Run with the backend already listening on http://localhost:3000:
 *     node benchmark.js
 *
 * Output: markdown tables for Create / Read / Update / Delete plus a final
 * overall average row.
 */

const http = require('http');
const { performance } = require('perf_hooks');

let axios;
try {
  axios = require('axios');
} catch (e) {
  console.error('axios not installed in backend/. Run:  npm install axios');
  process.exit(1);
}

const BASE = 'http://localhost:3000';
const ITERATIONS = 10;

// ---------------------------------------------------------------------------
// Low-level HTTP helper for the "Postman" column. Mirrors what Postman does
// internally — a plain HTTP request with the matching content-type.
// ---------------------------------------------------------------------------
function rawRequest(method, path, body) {
  return new Promise((resolve, reject) => {
    const payload = body ? Buffer.from(JSON.stringify(body)) : null;
    const req = http.request(
      {
        host: 'localhost',
        port: 3000,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': payload.length } : {}),
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let data = text;
          try { data = JSON.parse(text); } catch (_) { /* not JSON */ }
          resolve({ status: res.statusCode, data });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// ---------------------------------------------------------------------------
// Timing wrapper. Returns { ms, result }.
// ---------------------------------------------------------------------------
async function time(fn) {
  const t0 = performance.now();
  const result = await fn();
  return { ms: performance.now() - t0, result };
}

const avg = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const round = (n) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------------------
// Per-entity recipe: how to build a Create body, an Update body, and where
// the new ID lives in the response. Some entities (customers, concierges)
// require an existing user_id, so we expose a `setup` hook that runs once
// per iteration outside of the timed section.
// ---------------------------------------------------------------------------
const entities = {
  brands: {
    path: '/brands',
    idKey: 'brand_id',
    create: () => ({ brand_name: `BenchBrand_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, country_origin: 'Switzerland' }),
    update: () => ({ brand_name: `BenchBrand_upd_${Date.now()}`, country_origin: 'France' }),
  },

  watches: {
    path: '/watches',
    idKey: 'watch_id',
    setup: async (ctx) => {
      // need a brand to FK against
      const r = await rawRequest('POST', '/brands', { brand_name: `WBrand_${Date.now()}_${Math.random().toString(36).slice(2,6)}`, country_origin: 'CH' });
      ctx.brand_id = r.data.brand_id || r.data.insertId || r.data.id;
    },
    create: (ctx) => ({
      brand_id: ctx.brand_id,
      model_name: `BenchModel_${Date.now()}`,
      reference_number: `REF-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      price: 1000,
      watch_condition: 'New',
      stock_count: 1,
    }),
    update: (ctx) => ({
      brand_id: ctx.brand_id,
      model_name: `BenchModel_upd_${Date.now()}`,
      reference_number: `REF-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      price: 1500,
      watch_condition: 'Pre-owned',
      stock_count: 2,
    }),
    teardown: async (ctx) => { if (ctx.brand_id) await rawRequest('DELETE', `/brands/${ctx.brand_id}`); },
  },

  customers: {
    path: '/customers',
    idKey: 'user_id',
    setup: async (ctx) => {
      // Create as Admin so no customers row is auto-inserted (POST /users with
      // user_type=Customer would auto-create one, and the delete trigger on
      // `customers` cascade-removes the parent user). Using Admin keeps the
      // user dangling so we can time a real POST /customers insert.
      const r = await rawRequest('POST', '/users', {
        full_name: `BenchCust_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
        email: `bench_${Date.now()}_${Math.random().toString(36).slice(2,6)}@bench.io`,
        phone: '0000000000',
        user_type: 'Admin',
        password: 'benchpass1',
      });
      ctx.user_id = r.data.user_id || r.data.insertId || r.data.id;
    },
    create: (ctx) => ({ user_id: ctx.user_id, loyalty_tier: 'Silver', total_spent: 0 }),
    update: () => ({ loyalty_tier: 'Gold', total_spent: 5000 }),
    // The timed DELETE /customers/:id cascades to users via trigger, so no
    // explicit teardown is needed.
  },

  concierges: {
    path: '/concierges',
    idKey: 'user_id',
    setup: async (ctx) => {
      const r = await rawRequest('POST', '/users', {
        full_name: `BenchConc_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
        email: `bench_${Date.now()}_${Math.random().toString(36).slice(2,6)}@bench.io`,
        phone: '0000000000',
        user_type: 'Admin',
        password: 'benchpass1',
      });
      ctx.user_id = r.data.user_id || r.data.insertId || r.data.id;
    },
    create: (ctx) => ({ user_id: ctx.user_id, expertise_area: 'Vintage', years_experience: 1 }),
    update: () => ({ expertise_area: 'Modern Sport', years_experience: 5 }),
  },

  orders: {
    path: '/orders',
    idKey: 'order_id',
    setup: async (ctx) => {
      const u = await rawRequest('POST', '/users', {
        full_name: `BenchOrdCust_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
        email: `bord_${Date.now()}_${Math.random().toString(36).slice(2,6)}@bench.io`,
        phone: '0000000000',
        user_type: 'Customer',
        password: 'benchpass1',
      });
      ctx.customer_id = u.data.user_id || u.data.insertId || u.data.id;
    },
    create: (ctx) => ({
      customer_id: ctx.customer_id,
      total_amount: 1000,
      status: 'Pending',
      payment_method: 'Credit Card',
      billing_city: 'Cairo',
      billing_country: 'Egypt',
    }),
    update: (ctx) => ({
      customer_id: ctx.customer_id,
      total_amount: 2000,
      status: 'Shipped',
      payment_method: 'Bank Transfer',
      billing_city: 'Cairo',
      billing_country: 'Egypt',
    }),
    teardown: async (ctx) => { if (ctx.customer_id) await rawRequest('DELETE', `/users/${ctx.customer_id}`); },
  },

  ambassadors: {
    path: '/ambassadors',
    idKey: 'id',
    create: () => ({
      name: `BenchAmb_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
      occupation: 'Bench Tester',
      networth: '$1M',
      image_filename: 'placeholder.jpg',
    }),
    update: () => ({
      name: `BenchAmb_upd_${Date.now()}`,
      occupation: 'Senior Bench Tester',
      networth: '$2M',
      image_filename: 'placeholder.jpg',
    }),
  },

  watch_specs: {
    // watch_specs.watch_id is both PK and FK to watches(watch_id), so the
    // record's id IS the parent watch_id. We pre-create a fresh brand +
    // watch in setup, use that watch_id for the spec, and tear both down.
    path: '/watch_specs',
    idKey: 'watch_id',
    setup: async (ctx) => {
      const b = await rawRequest('POST', '/brands', {
        brand_name: `SpecBrand_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
        country_origin: 'CH',
      });
      ctx.brand_id = b.data.brand_id || b.data.insertId || b.data.id;
      const w = await rawRequest('POST', '/watches', {
        brand_id: ctx.brand_id,
        model_name: `SpecModel_${Date.now()}`,
        reference_number: `SREF-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        price: 1000,
        watch_condition: 'New',
        stock_count: 1,
      });
      ctx.watch_id = w.data.watch_id || w.data.insertId || w.data.id;
    },
    create: (ctx) => ({
      watch_id: ctx.watch_id,
      movement: 'Automatic',
      case_material: 'Steel',
      water_resistance_m: 100,
      crystal_type: 'Sapphire',
    }),
    update: () => ({
      movement: 'Quartz',
      case_material: 'Titanium',
      water_resistance_m: 200,
      crystal_type: 'Mineral',
    }),
    teardown: async (ctx) => {
      if (ctx.watch_id) await rawRequest('DELETE', `/watches/${ctx.watch_id}`);
      if (ctx.brand_id) await rawRequest('DELETE', `/brands/${ctx.brand_id}`);
    },
  },
};

// ---------------------------------------------------------------------------
// Drives one full CRUD cycle for one entity with one client and returns
// per-op timings.
// ---------------------------------------------------------------------------
async function runCycle(entity, clientLabel) {
  const e = entities[entity];
  const ctx = {};
  if (e.setup) await e.setup(ctx);

  // CREATE
  const createBody = e.create(ctx);
  const createT = await time(() =>
    clientLabel === 'url'
      ? axios.post(`${BASE}${e.path}`, createBody).then((r) => r.data)
      : rawRequest('POST', e.path, createBody).then((r) => r.data)
  );
  const newId = createT.result?.[e.idKey] ?? createT.result?.insertId ?? createT.result?.id;
  if (newId == null) {
    if (e.teardown) await e.teardown(ctx);
    throw new Error(`${entity} create did not return id (response: ${JSON.stringify(createT.result).slice(0,200)})`);
  }

  // READ
  const readT = await time(() =>
    clientLabel === 'url'
      ? axios.get(`${BASE}${e.path}/${newId}`).then((r) => r.data)
      : rawRequest('GET', `${e.path}/${newId}`)
  );

  // UPDATE
  const updateBody = e.update(ctx);
  const updateT = await time(() =>
    clientLabel === 'url'
      ? axios.put(`${BASE}${e.path}/${newId}`, updateBody).then((r) => r.data)
      : rawRequest('PUT', `${e.path}/${newId}`, updateBody).then((r) => r.data)
  );

  // DELETE
  const deleteT = await time(() =>
    clientLabel === 'url'
      ? axios.delete(`${BASE}${e.path}/${newId}`).then((r) => r.data)
      : rawRequest('DELETE', `${e.path}/${newId}`).then((r) => r.data)
  );

  if (e.teardown) await e.teardown(ctx);

  return { create: createT.ms, read: readT.ms, update: updateT.ms, delete: deleteT.ms };
}

async function benchEntity(entity) {
  const samples = { url: [], postman: [] };
  for (let i = 0; i < ITERATIONS; i++) {
    samples.url.push(await runCycle(entity, 'url'));
    samples.postman.push(await runCycle(entity, 'postman'));
  }
  const summary = {};
  for (const op of ['create', 'read', 'update', 'delete']) {
    summary[op] = {
      url:     round(avg(samples.url.map((s) => s[op]))),
      postman: round(avg(samples.postman.map((s) => s[op]))),
    };
  }
  return summary;
}

function fmtTable(title, results, op) {
  const lines = [];
  lines.push(`### ${title}`);
  lines.push('');
  lines.push('| Entity | URL (ms) | Postman (ms) |');
  lines.push('|---|---:|---:|');
  for (const ent of Object.keys(results)) {
    const r = results[ent][op];
    lines.push(`| ${ent} | ${r.url} | ${r.postman} |`);
  }
  // averages
  const urlAvg = round(avg(Object.values(results).map((r) => r[op].url)));
  const pmAvg  = round(avg(Object.values(results).map((r) => r[op].postman)));
  lines.push(`| **Average** | **${urlAvg}** | **${pmAvg}** |`);
  lines.push('');
  return lines.join('\n');
}

(async () => {
  // Sanity check the server is up.
  try { await rawRequest('GET', '/'); }
  catch (e) {
    console.error('Backend not reachable at http://localhost:3000. Start it first: node index.js');
    process.exit(1);
  }

  const results = {};
  for (const ent of Object.keys(entities)) {
    process.stdout.write(`Benchmarking ${ent} ... `);
    try {
      results[ent] = await benchEntity(ent);
      console.log('done');
    } catch (err) {
      console.log('FAILED:', err.message);
    }
  }

  console.log('\n========= CHAPTER 4 — CRUD TIMINGS (ms, avg over ' + ITERATIONS + ' iterations) =========\n');
  console.log(fmtTable('Create', results, 'create'));
  console.log(fmtTable('Read',   results, 'read'));
  console.log(fmtTable('Update', results, 'update'));
  console.log(fmtTable('Delete', results, 'delete'));

  // Overall average across all entities and all ops.
  const all = { url: [], postman: [] };
  for (const ent of Object.keys(results)) {
    for (const op of ['create', 'read', 'update', 'delete']) {
      all.url.push(results[ent][op].url);
      all.postman.push(results[ent][op].postman);
    }
  }
  console.log('### Overall Average (all entities, all CRUD ops)');
  console.log('');
  console.log('| Client | Average (ms) |');
  console.log('|---|---:|');
  console.log(`| URL (axios) | ${round(avg(all.url))} |`);
  console.log(`| Postman (raw HTTP) | ${round(avg(all.postman))} |`);
})();
