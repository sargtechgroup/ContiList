import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'contilist.db');
const backupsDir = path.join(__dirname, 'backups');
fs.mkdirSync(backupsDir, { recursive: true });

function deriveKey() {
  const secret =
    process.env.BACKUP_ENCRYPTION_KEY ||
    process.env.JWT_SECRET ||
    'contilist-local-backup-key';
  return crypto.scryptSync(secret, 'contilist-db-backup-salt-v1', 32);
}

export function runEncryptedBackup() {
  if (!fs.existsSync(dbPath)) return null;
  const key = deriveKey();
  const iv = crypto.randomBytes(12);
  const plain = fs.readFileSync(dbPath);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();

  // Format: [12-byte IV][16-byte GCM Auth Tag][Ciphertext]
  const payload = Buffer.concat([iv, tag, encrypted]);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filename = `contilist-${stamp}.db.enc`;
  const outPath = path.join(backupsDir, filename);
  fs.writeFileSync(outPath, payload);

  // Rolling retention: keep latest 14 backups
  const files = fs
    .readdirSync(backupsDir)
    .filter((f) => f.endsWith('.db.enc'))
    .sort()
    .reverse();
  for (const old of files.slice(14)) {
    fs.unlinkSync(path.join(backupsDir, old));
  }

  return {
    filename,
    sizeBytes: payload.length,
    createdAt: new Date().toISOString(),
  };
}

export function listEncryptedBackups() {
  if (!fs.existsSync(backupsDir)) return [];
  return fs
    .readdirSync(backupsDir)
    .filter((f) => f.endsWith('.db.enc'))
    .sort()
    .reverse()
    .map((filename) => {
      const stat = fs.statSync(path.join(backupsDir, filename));
      return {
        filename,
        sizeBytes: stat.size,
        createdAt: stat.mtime.toISOString(),
      };
    });
}

export function scheduleDailyBackups() {
  // Ensure at least one encrypted backup exists on startup
  if (listEncryptedBackups().length === 0) {
    try {
      runEncryptedBackup();
    } catch {
      // ignore initial backup failure
    }
  }
  const timer = setInterval(() => {
    try {
      runEncryptedBackup();
    } catch {
      // ignore scheduled error
    }
  }, 24 * 60 * 60 * 1000);
  if (timer.unref) timer.unref();
}
