import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { RoomEntity } from '../rooms/room.entity.js';
import { RoomPlayerEntity } from '../rooms/room-player.entity.js';
import { ChatMessageEntity } from './chat-message.entity.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';
import { RoomsModule } from '../rooms/rooms.module.js';
@Module({ imports: [TypeOrmModule.forFeature([ChatMessageEntity, RoomEntity, RoomPlayerEntity]), AuthModule, RoomsModule], controllers: [ChatController], providers: [ChatService] })
export class ChatModule {}
