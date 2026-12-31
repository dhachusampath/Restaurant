import { Request, Response } from 'express';
import { pool } from '../config/db.js';
import { hashPassword, verifyPassword, generateToken } from '../utils/authUtils.js';
import type { Staff, StaffRole } from '../models/posModels.js';

const VALID_ROLES: readonly StaffRole[] = ['ADMIN', 'MANAGER', 'WAITER', 'KITCHEN'];
const MIN_PASSWORD_LENGTH = 8;

function getPgErrorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

export async function registerStaffHandler(req: Request, res: Response) {
  try {
    const rawUsername = req.body?.username;
    const password = req.body?.password;
    const rawRole = req.body?.role;

    if (
      typeof rawUsername !== 'string' ||
      typeof password !== 'string' ||
      typeof rawRole !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        error: 'username, password, and role must be strings',
      });
    }

    const username = rawUsername.trim().toLowerCase();
    const role = rawRole.trim().toUpperCase() as StaffRole;

    if (!username || !password || !role) {
      return res.status(400).json({
        success: false,
        error: 'Missing username, password, or role',
      });
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        success: false,
        error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`,
      });
    }

    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        error: `Invalid role. Allowed roles: ${VALID_ROLES.join(', ')}`,
      });
    }

    const passwordHash = await hashPassword(password);

    const result = await pool.query<Pick<Staff, 'id' | 'username' | 'role'>>(
      `INSERT INTO staff (username, password_hash, role)
       VALUES ($1, $2, $3)
       RETURNING id, username, role`,
      [username, passwordHash, role]
    );

    return res.status(201).json({
      success: true,
      message: 'Staff registered successfully',
      staff: result.rows[0],
    });
  } catch (error: unknown) {
    if (getPgErrorCode(error) === '23505') {
      return res.status(409).json({
        success: false,
        error: 'Username already exists',
      });
    }

    console.error('registerStaffHandler error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
}

export async function loginStaffHandler(req: Request, res: Response) {
  try {
    const rawUsername = req.body?.username;
    const password = req.body?.password;

    if (typeof rawUsername !== 'string' || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Username and password are required',
      });
    }

    const username = rawUsername.trim().toLowerCase();

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        error: 'Username and password are required',
      });
    }

    const result = await pool.query<
      Required<Pick<Staff, 'id' | 'username' | 'password_hash' | 'role'>>
    >(
      `SELECT id, username, password_hash, role
       FROM staff
       WHERE username = $1`,
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
      });
    }

    const staff = result.rows[0];
    const isMatch = await verifyPassword(password, staff.password_hash);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
      });
    }

    const token = generateToken({
      id: staff.id,
      username: staff.username,
      role: staff.role,
    });

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      staff: {
        id: staff.id,
        username: staff.username,
        role: staff.role,
      },
    });
  } catch (error: unknown) {
    console.error('loginStaffHandler error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
}