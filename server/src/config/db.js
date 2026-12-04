import knex from 'knex';
import config from '../../knexfile.js';
import { env } from './env.js';

export default knex({ ...config, connection: env.databaseUrl });
