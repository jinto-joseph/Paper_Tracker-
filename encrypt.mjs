import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline';

const SOURCE_PATH = path.resolve('private/paper_tracker.html');
const OUTPUT_PATH = path.resolve('vault.enc.json');
const ITERATIONS = 1000000;

async function promptPassword(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (ans) => {
      rl.close();
      resolve(ans);
    });
  });
}

async function main() {
  if (!fs.existsSync(SOURCE_PATH)) {
    console.error(`Missing source file: ${SOURCE_PATH}`);
    process.exit(1);
  }

  let password = process.env.VAULT_PASS || '';
  if (!password) {
    password = await promptPassword('Enter 4-digit lock PIN (or password >= 4 chars): ');
  }
  password = password.trim();

  if (password.length < 4) {
    console.error('Lock code must be at least 4 characters long (e.g. 2707).');
    process.exit(1);
  }

  const plaintext = fs.readFileSync(SOURCE_PATH);
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync(password, salt, ITERATIONS, 32, 'sha256');

  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  const ctWithTag = Buffer.concat([enc, tag]);

  const payload = {
    v: 1,
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iter: ITERATIONS,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    ct: ctWithTag.toString('base64'),
    updatedAt: new Date().toISOString()
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(payload));
  console.log(`Encrypted ${SOURCE_PATH} (${plaintext.length} bytes) -> ${OUTPUT_PATH} (${fs.statSync(OUTPUT_PATH).size} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
