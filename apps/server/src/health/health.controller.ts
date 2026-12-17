import { Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js'
import { HealthService } from './health.service.js'
import { SuperadminGuard } from './superadmin.guard.js'
import { KeepAliveService } from './keep-alive.service.js'

@Controller()
export class ApiRootController {
  @Get()
  getWelcome() {
    return {
      name: 'Hush API',
      status: 'online',
      api: '/api',
      health: '/api/health',
      healthStatus: '/health/data.json',
      readiness: '/health/ready.json',
      liveness: '/health/live.json',
    }
  }
}

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthService,
    private readonly keepAlive: KeepAliveService,
  ) {}

  @Get()
  readiness() {
    return this.health.readiness()
  }

  @Get('live')
  liveness() {
    return this.health.live()
  }

  @Get('data')
  status() {
    return this.health.status()
  }

  @Get('keep-alive')
  @UseGuards(JwtAuthGuard, SuperadminGuard)
  keepAliveState() {
    return this.keepAlive.state()
  }

  @Post('keep-alive/toggle')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, SuperadminGuard)
  toggleKeepAlive() {
    return this.keepAlive.toggle()
  }

  @Post('ping')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, SuperadminGuard)
  pingNow() {
    return this.keepAlive.manualPing()
  }
}

@Controller()
export class PublicHealthController {
  constructor(private readonly health: HealthService) {}

  @Get('health/live.json')
  liveData() {
    return this.health.live()
  }

  @Get('health/ready.json')
  readyData() {
    return this.health.readiness()
  }

  @Get('health/data.json')
  statusData() {
    return this.health.status()
  }
}
