import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { IAuthRepository } from '../../domain/auth.repository.interface';

const INACTIVITY_LIMIT_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class RefreshTokenUseCase {
  constructor(
    @Inject(IAuthRepository)
    private readonly authRepository: IAuthRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async execute(userId: string, refreshToken: string) {
    const user = await this.authRepository.findById(userId);
    if (!user || !user.refreshToken || !user.activo || user.deletedAt) {
      throw new UnauthorizedException('Acceso denegado');
    }

    if (
      Date.now() - new Date(user.lastActivityAt).getTime() >
      INACTIVITY_LIMIT_MS
    ) {
      await this.authRepository.updateRefreshToken(user.id, null);
      throw new UnauthorizedException('Sesión expirada por inactividad');
    }

    const isRefreshTokenValid = await bcrypt.compare(
      refreshToken,
      user.refreshToken,
    );
    if (!isRefreshTokenValid) {
      // Revocar inmediatamente en caso de sospecha de robo o reutilización
      await this.authRepository.updateRefreshToken(user.id, null);
      throw new UnauthorizedException('Acceso denegado');
    }

    const payload = {
      sub: user.id,
      email: user.email,
      nombre: user.nombre,
      rol: user.rol,
    };

    const newAccessToken = this.jwtService.sign(payload, {
      secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn: '24h',
    });

    const newRefreshToken = this.jwtService.sign(
      { sub: user.id },
      {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: '24h',
      },
    );

    const saltRounds = 10;
    const hashedRefreshToken = await bcrypt.hash(newRefreshToken, saltRounds);
    await this.authRepository.updateRefreshToken(user.id, hashedRefreshToken);

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      user: {
        id: user.id,
        email: user.email,
        nombre: user.nombre,
        rol: user.rol,
      },
    };
  }
}
