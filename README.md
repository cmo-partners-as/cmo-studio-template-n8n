[![Deploy on CMO Studio](https://studio.cmopartners.co/deploy-button.svg)](https://studio.cmopartners.co/deploy?repo=https%3A%2F%2Fgithub.com%2Fcmo-partners-as%2Fcmo-studio-template-n8n)

# n8n on CMO Studio

Self-host [n8n](https://n8n.io), the workflow automation tool, in one click. You get your own n8n with its own Postgres database, a secure HTTPS address and the editor in your browser. No server, Docker or reverse proxy to set up.

![n8n running on CMO Studio](docs/screenshot.png)

**For AI agents:** the CMO Studio guide is at https://studio.cmopartners.co/llms.txt.

## What you get

- n8n 2.49.9 (the stable release), started with `n8n start`
- Workflows, credentials and executions in your own Postgres database on CMO Studio, with daily backups
- Webhook and editor addresses set to the project's address, `https://<project>.madebycmo.com`, or your own domain
- An encryption key for saved credentials, made on the first start and kept in the project's files (or your own, see below)

## After the deploy

1. Wait for the first start. It installs n8n and takes about 5 to 10 minutes; the address shows a "starting" page until then.
2. Open the address and create the owner account at once. The first person who opens a new n8n becomes its owner.
3. Optional: set `GENERIC_TIMEZONE` so schedules run on your local time, and add your own domain (then set `PUBLIC_URL` to it).

## Settings

| Name | Needed | What it does |
|---|---|---|
| `DATABASE_URL` | set by CMO Studio | Postgres connection. Set when the database is linked to the project. |
| `N8N_ENCRYPTION_KEY` | no | Encrypts saved credentials. Empty: made on the first start and kept in the project's files. If you set your own, do it before you save any credentials and never change it after. |
| `PUBLIC_URL` | no | Your own address, e.g. `https://n8n.yourcompany.com`. Empty: `https://<project>.madebycmo.com`. |
| `GENERIC_TIMEZONE` | no | Time zone for schedules, e.g. `Europe/Oslo`. Empty: n8n's default, `America/New_York`. |

Any other [n8n environment variable](https://docs.n8n.io/deploy/host-n8n/configure-n8n.md) works too: set it in the project's variables and it wins over the defaults in `start.mjs`.

## How it works

CMO Studio runs Node.js projects from the deployed package, read-only, and a deploy from GitHub ships the repository as it is. n8n needs Node.js 24 and a full `npm install`, so `start.mjs` does that on the first start:

1. It answers on the app's port at once with a "starting" page, so the platform sees the app up.
2. It downloads the official Node.js 24 build from nodejs.org and checks it against the SHA-256 in `start.mjs`.
3. It installs n8n from `package-lock.json` (exact versions) into a local folder and keeps one packed copy in the project's files (`/home/data/n8n/cache`). Later starts unpack that copy instead of installing again.
4. It maps `DATABASE_URL` to n8n's `DB_POSTGRESDB_*` settings and starts n8n on the app's port.

n8n's own folder (`.n8n`: settings, community nodes) is in the project's files too, so it stays across restarts and deploys.

## Update n8n

Change the version of `n8n` in `package.json`, run `npm install --package-lock-only` with Node.js 24, and deploy. The next start installs the new version and n8n migrates the database by itself. Read n8n's release notes first.

## Run it on your laptop

You need Node.js 22 or newer and a Postgres database:

```
DATABASE_URL=postgres://user:pw@localhost:5432/n8n PORT=5678 node start.mjs
```

n8n keeps its own files in `.data/` there.

## Limits

- One n8n instance, without queue mode or workers.
- The Code node runs JavaScript in n8n's internal task runner. n8n recommends external runners for production; Python in the Code node needs n8n's separate runner image, which this template does not include.
- n8n says future versions will require its official Docker image. This template runs n8n from npm.

## Licence

n8n is fair-code, under the [Sustainable Use License](https://github.com/n8n-io/n8n/blob/master/LICENSE.md): you may use it for your own organization's internal business purposes. Hosting n8n for clients so they build their own workflows needs a separate licence from n8n. Read the [license FAQ](https://docs.n8n.io/n8n-community-license/community-license/license-faq.md) or ask license@n8n.io.

This template is not made or endorsed by n8n GmbH. The files in this repository are under the MIT licence (`LICENSE`); n8n itself is installed from npm under its own licence.
