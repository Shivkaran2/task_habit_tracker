import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { User, IUser } from '../models/user.model';
import { createJwt } from '../utils/jwt';
import { sendVerificationEmail } from './email.service';

export const registerUser = async (name: string, email: string, password: string): Promise<IUser> => {
  // eslint-disable-next-line no-console
  console.log(`[AUTH] [SIGNUP] Start registerUser for email=${email ?? 'N/A'}`);

  try {
    if (!name || !email || !password) {
      // eslint-disable-next-line no-console
      console.warn('[AUTH] [SIGNUP] Validation failure: required fields missing');
      throw new Error('Name, email and password are required');
    }

    // eslint-disable-next-line no-console
    console.log(`[AUTH] [SIGNUP] Checking existing user for email=${email}`);
    const existing = await User.findOne({ email });
    if (existing) {
      // eslint-disable-next-line no-console
      console.warn(`[AUTH] [SIGNUP] Existing user found for email=${email}`);
      throw new Error('User already exists');
    }

    // eslint-disable-next-line no-console
    console.log('[AUTH] [SIGNUP] Hashing password');
    const hashedPassword = await bcrypt.hash(password, 12);
    // eslint-disable-next-line no-console
    console.log('[AUTH] [SIGNUP] Password hashing successful');

    // eslint-disable-next-line no-console
    console.log('[AUTH] [SIGNUP] Generating verification token');
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenExpires = new Date(Date.now() + 1000 * 60 * 60 * 24);
    // eslint-disable-next-line no-console
    console.log('[AUTH] [SIGNUP] Verification token generated');

    try {
      // eslint-disable-next-line no-console
      console.log(`[MAIL] [SIGNUP] Sending verification email to ${email}`);
      await sendVerificationEmail(email, verificationToken, name);
      // eslint-disable-next-line no-console
      console.log(`[MAIL] [SIGNUP] Verification email sent to ${email}`);
    } catch (mailError) {
      // eslint-disable-next-line no-console
      console.error(`[MAIL] [SIGNUP ERROR] Failed to send verification email to ${email}`, mailError);
      throw new Error('Failed to send verification email');
    }

    // eslint-disable-next-line no-console
    console.log('[DB] [SIGNUP] Creating user document after email send success');
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      verificationToken,
      verificationTokenExpires,
      isVerified: false
    });
    // eslint-disable-next-line no-console
    console.log(`[DB] [SIGNUP] User document saved with id=${user.id}`);

    // eslint-disable-next-line no-console
    console.log(`[AUTH] [SIGNUP] Completed successfully for email=${email}`);
    return user;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(`[AUTH] [SIGNUP ERROR] registerUser failed for email=${email ?? 'N/A'}`, error);
    throw error;
  }
};

export const verifyEmailToken = async (token: string): Promise<IUser> => {
  // eslint-disable-next-line no-console
  console.log('[AUTH] [VERIFY] Start verifyEmailToken');
  try {
    const user = await User.findOne({ verificationToken: token, verificationTokenExpires: { $gt: new Date() } });
    if (!user) {
      // eslint-disable-next-line no-console
      console.warn('[AUTH] [VERIFY] Invalid or expired token');
      throw new Error('Invalid or expired verification token');
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();
    // eslint-disable-next-line no-console
    console.log(`[DB] [VERIFY] User verification saved for userId=${user.id}`);
    return user;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[AUTH] [VERIFY ERROR] verifyEmailToken failed', error);
    throw error;
  }
};

export const loginUser = async (email: string, password: string): Promise<string> => {
  // eslint-disable-next-line no-console
  console.log(`[AUTH] [LOGIN] Login attempt for email=${email ?? 'N/A'}`);
  try {
    if (!email || !password) {
      // eslint-disable-next-line no-console
      console.warn('[AUTH] [LOGIN] Validation failure: email or password missing');
      throw new Error('Email and password are required');
    }

    // eslint-disable-next-line no-console
    console.log(`[DB] [LOGIN] Looking up user by email=${email}`);
    const user = await User.findOne({ email });
    if (!user) {
      // eslint-disable-next-line no-console
      console.warn(`[AUTH] [LOGIN] User lookup failed for email=${email}`);
      throw new Error('User not found');
    }
    // eslint-disable-next-line no-console
    console.log(`[AUTH] [LOGIN] User lookup success userId=${user.id}`);

    if (!user.isVerified) {
      // eslint-disable-next-line no-console
      console.warn(`[AUTH] [LOGIN] Email not verified for userId=${user.id}`);
      throw new Error('Email not verified');
    }
    // eslint-disable-next-line no-console
    console.log(`[AUTH] [LOGIN] Verification check passed for userId=${user.id}`);

    const isMatch = await bcrypt.compare(password, user.password);
    // eslint-disable-next-line no-console
    console.log(`[AUTH] [LOGIN] Password comparison result=${isMatch ? 'match' : 'mismatch'}`);
    if (!isMatch) {
      throw new Error('Invalid password');
    }

    // eslint-disable-next-line no-console
    console.log(`[AUTH] [LOGIN] Generating JWT for userId=${user.id}`);
    const token = createJwt({ userId: user.id, email: user.email });
    // eslint-disable-next-line no-console
    console.log(`[AUTH] [LOGIN] Login successful for userId=${user.id}`);
    return token;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(`[AUTH] [LOGIN ERROR] loginUser failed for email=${email ?? 'N/A'}`, error);
    throw error;
  }
};
