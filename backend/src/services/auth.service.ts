import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { User, IUser } from '../models/user.model';
import { createJwt } from '../utils/jwt';
import { sendVerificationEmail } from './email.service';

export const registerUser = async (name: string, email: string, password: string): Promise<IUser> => {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new Error('User already exists with this email');
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const verificationToken = crypto.randomBytes(32).toString('hex');
  const verificationTokenExpires = new Date(Date.now() + 1000 * 60 * 60 * 24);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    verificationToken,
    verificationTokenExpires,
    isVerified: false
  });

  await sendVerificationEmail(email, verificationToken, name);
  return user;
};

export const verifyEmailToken = async (token: string): Promise<IUser> => {
  const user = await User.findOne({ verificationToken: token, verificationTokenExpires: { $gt: new Date() } });
  if (!user) {
    throw new Error('Invalid or expired verification token');
  }

  user.isVerified = true;
  user.verificationToken = undefined;
  user.verificationTokenExpires = undefined;
  await user.save();
  return user;
};

export const loginUser = async (email: string, password: string): Promise<string> => {
  const user = await User.findOne({ email });
  if (!user) {
    throw new Error('Invalid credentials');
  }
  if (!user.isVerified) {
    throw new Error('Email address has not been verified');
  }
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new Error('Invalid credentials');
  }
  return createJwt({ userId: user.id, email: user.email });
};
