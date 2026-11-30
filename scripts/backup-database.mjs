// Read a consistent database snapshot and verify an independent local SQLite copy.
// Never writes to the source. Output directory must not already exist.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createClient } from '@libsql/client';

const destination = process.argv[2];
if (!destination) throw new Error('Usage: node scripts/backup-database.mjs <new-private-backup-directory>');
const dir = path.resolve(destination);
if (fs.existsSync(dir)) throw new Error('Backup destination already exists; refusing to overwrite.');
process.umask(0o077);
fs.mkdirSync(dir, {recursive:true, mode:0o700});
const url = process.env.DATABASE_URL || process.env.TURSO_DATABASE_URL;
if (!url) throw new Error('DATABASE_URL or TURSO_DATABASE_URL is required.');
const source = createClient({url, authToken:url.startsWith('file:') ? undefined : process.env.TURSO_AUTH_TOKEN});
const quote = value => '"' + String(value).replaceAll('"','""') + '"';
const digest = rows => createHash('sha256').update(JSON.stringify(rows)).digest('hex');
let local;
try {
  const tx = await source.transaction('read');
  let schema, tables;
  try {
    schema = (await tx.execute("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND sql IS NOT NULL ORDER BY type,name")).rows.map(r=>({...r}));
    tables=[];
    for (const table of schema.filter(s=>s.type==='table')) {
      const columns=(await tx.execute(`PRAGMA table_info(${quote(table.name)})`)).rows.map(r=>r.name);
      // The app uses ID + JSON rows in every table. Stop if the schema changes.
      if (JSON.stringify(columns)!==JSON.stringify(['id','data'])) throw new Error(`Unexpected schema in ${table.name}; inspect before export.`);
      const rows=(await tx.execute(`SELECT id,data FROM ${quote(table.name)} ORDER BY id`)).rows.map(r=>({id:r.id,data:r.data}));
      for (const row of rows) JSON.parse(row.data);
      tables.push({name:table.name,rows});
    }
    if (!tables.some(t=>t.name==='settings'&&t.rows.length===1)) throw new Error('App settings missing.');
    await tx.commit();
  } finally {tx.close()}
  const databasePath=path.join(dir,'windesign.db');
  local=createClient({url:'file:'+databasePath});
  const restore=await local.transaction('write');
  try {
    for (const table of schema.filter(s=>s.type==='table')) await restore.execute(table.sql);
    for (const table of tables) {
      for(let offset=0;offset<table.rows.length;offset+=100) await restore.batch(table.rows.slice(offset,offset+100).map(row=>({sql:`INSERT INTO ${quote(table.name)} (id,data) VALUES (?,?)`,args:[row.id,row.data]})));
    }
    for (const entry of schema.filter(s=>s.type!=='table')) await restore.execute(entry.sql);
    await restore.commit();
  } finally {restore.close()}
  const report=[];
  for(const table of tables) {
    const restored=(await local.execute(`SELECT id,data FROM ${quote(table.name)} ORDER BY id`)).rows.map(r=>({id:r.id,data:r.data}));
    const hash=digest(table.rows);
    if(hash!==digest(restored)) throw new Error(`Restore verification failed: ${table.name}`);
    report.push({table:table.name,rows:table.rows.length,sha256:hash});
  }
  const integrity=(await local.execute('PRAGMA integrity_check')).rows[0].integrity_check;
  if(integrity!=='ok') throw new Error('SQLite integrity check failed.');
  await local.execute('PRAGMA wal_checkpoint(TRUNCATE)');
  local.close();local=undefined;
  fs.chmodSync(databasePath,0o600);
  const manifest={createdAt:new Date().toISOString(),source:url.startsWith('file:')?'local SQLite':new URL(url).hostname,format:'SQLite',integrity,tables:report,databaseSha256:createHash('sha256').update(fs.readFileSync(databasePath)).digest('hex')};
  fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,2),{mode:0o600});
  console.log(JSON.stringify({backupDirectory:dir,verified:true,tables:report.map(({table,rows})=>({table,rows}))}));
} finally {local?.close();source.close()}
