import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, JoinColumn, ManyToOne } from 'typeorm';
import { UserEntity } from '../auth/user.entity.js';
@Entity('suspect_marks')
@Index('UQ_hush_suspect_mark', ['roomId','roundId','fromUserId','targetUserId'], { unique: true })
export class SuspectMarkEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({name:'room_id',type:'uuid'}) roomId!: string;
  @Column({name:'round_id',type:'uuid'}) roundId!: string;
  @Column({name:'from_user_id',type:'uuid'}) fromUserId!: string;
  @Column({name:'target_user_id',type:'uuid'}) targetUserId!: string;
  @CreateDateColumn({name:'created_at',type:'timestamptz'}) createdAt!: Date;
  @ManyToOne(()=>UserEntity,{onDelete:'CASCADE'}) @JoinColumn({name:'from_user_id'}) fromUser!:UserEntity;
  @ManyToOne(()=>UserEntity,{onDelete:'CASCADE'}) @JoinColumn({name:'target_user_id'}) targetUser!:UserEntity;
}
