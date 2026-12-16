import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm'

@Entity('auth_refresh_tokens')
export class RefreshTokenEntity {
  @PrimaryGeneratedColumn('uuid') id!: string
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string
  @Index('UQ_hush_refresh_token_hash', { unique: true })
  @Column({ name: 'token_hash', type: 'char', length: 64 }) tokenHash!: string
  @Column({ name: 'expires_at', type: 'timestamptz' }) expiresAt!: Date
  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true }) revokedAt!: Date | null
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date
}
