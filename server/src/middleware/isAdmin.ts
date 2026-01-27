import { Request, Response, NextFunction } from 'express';

export function isAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user && req.user.userType === 'admin') {
    return next();
  }
  return res.status(403).json({ error: 'Admin access required' });
}
