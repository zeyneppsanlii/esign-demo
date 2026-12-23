import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';
import { buildDatabaseUrl } from './src/database/databaseUrl.ts';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  ...(process.env['POSTGRES_PASSWORD']
    ? { datasource: { url: buildDatabaseUrl(process.env) } }
    : {}),
});
