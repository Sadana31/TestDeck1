import express from 'express';
import { migrate, query } from './db.js';
import { errorHandler, logger } from './middleware.js';
import routes from './routes.js';
import files from './files.js';

const app = express();
const api = express.Router();

app.use(logger);
app.use(express.json({ limit: '1mb' }));
routes(api, query);
files(api, query, express.raw({ type: 'application/octet-stream', limit: '10mb' }));
app.use('/api', api);
app.use(errorHandler);

await migrate();
const port = process.env.PORT || 4000;
// Localhost only: version 1 has no login.
app.listen(port, '127.0.0.1', () => console.log(`API on http://localhost:${port}`));
