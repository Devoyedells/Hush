import { Injectable, ServiceUnavailableException } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { KeepAliveService } from './keep-alive.service.js'

@Injectable()
export class HealthService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly keepAlive: KeepAliveService,
  ) {}

  live() {
    return {
      status: 'ok',
      service: 'hush-api',
      uptimeSeconds: Math.floor(process.uptime()),
      checkedAt: new Date().toISOString(),
    }
  }

  async readiness() {
    try {
      await this.dataSource.query('SELECT 1')
      return { ...this.live(), database: 'up' }
    } catch {
      throw new ServiceUnavailableException({
        status: 'degraded',
        service: 'hush-api',
        database: 'down',
        checkedAt: new Date().toISOString(),
      })
    }
  }

  async status() {
    let postgres = 'connected'
    try {
      await this.dataSource.query('SELECT 1')
    } catch {
      postgres = 'unavailable'
    }
    return {
      status: postgres === 'connected' ? 'ok' : 'error',
      service: 'hush-api',
      uptime: process.uptime(),
      checks: { postgres },
      keepAlive: this.keepAlive.state(),
      checkedAt: new Date().toISOString(),
    }
  }
}
