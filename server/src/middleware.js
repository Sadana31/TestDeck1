// "Middleware" = functions Express runs between the request and your route.
export const logger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    stats.requests += 1;
    stats.totalMs += ms;
    if (res.statusCode >= 500) stats.errors += 1;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
  });
  next();
};

// In-memory API counters, shown on the Monitoring page (reset on restart).
export const stats = { requests: 0, errors: 0, totalMs: 0 };

// Lets async route handlers report errors to errorHandler.
export const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

export const errorHandler = (err, req, res, _next) => {
  const known = { '23505': [409, 'That name already exists'], '23503': [409, 'This item is in use by a sprint or cycle'],
    '23514': [400, 'Invalid value'], '22P02': [400, 'Invalid input'] };
  const [code, message] = known[err.code] || [err.status || 500, err.status ? err.message : 'Server error'];
  if (code >= 500) console.error(err);
  res.status(code).json({ error: message });
};

export const fail = (status, message) => Object.assign(new Error(message), { status });
