import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AuthModule } from '../auth/auth.module.js'
import { ApiRootController, HealthController, PublicHealthController } from './health.controller.js'
import { HealthSettingsEntity } from './health-settings.entity.js'
import { HealthService } from './health.service.js'
import { KeepAliveService } from './keep-alive.service.js'
import { SuperadminGuard } from './superadmin.guard.js'

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([HealthSettingsEntity])],
  controllers: [ApiRootController, HealthController, PublicHealthController],
  providers: [HealthService, KeepAliveService, SuperadminGuard],
})
export class HealthModule {}
