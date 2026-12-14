import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Keep local <repo>/uploads by default; override via UPLOADS_DIR in cloud deployments
export const UPLOADS_DIR = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.resolve(__dirname, '../../../uploads');

export const THUMBNAILS_DIR = path.join(UPLOADS_DIR, 'thumbnails');
