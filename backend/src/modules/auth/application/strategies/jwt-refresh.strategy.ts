import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

interface JwtRefreshPayload {
  sub: string;
}

function extractRefreshToken(req: Request): string | null {
  const cookies = req?.cookies as Record<string, unknown> | undefined;
  if (cookies && typeof cookies.refreshToken === 'string') {
    return cookies.refreshToken;
  }
  const headerToken = req?.headers?.['x-refresh-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) {
    return headerToken.trim();
  }
  if (req?.headers?.cookie) {
    const rawCookies = req.headers.cookie.split(';');
    const refreshCookie = rawCookies.find((c) =>
      c.trim().startsWith('refreshToken='),
    );
    if (refreshCookie) {
      const idx = refreshCookie.indexOf('=');
      return idx !== -1 ? refreshCookie.slice(idx + 1) : null;
    }
  }
  return null;
}

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([extractRefreshToken]),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      passReqToCallback: true,
    });
  }

  validate(req: Request, payload: JwtRefreshPayload) {
    if (!payload || !payload.sub) {
      throw new UnauthorizedException('Refresh Token inválido o expirado');
    }

    const refreshToken = extractRefreshToken(req);
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh Token ausente');
    }

    return { id: payload.sub, refreshToken };
  }
}
