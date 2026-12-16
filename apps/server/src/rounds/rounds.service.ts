import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomInt } from 'node:crypto';
import { DataSource, Repository } from 'typeorm';
import { RoomEntity } from '../rooms/room.entity.js';
import { RoomPlayerEntity } from '../rooms/room-player.entity.js';
import { GameRoundEntity } from './game-round.entity.js';
import { RoundVoteEntity } from './round-vote.entity.js';
import { RoomEventsService } from '../rooms/room-events.service.js';
const words:Record<string,string[]>={classic:['Bank','Airplane','Submarine','Hospital','Space Station','Casino','Circus','University','Embassy','Pirate Ship','Police Station','Theater'],everyday:['Supermarket','Gym','Cinema','Coffee Shop','Library','Laundromat','Barbershop','Airport','Hotel','Restaurant','Train Station','Office'],naija:['Danfo bus','Suya spot','Balogun market','Third Mainland Bridge','Owambe party','Buka','Lekki Toll Gate','NYSC camp','Computer Village','National Theatre','Fuel station queue','Beach resort'],adventure:['Pirate ship','Castle','Safari','Volcano base','Haunted mansion','Jungle temple','Arctic research lab','Desert oasis','Underwater city','Mountain peak'],food:['Jollof rice','Pizza','Zobo','Suya','Pounded yam','Shawarma','Akara & Pap','Chapman','Pepper soup','Fried plantain','Puff-puff','Ice cream'],animals:['Lion','Goat','Parrot','Crocodile','Elephant','Chameleon','Eagle','Shark','Monkey','Tortoise','Peacock','Python'],movies:['Titanic','Nollywood classic','Squid Game','Black Panther','Wedding Party','Avengers','Inception','Money Heist','Lion King','Breaking Bad'],professions:['Doctor','Pilot','Tailor','Chef','Mechanic','Lawyer','Firefighter','Photographer','Software Engineer','Architect','Judge','DJ'],sports:['Football','Boxing','Tennis','Basketball','Athletics','Swimming','Table Tennis','Formula 1','Golf','Wrestling'],objects:['Umbrella','Generator','Power bank','Wristwatch','Sunglasses','Suitcase','Microphone','Camera','Bicycle','Lantern']};
const names:Record<string,string>={classic:'Classic',everyday:'Everyday',naija:'Naija',adventure:'Adventure',food:'Food & Drinks',animals:'Animals',movies:'Movies & Shows',professions:'Professions',sports:'Sports',objects:'Objects'};
@Injectable()
export class RoundsService {
 constructor(@InjectRepository(RoomEntity) private readonly rooms:Repository<RoomEntity>,@InjectRepository(RoomPlayerEntity) private readonly players:Repository<RoomPlayerEntity>,@InjectRepository(GameRoundEntity) private readonly rounds:Repository<GameRoundEntity>,@InjectRepository(RoundVoteEntity) private readonly votes:Repository<RoundVoteEntity>,private readonly dataSource:DataSource,private readonly events:RoomEventsService){}
 private async getRoom(code:string){const room=await this.rooms.findOne({where:{code:code.toUpperCase()}});if(!room)throw new NotFoundException('Room not found.');return room}
 private async requirePlayer(roomId:string,userId:string){const member=await this.players.findOne({where:{roomId,userId}});if(!member)throw new ForbiddenException('Join this room first.');return member}
 private async latest(roomId:string){return this.rounds.findOne({where:{roomId},order:{missionNumber:'DESC'}})}
 async start(code:string,userId:string){
  const room=await this.getRoom(code)
  if(room.hostUserId!==userId)throw new ForbiddenException('Only the host can start the round.')
  if(room.phase!=='lobby')throw new ConflictException('The room is already playing.')
  const members=await this.players.find({where:{roomId:room.id,online:true}})
  if(members.length<3)throw new ConflictException('At least three players must be online.')
  const count=Math.min(room.spyCount,Math.max(1,Math.floor(members.length/3)))
  const spies=[...members].sort(()=>Math.random()-.5).slice(0,count).map(m=>m.userId)
  const categoryIds=room.categoryIds?.filter(id=>words[id])||[]
  const categoryId=categoryIds.length?categoryIds[randomInt(categoryIds.length)]:'classic'
  const pool=words[categoryId]||words.classic
  const round=this.rounds.create({roomId:room.id,missionNumber:room.missionNumber,categoryId,secretWord:pool[randomInt(pool.length)],spyUserIds:spies,phase:'discussion',result:null})
  await this.rounds.save(round)
  room.phase='discussion'
  room.discussionEndsAt=new Date(Date.now()+room.discussionDurationSeconds*1000)
  await this.rooms.save(room)
  this.events.publish(room.code)
  return this.publicRound(round)
 }
 async role(code:string,userId:string){const room=await this.getRoom(code);await this.requirePlayer(room.id,userId);const round=await this.latest(room.id);if(!round)throw new NotFoundException('The round has not started.');const isSpy=round.spyUserIds.includes(userId);const hasVoted=round.phase==='voting'&&await this.votes.exist({where:{roundId:round.id,voterUserId:userId}});const votesSubmitted=round.phase==='voting'?await this.votes.count({where:{roundId:round.id}}):0;const requiredVotes=round.phase==='voting'?await this.players.count({where:{roomId:room.id,online:true}}):0;return {isSpy,word:isSpy?null:round.secretWord,categoryId:round.categoryId,missionNumber:round.missionNumber,phase:round.phase,hasVoted,votesSubmitted,requiredVotes}}
 async startVoting(code:string,userId:string){
  const room=await this.getRoom(code)
  await this.requirePlayer(room.id,userId)
  const round=await this.latest(room.id)
  if(!round)throw new ConflictException('Voting is not available now.')
  if(round.phase==='voting')return this.publicRound(round)
  if(round.phase!=='discussion')throw new ConflictException('Voting is not available now.')
  const timerExpired=Boolean(room.discussionEndsAt&&room.discussionEndsAt.getTime()<=Date.now())
  if(room.hostUserId!==userId&&!timerExpired)throw new ForbiddenException('Only the host can start voting before the timer ends.')
  round.phase='voting'
  room.phase='voting'
  room.discussionEndsAt=null
  await this.rounds.save(round)
  await this.rooms.save(room)
  this.events.publish(room.code)
  return this.publicRound(round)
 }
 async vote(code:string,userId:string,targetUserId:string){const room=await this.getRoom(code);await this.requirePlayer(room.id,userId);if(!await this.players.exist({where:{roomId:room.id,userId:targetUserId}}))throw new NotFoundException('Player is not in this room.');if(userId===targetUserId)throw new ForbiddenException('You cannot vote for yourself.');const round=await this.latest(room.id);if(!round||round.phase!=='voting')throw new ConflictException('Voting is not open.');if(await this.votes.exist({where:{roundId:round.id,voterUserId:userId}}))throw new ConflictException('Your vote has already been recorded.');await this.votes.save(this.votes.create({roundId:round.id,voterUserId:userId,targetUserId}));const cast=await this.votes.find({where:{roundId:round.id}});const eligible=await this.players.find({where:{roomId:room.id,online:true}});if(cast.length>=eligible.length){const counts:Record<string,number>=Object.fromEntries(eligible.map(p=>[p.userId,0]));cast.forEach(v=>counts[v.targetUserId]=(counts[v.targetUserId]||0)+1);const accused=eligible.sort((a,b)=>counts[b.userId]-counts[a.userId]).slice(0,room.spyCount).filter(p=>counts[p.userId]>0).map(p=>p.userId);const caught=round.spyUserIds.filter(id=>accused.includes(id));const correctGuessers=eligible.filter(p=>!round.spyUserIds.includes(p.userId)&&round.spyUserIds.includes(cast.find(v=>v.voterUserId===p.userId)?.targetUserId||''));const correctGuessPoints=correctGuessers.length===1?1:2;await this.dataSource.transaction(async manager=>{for(const p of eligible){if(round.spyUserIds.includes(p.userId)){if(!caught.includes(p.userId))p.score+=2}else if(correctGuessers.some(correct=>correct.userId===p.userId))p.score+=correctGuessPoints;await manager.save(RoomPlayerEntity,p)}round.phase='result';room.phase='result';round.result={caught,counts,spies:round.spyUserIds,secret:round.secretWord,categoryId:round.categoryId};await manager.save(GameRoundEntity,round);await manager.save(RoomEntity,room)})}this.events.publish(room.code);return {votesSubmitted:cast.length,requiredVotes:eligible.length,phase:round.phase}}
 async result(code:string,userId:string){const room=await this.getRoom(code);await this.requirePlayer(room.id,userId);const round=await this.latest(room.id);if(!round)throw new NotFoundException('Round not found.');if(round.phase!=='result')return {phase:round.phase};const result=round.result as {caught:string[];counts:Record<string,number>;spies:string[];secret:string;categoryId:string};const members=await this.players.find({where:{roomId:room.id},relations:{user:true},order:{score:'DESC'}});return {phase:'result',secret:result.secret,category:names[result.categoryId],spies:members.filter(p=>result.spies.includes(p.userId)).map(p=>({id:p.userId,name:p.user.fullName})),caught:result.caught,counts:result.counts,players:members.map(p=>({id:p.userId,name:p.user.fullName,score:p.score}))}}
 async next(code:string,userId:string){const room=await this.getRoom(code);if(room.hostUserId!==userId)throw new ForbiddenException('Only the host can continue.');const round=await this.latest(room.id);if(!round||round.phase!=='result')throw new ConflictException('Finish the current round first.');room.missionNumber++;room.phase='lobby';await this.rooms.save(room);this.events.publish(room.code);return {missionNumber:room.missionNumber,phase:room.phase}}
 private publicRound(round:GameRoundEntity){return {missionNumber:round.missionNumber,categoryId:round.categoryId,phase:round.phase}}
}
