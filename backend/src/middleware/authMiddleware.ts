import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../utils/authUtils.js';

export type StaffRole = 'ADMIN' | 'MANAGER' | 'WAITER' | 'KITCHEN';

export interface JwtPayload {
  id: number;
  username: string;
  role: StaffRole;
}

declare global {
  namespace Express {
    interface Request {
      staff?: JwtPayload;
    }
  }
}

export function verifyJWT(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Access denied: no token provided' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    req.staff = decoded;
    return next();
  } catch {
    return res.status(403).json({ success: false, error: 'Invalid or expired token' });
  }
}

export function requireRole(allowedRoles: StaffRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.staff || !allowedRoles.includes(req.staff.role)) {
      return res.status(403).json({ success: false, error: 'Forbidden: insufficient permissions' });
    }
    return next();
  };
}