import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { RoomEntity } from '../rooms/room.entity.js';
import { RoomPlayerEntity } from '../rooms/room-player.entity.js';
import { GameRoundEntity } from '../rounds/game-round.entity.js';
import { SuspectMarkEntity } from './suspect-mark.entity.js';
import { SuspectsController } from './suspects.controller.js';
import { SuspectsService } from './suspects.service.js';
import { RoomsModule } from '../rooms/rooms.module.js';
@Module({imports:[TypeOrmModule.forFeature([SuspectMarkEntity,RoomEntity,RoomPlayerEntity,GameRoundEntity]),AuthModule,RoomsModule],controllers:[SuspectsController],providers:[SuspectsService]})
export class SuspectsModule{}
