import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { RoomEntity } from './room.entity.js';
import { RoomPlayerEntity } from './room-player.entity.js';
import { HostElectionVoteEntity } from './host-election-vote.entity.js';
import { RoomsController } from './rooms.controller.js';
import { RoomsService } from './rooms.service.js';
import { RoomsGateway } from './rooms.gateway.js';
import { RoomEventsService } from './room-events.service.js';

@Module({ imports: [TypeOrmModule.forFeature([RoomEntity, RoomPlayerEntity, HostElectionVoteEntity]), AuthModule], controllers: [RoomsController], providers: [RoomsService, RoomsGateway, RoomEventsService], exports: [RoomsService, RoomEventsService] })
export class RoomsModule {}
