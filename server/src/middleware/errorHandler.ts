import { Request, Response, NextFunction } from 'express';

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  // Log full error for diagnostics
  console.error('API Error:', err);

  const status = err.status || 500;
  const message = err.publicMessage || 'Something went wrong. Please try again.';
  const code = err.code || (status === 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR');

  res.status(status).json({
    success: false,
    error: message,
    code,
  });
}
