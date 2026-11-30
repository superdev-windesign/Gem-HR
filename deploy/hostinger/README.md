# Windesign OS — Hostinger VPS migration

This branch serves the React UI and Express API from one Node process. Data lives
in a persistent local SQLite file via the existing libSQL driver; Turso Cloud is
not needed on the destination. The existing Google sign-in and email allowlist
remain required in production.

## Current target and prerequisites

- User-designated VPS: `189.72.183.155`.
- Domain/subdomain: still needs to be supplied. `gem-hr.vercel.app` belongs to
  Vercel and cannot be pointed at Hostinger as a user-controlled domain.
- Inspect OS, available disk/RAM, existing services, Docker, reverse proxy and
  listening ports before making server changes. Do not reinstall or overwrite
  other sites. The proposed app port is loopback-only `18787`.
- SSH access must work, or the Hostinger MCP server must be available in the
  current session. Merely installing the connector does not expose tools until
  the host reloads its configured MCP servers.

## Database export and recovery

Run from the repository with the source credentials supplied in the environment:

```sh
node --env-file=/secure/path/source.env scripts/backup-database.mjs /secure/new-backup-directory
```

This opens a read transaction against the source, exports every application
table, builds a new SQLite database, compares each table's row-content checksum,
and runs SQLite integrity validation. The destination must be new. Source data
is never changed. Output includes `windesign.db` and `manifest.json`.

The database contains HR and financial information. Keep it outside the source
repository, web root and container image. Transfer it only to the verified VPS.
Make another final snapshot immediately before cutover, after stopping writes
on the old app. Initial backup is not a guarantee against later changes.

## Install the isolated app

1. Confirm access and inspect the existing VPS first. Install Docker only if
   required and compatible with its current setup.
2. Put a source release at `/opt/windesign-os/releases/<release>`. Keep persistent
   files at `/opt/windesign-os/data` and configuration at
   `/opt/windesign-os/shared/runtime.env`.
3. Copy the verified database to `/opt/windesign-os/data/windesign.db`. Give the
   container's `node` user (UID 1000) access to that directory (0700) and file
   (0600). Do not overwrite an existing destination database without reviewing
   and backing it up first.
4. Populate `runtime.env.example` with the existing Google OAuth client ID and
   allowed email list. Do not copy Turso credentials. Protect the real file with
   mode 0600. Confirm frontend/backend IDs and allowed emails match.
5. From the source release, build and start:

```sh
docker compose --env-file /opt/windesign-os/shared/runtime.env -f deploy/hostinger/compose.yml up -d --build
curl --fail http://127.0.0.1:18787/api/health
```

Expected health: `ok:true`, `db:sqlite`, `authEnabled:true`. An unauthenticated
request to `/api/state` must return 401. Never expose an open-mode test server.
The image has a read-only root filesystem; only its data mount and `/tmp` are
writable. No public database port is opened.

## Domain, HTTPS and sign-in

Use the existing reverse proxy if present. The nginx example is a starting
template, not a command to overwrite the server's configuration. Configure the
approved domain, HTTPS certificate, and proxy to `127.0.0.1:18787`.

Add the exact new HTTPS origin to the existing Google OAuth Web Client's
Authorized JavaScript Origins in Google Cloud. This is necessary for Google
Sign-In on the new hostname. Preserve old origins during verification. No new
Google account access or broader email allowlist is needed.

Inspect DNS before editing. Preserve MX, SPF, DKIM, DMARC and verification
records. Change only the agreed app hostname. Verify HTTPS and sign-in with an
allowed account before sharing the new URL.

## Acceptance and backups

- Confirm all 12 table checksums against the final migration manifest.
- Check invoice numbers, clients, employees, documents, payroll and settings.
- Test creating/editing/duplicating an invoice and adding a client with isolated
  test data before cutover. Confirm saving and refresh persistence.
- Confirm unauthenticated access is denied and the email allowlist still applies.
- Configure a daily consistent backup using `scripts/backup-database.mjs` inside
  the running container with a new directory under `/data/backups/`. Copy backups
  off the VPS to a user-approved destination; backups on the same disk alone do
  not cover disk or server loss. Test restore and document retention.

## Cutover and rollback

Keep Vercel, Turso and the prior source release until acceptance is complete.
There must be only one writable app during cutover. Record the final export
timestamp, manifest checksum, source commit, target image and new URL.

If the destination fails before accepting writes, restore the prior verified
release/database pair. After new writes exist on the VPS, take a fresh backup
and reconcile them before moving back; never replace a newer database with the
initial snapshot. Retiring Turso or deleting any old deployment is a separate,
explicit step. The existing Vercel billing block remains a separate account issue.
