// CMO Studio: a new n8n lets the first visitor create the owner account, so a fresh deploy could be claimed by a stranger.
// Before n8n starts, this checks the database: while no owner has been set up yet, it prints export lines that make n8n create
// the owner itself from ADMIN_EMAIL and ADMIN_PASSWORD during its start, before it listens (n8n's own
// N8N_INSTANCE_OWNER_MANAGED_BY_ENV, N8N_INSTANCE_OWNER_EMAIL and N8N_INSTANCE_OWNER_PASSWORD_HASH). Once an owner exists it
// prints nothing, so n8n starts as usual and the owner changes their email and password in n8n.
// "Owner set up" is n8n's own test (PersonRepository.hasClaimedInstanceOwner): a user with the role global:owner that has a
// password or has been active. pg and bcryptjs are n8n's own modules (bcryptjs, 10 rounds, as n8n hashes passwords).
// Messages go to stderr; the password and its hash are never logged. Exit code 1 stops the start.
import { createRequire } from 'node:module';

const require = createRequire('/usr/local/lib/node_modules/n8n/package.json');
const note = (text) => console.error(`[studio] ${text}`);
const env = process.env;
const quote = (v) => `'${String(v).replace(/'/g, `'\\''`)}'`;

if (env.N8N_INSTANCE_OWNER_MANAGED_BY_ENV) {
  note('N8N_INSTANCE_OWNER_MANAGED_BY_ENV is set in the project\'s Variables: the owner is left to it.');
  process.exit(0);
}

async function ownerExists() {
  if ((env.DB_TYPE || 'sqlite') !== 'postgresdb') {
    note('No Postgres database: the owner is set from ADMIN_EMAIL and ADMIN_PASSWORD on every start.');
    return false;
  }
  const { Client } = require('pg');
  const id = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const table = `${id(env.DB_POSTGRESDB_SCHEMA || 'public')}.${id(`${env.DB_TABLE_PREFIX || ''}user`)}`;
  const ssl = env.DB_POSTGRESDB_SSL_ENABLED === 'true' ? { rejectUnauthorized: env.DB_POSTGRESDB_SSL_REJECT_UNAUTHORIZED !== 'false' } : undefined;
  for (let attempt = 1; ; attempt++) {
    const client = new Client({
      host: env.DB_POSTGRESDB_HOST || 'localhost', port: Number(env.DB_POSTGRESDB_PORT || 5432),
      database: env.DB_POSTGRESDB_DATABASE || 'n8n', user: env.DB_POSTGRESDB_USER || 'postgres',
      password: env.DB_POSTGRESDB_PASSWORD || '', ssl, connectionTimeoutMillis: 20000,
    });
    try {
      await client.connect();
      const { rowCount } = await client.query(
        `SELECT 1 FROM ${table} WHERE "roleSlug" = 'global:owner' AND ("password" IS NOT NULL OR "lastActiveAt" IS NOT NULL) LIMIT 1`);
      return rowCount > 0;
    } catch (e) {
      if (e.code === '42P01') return false;   // no user table yet: a new database, n8n makes its tables at this start
      if (attempt >= 5) throw e;
      note(`Could not read the database yet (${e.message}), trying again in 5 seconds.`);
      await new Promise((r) => setTimeout(r, 5000));
    } finally {
      await client.end().catch(() => {});
    }
  }
}

function defaultEmail() {
  for (const raw of [env.STUDIO_URL, env.PUBLIC_URL]) {
    try { if (raw) return `admin@${new URL(/^https?:\/\//.test(raw) ? raw : `https://${raw}`).hostname}`; } catch { /* next */ }
  }
  return 'admin@example.com';
}

try {
  if (await ownerExists()) {
    note('The owner account exists: n8n starts as usual.');
    process.exit(0);
  }
  const password = env.ADMIN_PASSWORD || '';
  if (!password.trim()) {
    note('No owner account yet and ADMIN_PASSWORD is not set. n8n does not start like this: the first visitor would become '
      + 'the owner. Set ADMIN_PASSWORD in the project\'s Variables (CMO Studio makes it at the deploy) and restart.');
    process.exit(1);
  }
  const email = (env.ADMIN_EMAIL || '').trim().toLowerCase() || defaultEmail();
  const hash = require('bcryptjs').hashSync(password, 10);
  note(`No owner account yet: n8n creates it at this start with ${email} and ADMIN_PASSWORD.`);
  process.stdout.write([
    `export N8N_INSTANCE_OWNER_MANAGED_BY_ENV='true'`,
    `export N8N_INSTANCE_OWNER_EMAIL=${quote(email)}`,
    `export N8N_INSTANCE_OWNER_PASSWORD_HASH=${quote(hash)}`,
  ].join('\n') + '\n');
} catch (e) {
  note(`Could not check whether n8n has an owner account: ${e.message}`);
  process.exit(1);
}
