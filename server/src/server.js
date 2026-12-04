import { createApp } from './app.js';
import { env } from './config/env.js';
import db from './config/db.js';
import { logger } from './utils/logger.js';

const app = createApp();
const server = app.listen(env.port, () => logger.info(`API listening on :${env.port}`));

async function shutdown() {
  server.close();
  await db.destroy();
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
