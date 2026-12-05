// Starts n8n on CMO Studio. See README.md.
// n8n needs Node.js 24; CMO Studio's Node runtime is 22, so the first start fetches the official
// Node.js 24 build (checked against the SHA-256 below), installs n8n from package-lock.json with it,
// and keeps the result for the next starts (boot/boot.mjs).
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { boot, keptSecret, nodeRuntime, parseDatabaseUrl, publicUrl, run } from './boot/boot.mjs';

const repo = path.dirname(fileURLToPath(import.meta.url));
const NODE = '24.23.0';
const NODE_SHA256 = {   // https://nodejs.org/dist/v24.23.0/SHASUMS256.txt
  'linux-x64': '87245483164e626bcc267117435d5642609c53df37a26cc51d9545cc9956b49a',
  'linux-arm64': 'bf65da170e4379961830989f2ae8e56cc537797ff836568da955ea66a267a7fd',
  'darwin-arm64': 'fceeebf57c1f4f18aa6aa92114e60e3a55fa8a31210fffac52a2886b24a957c6',
};

const bin = (work) => path.join(work, 'runtime', `node-v${NODE}-${process.platform === 'darwin' ? 'darwin' : 'linux'}-${process.arch === 'arm64' ? 'arm64' : 'x64'}`, 'bin');

await boot({
  name: 'n8n',
  title: 'n8n',
  repoDir: repo,
  inputs: ['package.json', 'package-lock.json'],
  salt: `node-${NODE}`,
  async prepare(work) {
    const nodeBin = await nodeRuntime(path.join(work, 'runtime'), NODE, NODE_SHA256);
    const app = path.join(work, 'app');
    await run('mkdir', ['-p', app]);
    await run('cp', [path.join(repo, 'package.json'), path.join(repo, 'package-lock.json'), app]);
    // --ignore-scripts: n8n's native parts used here ship prebuilt; nothing is fetched or compiled by install scripts.
    await run(path.join(nodeBin, 'npm'), ['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund', '--loglevel=error'], {
      cwd: app, env: { ...process.env, PATH: `${nodeBin}:${process.env.PATH}`, npm_config_cache: path.join(work, '.npm-cache') },
    });
    await run('rm', ['-rf', path.join(work, '.npm-cache')]);
  },
  start(work, data, port) {
    const url = new URL(publicUrl(port));
    const env = {};
    const def = (k, v) => { if (!process.env[k]) env[k] = String(v); };
    const db = parseDatabaseUrl(process.env.DATABASE_URL);
    if (db) {
      def('DB_TYPE', 'postgresdb');
      def('DB_POSTGRESDB_HOST', db.host);
      def('DB_POSTGRESDB_PORT', db.port);
      def('DB_POSTGRESDB_DATABASE', db.database);
      def('DB_POSTGRESDB_USER', db.user);
      def('DB_POSTGRESDB_PASSWORD', db.password);
      if (db.ssl) def('DB_POSTGRESDB_SSL_ENABLED', 'true');
    } else {
      console.log('[studio-boot] DATABASE_URL is not set. Link a Postgres database to this project in CMO Studio.');
    }
    def('N8N_PORT', port);
    def('N8N_LISTEN_ADDRESS', '0.0.0.0');
    def('N8N_HOST', url.hostname);
    def('N8N_PROTOCOL', url.protocol.replace(':', ''));
    def('N8N_EDITOR_BASE_URL', `${url.origin}/`);
    def('WEBHOOK_URL', `${url.origin}/`);
    if (url.protocol === 'https:') def('N8N_PROXY_HOPS', 1);   // CMO Studio's HTTPS front sits before the app
    else def('N8N_SECURE_COOKIE', 'false');                       // plain http on a laptop
    def('N8N_USER_FOLDER', data);   // .n8n (settings, community nodes) in the project files
    // The key that encrypts saved credentials: the variable if set, else one made once and kept in the project files.
    // A key n8n already wrote to its settings file wins over making a new one.
    env.N8N_ENCRYPTION_KEY = keptSecret(data, 'N8N_ENCRYPTION_KEY', () => {
      try { return JSON.parse(readFileSync(path.join(data, '.n8n', 'config'), 'utf8')).encryptionKey || randomBytes(32).toString('base64url'); }
      catch { return randomBytes(32).toString('base64url'); }
    });
    const nodeBin = bin(work);
    return {
      cmd: path.join(nodeBin, 'node'),
      args: [path.join(work, 'app', 'node_modules', 'n8n', 'bin', 'n8n'), 'start'],
      cwd: path.join(work, 'app'),
      env: { ...env, PATH: `${nodeBin}:${process.env.PATH}` },
    };
  },
});
