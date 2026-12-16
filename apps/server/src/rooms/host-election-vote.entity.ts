import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
@Entity('host_election_votes')
@Index('UQ_hush_host_election_voter', ['roomId', 'voterUserId'], { unique: true })
export class HostElectionVoteEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'room_id', type: 'uuid' }) roomId!: string;
  @Column({ name: 'voter_user_id', type: 'uuid' }) voterUserId!: string;
  @Column({ name: 'candidate_user_id', type: 'uuid' }) candidateUserId!: string;
}
