import { CreateDateColumn, Entity, PrimaryGeneratedColumn, Column, Index, JoinColumn, ManyToOne } from 'typeorm';
import { UserEntity } from '../auth/user.entity.js';

@Entity('chat_messages')
@Index('IDX_hush_chat_room_created', ['roomId', 'createdAt'])
export class ChatMessageEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'room_id', type: 'uuid' }) roomId!: string;
  @Column({ name: 'sender_user_id', type: 'uuid' }) senderUserId!: string;
  @Column({ name: 'tagged_user_id', type: 'uuid', nullable: true }) taggedUserId!: string | null;
  @Column({ type: 'varchar', length: 500 }) text!: string;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'sender_user_id' }) sender!: UserEntity;
  @ManyToOne(() => UserEntity, { nullable: true, onDelete: 'SET NULL' }) @JoinColumn({ name: 'tagged_user_id' }) taggedUser!: UserEntity | null;
}
