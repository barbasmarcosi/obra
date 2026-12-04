const fs=require('node:fs'),path=require('node:path');
const schema=[
'CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,hash TEXT NOT NULL)',
'CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES users(id),expires BIGINT NOT NULL)',
'CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES users(id),width INTEGER,height INTEGER,visual TEXT)',
'CREATE TABLE IF NOT EXISTS sites(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES users(id),slug TEXT UNIQUE NOT NULL,draft TEXT NOT NULL,published TEXT,expires BIGINT,requested INTEGER DEFAULT 0,verified TEXT)',
'CREATE TABLE IF NOT EXISTS events(name TEXT,day TEXT,session TEXT,layout TEXT)',
'CREATE TABLE IF NOT EXISTS activations(ref TEXT PRIMARY KEY,site TEXT NOT NULL REFERENCES sites(id),at BIGINT NOT NULL)',
'CREATE TABLE IF NOT EXISTS media_bytes(id TEXT NOT NULL REFERENCES media(id),width INTEGER NOT NULL,data BYTEA NOT NULL,PRIMARY KEY(id,width))',
'CREATE TABLE IF NOT EXISTS site_views(site TEXT NOT NULL REFERENCES sites(id),view_id TEXT NOT NULL,day TEXT NOT NULL,contact INTEGER NOT NULL DEFAULT 0,channel TEXT NOT NULL,PRIMARY KEY(site,view_id))',
'CREATE TABLE IF NOT EXISTS cover_videos(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES users(id),width INTEGER NOT NULL,height INTEGER NOT NULL,duration REAL NOT NULL,data BYTEA NOT NULL)',
'CREATE TABLE IF NOT EXISTS billing_orders(id TEXT PRIMARY KEY,site TEXT NOT NULL REFERENCES sites(id),owner TEXT NOT NULL REFERENCES users(id),mode TEXT NOT NULL,amount BIGINT NOT NULL,created BIGINT NOT NULL,provider_id TEXT UNIQUE,checkout_url TEXT,status TEXT NOT NULL,applied BIGINT,review INTEGER NOT NULL DEFAULT 0)',
'CREATE INDEX IF NOT EXISTS obra_billing_site ON billing_orders(site,created)',
'CREATE INDEX IF NOT EXISTS obra_cover_video_owner ON cover_videos(owner)',
'CREATE INDEX IF NOT EXISTS obra_site_views_day ON site_views(site,day)',
'CREATE INDEX IF NOT EXISTS obra_sites_owner ON sites(owner)',
'CREATE INDEX IF NOT EXISTS obra_media_owner ON media(owner)',
'CREATE INDEX IF NOT EXISTS obra_sessions_owner ON sessions(owner)'
];
async function connect(dir){if(process.env.REQUIRE_DATABASE==='1'&&!process.env.DATABASE_URL)throw Error('Persistent database required');
if(process.env.DATABASE_URL){const {Pool,types}=require('pg');types.setTypeParser(20,x=>Number(x));const pool=new Pool({connectionString:process.env.DATABASE_URL,max:4,connectionTimeoutMillis:15000,idleTimeoutMillis:10000});pool.on('error',()=>console.error('Postgres idle connection error'));const sql=(s)=>{let i=0;return s.replace(/\?/g,()=>'$'+(++i))};const adapter=c=>({q:async(s,...v)=>(await c.query(sql(s),v)).rows[0],all:async(s,...v)=>(await c.query(sql(s),v)).rows,run:async(s,...v)=>c.query(sql(s),v)});const api=adapter(pool);const transaction=async(fn)=>{const c=await pool.connect();try{await c.query('BEGIN');const out=await fn(adapter(c));await c.query('COMMIT');return out}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}};try{await transaction(async t=>{await t.run('SELECT pg_advisory_xact_lock(6120312)');for(const s of schema)await t.run(s)})}catch(e){await pool.end();throw e}return {...api,transaction,persistent:true,close:()=>pool.end()}}
const {DatabaseSync}=require('node:sqlite');fs.mkdirSync(dir,{recursive:true});const db=new DatabaseSync(path.join(dir,'obra.sqlite'));db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON');for(const s of schema)db.exec(s);if(!db.prepare('PRAGMA table_info(media)').all().some(x=>x.name==='visual'))db.exec('ALTER TABLE media ADD COLUMN visual TEXT');const api={q:(s,...v)=>db.prepare(s).get(...v),all:(s,...v)=>db.prepare(s).all(...v),run:(s,...v)=>db.prepare(s).run(...v)};let queue=Promise.resolve();const transaction=fn=>{const task=queue.then(async()=>{db.exec('BEGIN IMMEDIATE');try{const out=await fn(api);db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}});queue=task.catch(()=>{});return task};return {...api,transaction,persistent:false,close:()=>db.close()}}
async function bytes(store,dir,id,w=0){const width=[480,800,1200].includes(Number(w))?Number(w):0;let row=await store.q('SELECT data FROM media_bytes WHERE id=? AND width=?',id,width);if(!row&&width)row=await store.q('SELECT data FROM media_bytes WHERE id=? AND width=0',id);if(row)return Buffer.from(row.data);if(store.persistent)return null;const original=path.join(dir,'media',id+'.webp'),variant=path.join(dir,'media',id+'-'+width+'.webp');const file=width&&fs.existsSync(variant)?variant:original;return fs.existsSync(file)?fs.readFileSync(file):null}
module.exports={connect,bytes};
