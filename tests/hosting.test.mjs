import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createClient } from '@libsql/client'

const run = (code, env) => spawnSync(process.execPath, ['--input-type=module','-e',code], {
  cwd:new URL('..',import.meta.url), env:{...process.env,NODE_ENV:'production',GOOGLE_CLIENT_ID:'',ALLOWED_EMAILS:'',DATABASE_URL:'',TURSO_DATABASE_URL:'',TURSO_AUTH_TOKEN:'',...env}, encoding:'utf8', timeout:10000,
})
test('Production refuses an open login configuration or missing local database', () => {
  assert.notEqual(run("await import('./server/auth.js')",{}).status,0)
  assert.notEqual(run("await import('./server/auth.js')",{GOOGLE_CLIENT_ID:'test-client'}).status,0)
  assert.equal(run("await import('./server/auth.js')",{GOOGLE_CLIENT_ID:'test-client',ALLOWED_EMAILS:'test@example.com'}).status,0)
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'windesign-missing-'))
  try {
    const missing=path.join(dir,'missing.db')
    const r=run("await import('./server/db.js')",{DATABASE_URL:'file:'+missing})
    assert.notEqual(r.status,0);assert.match(r.stderr,/Production SQLite database is missing/)
    assert.equal(fs.existsSync(missing),false)
  } finally {fs.rmSync(dir,{recursive:true})}
})
test('A restored local database runs with no Turso token and takes precedence over legacy URL', async () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'windesign-hosting-'))
  const file=path.join(dir,'restored.db')
  const db=createClient({url:'file:'+file})
  await db.execute('CREATE TABLE settings (id INTEGER PRIMARY KEY, data TEXT NOT NULL)')
  await db.execute({sql:'INSERT INTO settings VALUES (1,?)',args:['{"company":{"name":"Restore test"}}']})
  db.close()
  try {
    const r=run("const {client,databaseKind}=await import('./server/db.js');const r=await client.execute('SELECT data FROM settings');if(databaseKind!=='sqlite'||JSON.parse(r.rows[0].data).company.name!=='Restore test')process.exitCode=1;client.close()",{DATABASE_URL:'file:'+file,TURSO_DATABASE_URL:'libsql://invalid.example',TURSO_AUTH_TOKEN:'must-not-be-used'})
    assert.equal(r.status,0,r.stderr)
  } finally {fs.rmSync(dir,{recursive:true})}
})
