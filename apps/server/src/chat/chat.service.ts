import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChatMessageEntity } from './chat-message.entity.js';
import { RoomEntity } from '../rooms/room.entity.js';
import { RoomPlayerEntity } from '../rooms/room-player.entity.js';
import { RoomEventsService } from '../rooms/room-events.service.js';

@Injectable()
export class ChatService {
  constructor(@InjectRepository(ChatMessageEntity) private readonly messages: Repository<ChatMessageEntity>, @InjectRepository(RoomEntity) private readonly rooms: Repository<RoomEntity>, @InjectRepository(RoomPlayerEntity) private readonly players: Repository<RoomPlayerEntity>, private readonly events: RoomEventsService) {}
  private async access(code: string, userId: string) {
    const room = await this.rooms.findOne({ where: { code: code.toUpperCase() } });
    if (!room) throw new NotFoundException('Room code was not found.');
    if (!await this.players.exist({ where: { roomId: room.id, userId } })) throw new ForbiddenException('Join this room to view its chat.');
    return room;
  }
  async list(code: string, userId: string) {
    const room = await this.access(code, userId);
    const messages = await this.messages.find({ where: { roomId: room.id }, relations: { sender: true, taggedUser: true }, order: { createdAt: 'ASC' }, take: 100 });
    return messages.map(message => ({ id: message.id, fromId: message.senderUserId, from: message.sender.fullName, toId: message.taggedUserId, to: message.taggedUser?.fullName || null, text: message.text, at: message.createdAt }));
  }
  async send(code: string, userId: string, text: string, taggedUserId?: string) {
    const room = await this.access(code, userId);
    if (room.phase !== 'discussion') throw new ForbiddenException('Chat is open during the discussion phase.');
    const clean = text.trim().slice(0, 500);
    if (!clean) return this.list(code, userId);
    if (taggedUserId && !await this.players.exist({ where: { roomId: room.id, userId: taggedUserId } })) throw new NotFoundException('Tagged player is not in this room.');
    await this.messages.save(this.messages.create({ roomId: room.id, senderUserId: userId, taggedUserId: taggedUserId || null, text: clean }));
    this.events.publish(room.code);
    return this.list(code, userId);
  }
}
