import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('users')
export class UserEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Index('UQ_hush_users_google_subject', { unique: true }) @Column({ name: 'google_subject', length: 255 }) googleSubject!: string;
  @Index('UQ_hush_users_email', { unique: true }) @Column({ length: 320 }) email!: string;
  @Column({ name: 'full_name', length: 160 }) fullName!: string;
  @Column({ name: 'avatar_url', type: 'text', nullable: true }) avatarUrl!: string | null;
  @Column({ type: 'varchar', length: 20, default: 'player' }) role!: 'player' | 'superadmin';
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}
