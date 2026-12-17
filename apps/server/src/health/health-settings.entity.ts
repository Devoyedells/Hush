import { Column, Entity, PrimaryColumn } from 'typeorm'

@Entity('health_settings')
export class HealthSettingsEntity {
  @PrimaryColumn({ type: 'smallint' })
  id = 1

  @Column({ name: 'live_refresh_enabled', type: 'boolean', default: true })
  liveRefreshEnabled!: boolean

  @Column({ name: 'refresh_interval_seconds', type: 'integer', default: 600 })
  refreshIntervalSeconds!: number

  @Column({ name: 'keep_alive_enabled', type: 'boolean', nullable: true })
  keepAliveEnabled!: boolean | null
}
