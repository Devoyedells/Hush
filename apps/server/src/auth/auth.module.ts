import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { UserEntity } from './user.entity.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { SuperadminSeederService } from './superadmin-seeder.service.js';
import { RefreshTokenEntity } from './refresh-token.entity.js';

@Module({
  imports: [ConfigModule, TypeOrmModule.forFeature([UserEntity, RefreshTokenEntity]), JwtModule.registerAsync({ imports: [ConfigModule], inject: [ConfigService], useFactory: (config: ConfigService) => { const secret = config.get<string>('JWT_ACCESS_SECRET'); if (config.get<string>('NODE_ENV') === 'production' && (!secret || secret.startsWith('replace-with-') || secret.startsWith('your-') || secret.length < 32)) throw new Error('A long JWT_ACCESS_SECRET must be configured in production.'); return { secret: secret || 'local-hush-access-secret-change-me', signOptions: { expiresIn: config.get<string>('JWT_ACCESS_EXPIRES_IN', '15m') as never } }; } })],
  controllers: [AuthController], providers: [AuthService, JwtAuthGuard, SuperadminSeederService], exports: [AuthService, JwtModule, JwtAuthGuard],
})
export class AuthModule {}
