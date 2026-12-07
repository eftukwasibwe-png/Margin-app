#!/usr/bin/env node
// The Margin anchors vault: the owner's Degrees anchors, encrypted so they can sit in this public repo.
// The Android app writes vault/anchors.json in the same format (Web Crypto); the Degrees editor reads it with this script.
// Format: {"v":1,"alg":"AES-256-GCM","kdf":"PBKDF2-SHA256","iter":n,"salt":b64,"iv":b64,"ct":b64 (ciphertext + 16-byte tag),"updatedAt":ISO}
// The plaintext is {"items":[...],"updatedAt":ISO}. The passphrase comes from the MARGIN_VAULT_KEY environment variable, never an argument.
//   node tools/vault.mjs decrypt vault/anchors.json            prints the plaintext JSON
//   node tools/vault.mjs encrypt vault/anchors.json plain.json  writes the vault (keeps its salt if the file exists)
import {readFileSync, writeFileSync, existsSync, mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {pbkdf2Sync, createCipheriv, createDecipheriv, randomBytes} from 'node:crypto';

const ITER = 310000;
const [cmd, vaultPath, plainPath] = process.argv.slice(2);
const pass = process.env.MARGIN_VAULT_KEY;
const fail = m => { console.error('vault: ' + m); process.exit(1); };
if (!pass) fail('set MARGIN_VAULT_KEY');
if (!vaultPath || !['decrypt', 'encrypt'].includes(cmd)) fail('usage: decrypt <vault> | encrypt <vault> <plain.json>');
const key = (salt, iter) => pbkdf2Sync(pass.normalize('NFC'), salt, iter, 32, 'sha256');

if (cmd === 'decrypt') {
  const v = JSON.parse(readFileSync(vaultPath, 'utf8'));
  if (v.v !== 1 || v.alg !== 'AES-256-GCM') fail('unknown vault format');
  const buf = Buffer.from(v.ct, 'base64');
  const d = createDecipheriv('aes-256-gcm', key(Buffer.from(v.salt, 'base64'), v.iter), Buffer.from(v.iv, 'base64'));
  d.setAuthTag(buf.subarray(buf.length - 16));
  let out;
  try { out = Buffer.concat([d.update(buf.subarray(0, buf.length - 16)), d.final()]).toString('utf8'); }
  catch { fail('wrong passphrase or damaged vault'); }
  process.stdout.write(JSON.stringify(JSON.parse(out), null, 2) + '\n');
} else {
  if (!plainPath) fail('encrypt needs the plaintext JSON file');
  const plain = JSON.parse(readFileSync(plainPath, 'utf8'));
  if (!Array.isArray(plain.items) || !plain.updatedAt) fail('plaintext must be {"items":[...],"updatedAt":"..."}');
  let salt = randomBytes(16), iter = ITER;
  if (existsSync(vaultPath)) { try { const o = JSON.parse(readFileSync(vaultPath, 'utf8')); if (o.salt) { salt = Buffer.from(o.salt, 'base64'); iter = o.iter || ITER; } } catch {} }
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(salt, iter), iv);
  const ct = Buffer.concat([c.update(JSON.stringify({items: plain.items, updatedAt: plain.updatedAt}), 'utf8'), c.final(), c.getAuthTag()]);
  const v = {v: 1, alg: 'AES-256-GCM', kdf: 'PBKDF2-SHA256', iter, salt: salt.toString('base64'), iv: iv.toString('base64'), ct: ct.toString('base64'), updatedAt: plain.updatedAt};
  mkdirSync(dirname(vaultPath), {recursive: true});
  writeFileSync(vaultPath, JSON.stringify(v, null, 2) + '\n');
}
