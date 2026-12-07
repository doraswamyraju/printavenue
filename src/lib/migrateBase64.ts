import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { readTable, writeTable } from './db';

const DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i;

function extractIfHeavyBase64(val: unknown, uploadsDir: string): string | null {
  if (typeof val !== 'string' || val.length < 4096 || !val.startsWith('data:image/')) {
    return null;
  }
  const match = val.match(DATA_URL_RE);
  if (!match) return null;

  const extRaw = match[1].toLowerCase();
  const ext = extRaw === 'jpeg' ? 'jpg' : extRaw;
  const buffer = Buffer.from(match[2], 'base64');
  const hash = crypto.createHash('sha1').update(buffer).digest('hex').slice(0, 16);
  const filename = `asset_${hash}.${ext}`;
  const filePath = path.join(uploadsDir, filename);

  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, buffer);
  }
  return `/uploads/${filename}`;
}

function walkAndExtract(node: any, uploadsDir: string): boolean {
  if (!node || typeof node !== 'object') return false;
  let mutated = false;

  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      const replacement = extractIfHeavyBase64(node[i], uploadsDir);
      if (replacement) {
        node[i] = replacement;
        mutated = true;
      } else if (typeof node[i] === 'object' && node[i] !== null) {
        if (walkAndExtract(node[i], uploadsDir)) mutated = true;
      }
    }
    return mutated;
  }

  for (const key of Object.keys(node)) {
    const val = node[key];
    const replacement = extractIfHeavyBase64(val, uploadsDir);
    if (replacement) {
      node[key] = replacement;
      mutated = true;
    } else if (typeof val === 'object' && val !== null) {
      if (walkAndExtract(val, uploadsDir)) mutated = true;
    }
  }
  return mutated;
}

/**
 * Extracts large embedded raster Base64 images out of products.json and orders.json
 * into deduplicated files under public/uploads/ so API payloads remain tiny and fast.
 */
export function migrateInlineBase64Assets(): void {
  try {
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const products = readTable('products');
    if (products.length > 0 && walkAndExtract(products, uploadsDir)) {
      writeTable('products', products);
    }

    const orders = readTable('orders');
    if (orders.length > 0 && walkAndExtract(orders, uploadsDir)) {
      writeTable('orders', orders);
    }
  } catch (err) {
    console.warn('Base64 asset migration skipped due to error:', err);
  }
}
