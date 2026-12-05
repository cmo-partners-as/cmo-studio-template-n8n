// Prints `export NAME='value'` lines for the n8n settings that follow from CMO Studio's own:
// - DATABASE_URL (postgres://user:password@host:5432/db?sslmode=require, set when a database is linked) -> DB_POSTGRESDB_*
// - PUBLIC_URL (your own domain) or STUDIO_URL (https://<project>.madebycmo.com, set by CMO Studio) -> N8N_HOST, WEBHOOK_URL...
// - PORT (set by CMO Studio) -> N8N_PORT
// A variable that is already set always wins. Messages go to stderr, so they show in the logs and never in the exports.
const out = [];
const set = (name, value) => {
  if (value === undefined || value === null || String(value) === '' || process.env[name]) return;
  out.push(`export ${name}='${String(value).replace(/'/g, `'\\''`)}'`);
};
const note = (text) => console.error(`[studio] ${text}`);

const db = (process.env.DATABASE_URL || '').trim();
if (db) {
  try {
    const u = new URL(db);
    set('DB_TYPE', 'postgresdb');
    set('DB_POSTGRESDB_HOST', u.hostname);
    set('DB_POSTGRESDB_PORT', u.port || '5432');
    set('DB_POSTGRESDB_DATABASE', decodeURIComponent(u.pathname.replace(/^\//, '')));
    set('DB_POSTGRESDB_USER', decodeURIComponent(u.username));
    set('DB_POSTGRESDB_PASSWORD', decodeURIComponent(u.password));
    const ssl = u.searchParams.get('sslmode');
    if (ssl && ssl !== 'disable') set('DB_POSTGRESDB_SSL_ENABLED', 'true');
  } catch {
    note('DATABASE_URL could not be read as postgres://user:password@host:5432/db.');
  }
} else {
  note('DATABASE_URL is not set: link a Postgres database to this project in CMO Studio.');
}

if (process.env.PORT) out.push(`export N8N_PORT='${String(process.env.PORT).replace(/'/g, `'\\''`)}'`);   // the port CMO Studio routes to

const raw = (process.env.PUBLIC_URL || process.env.STUDIO_URL || '').trim().replace(/\/+$/, '');
if (raw) {
  try {
    const url = new URL(/^https?:\/\//.test(raw) ? raw : `https://${raw}`);
    set('N8N_HOST', url.hostname);
    set('N8N_PROTOCOL', url.protocol.replace(':', ''));
    set('N8N_EDITOR_BASE_URL', `${url.origin}/`);
    set('WEBHOOK_URL', `${url.origin}/`);
  } catch {
    note(`PUBLIC_URL is not an address: ${raw}`);
  }
}

if (!process.env.N8N_ENCRYPTION_KEY) {
  note('N8N_ENCRYPTION_KEY is not set: CMO Studio sets it at the deploy. Without it, saved credentials cannot be read after a restart.');
}

process.stdout.write(out.join('\n') + (out.length ? '\n' : ''));
