import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export interface JwtPayloadData {
  userId: string;
  email: string;
}

export const createJwt = (payload: JwtPayloadData): string => {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
};

export const verifyJwt = (token: string): JwtPayloadData => {
  return jwt.verify(token, env.JWT_SECRET) as JwtPayloadData;
};
