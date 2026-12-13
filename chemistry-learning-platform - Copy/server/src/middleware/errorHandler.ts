import { ErrorRequestHandler, RequestHandler } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { HttpError } from '../utils/http';

export const notFound: RequestHandler = (_req, res) => { res.status(404).json({ error: 'not_found' }); };

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const i of err.issues) { const k = i.path.join('.') || 'form'; if (!fields[k]) fields[k] = i.message; }
    return res.status(400).json({ error: 'validation', fields });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.code, fields: err.fields });
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'file_too_large' : 'invalid_file' });
  }
  if (err?.code === '23505') return res.status(409).json({ error: 'validation', fields: { username: 'username_taken' } });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'validation' });
  console.error(err); // details stay on the server, the client only gets a safe message
  return res.status(500).json({ error: 'server_error' });
};
