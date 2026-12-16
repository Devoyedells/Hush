import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RoomEntity } from '../rooms/room.entity.js';
import { RoomPlayerEntity } from '../rooms/room-player.entity.js';
import { SuspectMarkEntity } from './suspect-mark.entity.js';
import { GameRoundEntity } from '../rounds/game-round.entity.js';
import { RoomEventsService } from '../rooms/room-events.service.js';

@Injectable()
export class SuspectsService {
  constructor(@InjectRepository(SuspectMarkEntity) private readonly marks:Repository<SuspectMarkEntity>,@InjectRepository(RoomEntity) private readonly rooms:Repository<RoomEntity>,@InjectRepository(RoomPlayerEntity) private readonly players:Repository<RoomPlayerEntity>,@InjectRepository(GameRoundEntity) private readonly rounds:Repository<GameRoundEntity>,private readonly events:RoomEventsService){}
  private async current(code:string,userId:string){const room=await this.rooms.findOne({where:{code:code.toUpperCase()}});if(!room)throw new NotFoundException('Room not found.');if(!await this.players.exist({where:{roomId:room.id,userId}}))throw new ForbiddenException('Join this room first.');const round=await this.rounds.findOne({where:{roomId:room.id},order:{missionNumber:'DESC'}});if(!round||round.phase!=='discussion')throw new ForbiddenException('Suspects can be marked during the discussion.');return {room,round}}
  async list(code:string,userId:string){const {room,round}=await this.current(code,userId);const marks=await this.marks.find({where:{roomId:room.id,roundId:round.id},relations:{fromUser:true,targetUser:true}});return marks.map(m=>({fromId:m.fromUserId,from:m.fromUser.fullName,targetId:m.targetUserId,target:m.targetUser.fullName}))}
  async set(code:string,userId:string,targetUserId:string,suspect:boolean){const {room,round}=await this.current(code,userId);if(userId===targetUserId)throw new ForbiddenException('You cannot mark yourself as a suspect.');if(!await this.players.exist({where:{roomId:room.id,userId:targetUserId}}))throw new NotFoundException('Player not found in this room.');const where={roomId:room.id,roundId:round.id,fromUserId:userId,targetUserId};const found=await this.marks.findOne({where});if(suspect&&!found)await this.marks.save(this.marks.create(where));if(!suspect&&found)await this.marks.remove(found);this.events.publish(room.code);return this.list(code,userId)}
}
