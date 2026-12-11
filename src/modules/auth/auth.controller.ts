import { Request, Response } from 'express';
import { env } from '../../config/env';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendSuccess } from '../../utils/response';
import { LoginInput, RegisterInput } from './auth.schema';
import { getCurrentUser, loginUser, registerUser } from './auth.service';

function getCookieOptions() {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.NODE_ENV === 'production' ? ('none' as const) : ('lax' as const),
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

export const registerController = asyncHandler(async (req: Request, res: Response) => {
  const result = await registerUser(req.body as RegisterInput);
  res.cookie(env.COOKIE_NAME, result.token, getCookieOptions());
  sendCreated(res, { user: result.user });
});

export const loginController = asyncHandler(async (req: Request, res: Response) => {
  const result = await loginUser(req.body as LoginInput);
  res.cookie(env.COOKIE_NAME, result.token, getCookieOptions());
  sendSuccess(res, { user: result.user });
});

export const logoutController = asyncHandler(async (_req: Request, res: Response) => {
  const { httpOnly, secure, sameSite, path } = getCookieOptions();
  res.clearCookie(env.COOKIE_NAME, { httpOnly, secure, sameSite, path });
  sendSuccess(res, { message: 'Logged out successfully' });
});

export const meController = asyncHandler(async (req: Request, res: Response) => {
  const user = await getCurrentUser(req.user!.id);
  sendSuccess(res, { user });
});
