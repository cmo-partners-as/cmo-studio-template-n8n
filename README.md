[![Deploy on CMO Studio](https://studio.cmopartners.co/deploy-button.svg)](https://studio.cmopartners.co/deploy?repo=https%3A%2F%2Fgithub.com%2Fcmo-partners-as%2Fcmo-studio-template-n8n)

# n8n on CMO Studio

Self-host [n8n](https://n8n.io), the workflow automation tool, in one click. You get your own n8n with its own Postgres database, a secure HTTPS address and the editor in your browser. No server, Docker or reverse proxy to set up.

![n8n running on CMO Studio](docs/screenshot.png)

**For AI agents:** the CMO Studio guide is at https://studio.cmopartners.co/llms.txt.

## What you get

- n8n 2.49.9 from n8n's official Docker image (`docker.io/n8nio/n8n`, pinned by tag and digest), built and run as a container project
- Workflows, credentials and executions in your own Postgres database on CMO Studio, with daily backups
- Webhook and editor addresses set to the project's address, `https://<project>.madebycmo.com`, or your own domain
- An encryption key for saved credentials, made for you at the deploy and kept in the project's settings
- The owner account made at the first start from `ADMIN_EMAIL` and `ADMIN_PASSWORD`, so a new n8n is never open to whoever finds it first

## After the deploy

1. Wait for the deploy to finish: CMO Studio builds the image and starts n8n, usually within a few minutes.
2. Open the address and sign in. The email is `ADMIN_EMAIL` (empty: `admin@<project>.madebycmo.com`) and the password is in the project's Variables: `ADMIN_PASSWORD`. Change both later in n8n's Settings > Personal, once n8n has restarted after the first start (until then n8n keeps them as set).
3. Optional: set `GENERIC_TIMEZONE` so schedules run on your local time, and add your own domain (then set `PUBLIC_URL` to it).

## Settings

| Name | Needed | What it does |
|---|---|---|
| `DATABASE_URL` | set by CMO Studio | Postgres connection. Set when the database is linked to the project. |
| `N8N_ENCRYPTION_KEY` | set by CMO Studio | Encrypts saved credentials. Made for you at the deploy. Keep it: with another key n8n cannot read the credentials saved before. |
| `ADMIN_PASSWORD` | set by CMO Studio | The owner account's password, used when n8n creates the owner at its first start. Made for you at the deploy. |
| `ADMIN_EMAIL` | no | The owner account's email, used at the first start. Empty: `admin@<project>.madebycmo.com`. |
| `PUBLIC_URL` | no | Your own address, e.g. `https://n8n.yourcompany.com`. Empty: `https://<project>.madebycmo.com`. |
| `GENERIC_TIMEZONE` | no | Time zone for schedules, e.g. `Europe/Oslo`. Empty: n8n's default, `America/New_York`. |

Any other [n8n environment variable](https://docs.n8n.io/deploy/host-n8n/configure-n8n.md) works too: set it in the project's variables and it wins over the defaults in the `Dockerfile` and `studio/env.mjs`.

## How it works

`cmo-studio.json` says `"runtime": "docker"`, so CMO Studio builds the `Dockerfile` in this repository and runs it as a container project (port 5678, size medium: 0.5 vCPU and 1 GiB):

1. The `Dockerfile` starts from n8n's official image, pinned to one release by tag and digest, and adds the `studio/` folder.
2. On every start `studio/env.mjs` maps `DATABASE_URL` to n8n's `DB_POSTGRESDB_*` settings and the project's address (`PUBLIC_URL`, else `STUDIO_URL`, which CMO Studio sets) to `N8N_HOST`, `N8N_EDITOR_BASE_URL` and `WEBHOOK_URL`.
3. `studio/owner.mjs` checks the database. While n8n has no owner account yet (a new database), it sets n8n's own `N8N_INSTANCE_OWNER_MANAGED_BY_ENV`, `N8N_INSTANCE_OWNER_EMAIL` and `N8N_INSTANCE_OWNER_PASSWORD_HASH` (`ADMIN_PASSWORD`, hashed with bcrypt as n8n does) for this one start, so n8n creates the owner before it listens and the "set up owner" page is never open. Once an owner exists it sets nothing, so an existing n8n starts exactly as before. Without `ADMIN_PASSWORD`, or when the database cannot be read, n8n does not start.
4. Then the image's own entrypoint starts n8n, exactly as in n8n's Docker guide.

Community nodes you install in the editor are listed in the database; n8n installs them again when it starts (`N8N_REINSTALL_MISSING_PACKAGES`).

## Update n8n

Change the tag and the digest in the `FROM` line of the `Dockerfile` to the new release (the digest is on the tag's page on Docker Hub, or `docker buildx imagetools inspect n8nio/n8n:<version>`) and deploy. n8n migrates the database by itself when it starts. Read n8n's release notes first, and check that `studio/owner.mjs` still matches n8n's owner check (`PersonRepository.hasClaimedInstanceOwner`, the `user` table) and its `N8N_INSTANCE_OWNER_*` settings.

## Run it on your laptop

You need Docker and a Postgres database:

```
docker build -t n8n-studio .
docker run --rm -p 5678:5678 -e DATABASE_URL=postgres://user:pw@host.docker.internal:5432/n8n \
  -e N8N_ENCRYPTION_KEY=$(openssl rand -base64 32) -e PUBLIC_URL=http://localhost:5678 -e N8N_SECURE_COOKIE=false \
  -e ADMIN_EMAIL=you@example.com -e ADMIN_PASSWORD=choose-a-password n8n-studio
```

## Limits

- One n8n instance, without queue mode or workers.
- The Code node runs JavaScript in n8n's internal task runner. Python in the Code node needs n8n's separate runner image, which this template does not include.

## Licence

n8n is fair-code, under the [Sustainable Use License](https://github.com/n8n-io/n8n/blob/master/LICENSE.md): you may use it for your own organization's internal business purposes. Hosting n8n for clients so they build their own workflows needs a separate licence from n8n. Read the [license FAQ](https://docs.n8n.io/n8n-community-license/community-license/license-faq.md) or ask license@n8n.io.

This template is not made or endorsed by n8n GmbH. The files in this repository are under the MIT licence (`LICENSE`); n8n itself comes from n8n's official Docker image under its own licence.
