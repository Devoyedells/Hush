import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { randomInt } from 'node:crypto'
import { DataSource, Repository } from 'typeorm'
import { UserEntity } from '../auth/user.entity.js'
import { HostElectionVoteEntity } from './host-election-vote.entity.js'
import { RoomPlayerEntity } from './room-player.entity.js'
import { RoomEntity } from './room.entity.js'
import { RoomEventsService } from './room-events.service.js'

const validCategories = new Set(['classic','everyday','naija','adventure','food','animals','movies','professions','sports','objects'])

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(RoomEntity) private readonly rooms: Repository<RoomEntity>,
    @InjectRepository(RoomPlayerEntity) private readonly players: Repository<RoomPlayerEntity>,
    @InjectRepository(HostElectionVoteEntity) private readonly electionVotes: Repository<HostElectionVoteEntity>,
    private readonly dataSource: DataSource,
    private readonly events: RoomEventsService,
  ) {}

  async create(user: UserEntity, mode: 'online' | 'local' = 'online') {
    let code = ''
    for (let attempt = 0; attempt < 8; attempt++) {
      code = randomInt(0, 36 ** 6).toString(36).toUpperCase().padStart(6, '0')
      if (!await this.rooms.exist({ where: { code } })) break
      code = ''
    }
    if (!code) throw new ConflictException('Could not reserve a room code. Try again.')
    await this.dataSource.transaction(async manager => {
      const room = await manager.save(RoomEntity, manager.create(RoomEntity, { code, hostUserId: user.id, mode }))
      await manager.save(RoomPlayerEntity, manager.create(RoomPlayerEntity, { roomId: room.id, userId: user.id }))
    })
    return this.getByCode(code)
  }

  async join(code: string, user: UserEntity) {
    const room = await this.findRoom(code)
    const existing = await this.players.findOne({ where: { roomId: room.id, userId: user.id } })
    if (existing) {
      existing.online = true
      await this.players.save(existing)
      this.events.publish(room.code)
      return this.getByCode(room.code)
    }
    if (room.phase !== 'lobby') throw new ConflictException('This game has already started.')
    if (await this.players.count({ where: { roomId: room.id } }) >= 12) throw new ConflictException('This room is full.')
    await this.players.save(this.players.create({ roomId: room.id, userId: user.id }))
    this.events.publish(room.code)
    return this.getByCode(room.code)
  }

  async getByCode(code: string, userId?: string) {
    const room = await this.findRoom(code)
    if (userId && !await this.players.exist({ where: { roomId: room.id, userId } })) throw new ConflictException('Join this room to view it.')
    const members = await this.players.find({ where: { roomId: room.id }, relations: { user: true }, order: { joinedAt: 'ASC' } })
    return {
      id: room.id, code: room.code, hostUserId: room.hostUserId, hostElectionOpen: room.hostElectionOpen, mode: room.mode,
      categoryIds: room.categoryIds?.length ? room.categoryIds : ['classic'], spyCount: room.spyCount,
      discussionDurationSeconds: room.discussionDurationSeconds, discussionEndsAt: room.discussionEndsAt,
      phase: room.phase, missionNumber: room.missionNumber,
      players: members.map(member => ({ id: member.userId, name: member.user.fullName, avatarUrl: member.user.avatarUrl, score: member.score, online: member.online })),
    }
  }

  async updateSettings(code: string, userId: string, categoryIds: string[], spyCount: number, discussionDurationSeconds: number) {
    const room = await this.findRoom(code)
    if (room.hostUserId !== userId) throw new ConflictException('Only the host can change room settings.')
    if (room.phase !== 'lobby') throw new ConflictException('Settings can only change before the round starts.')
    const selectedCategories = [...new Set(categoryIds)]
    if (!selectedCategories.length || selectedCategories.some(categoryId => !validCategories.has(categoryId))) {
      throw new ConflictException('Choose at least one valid category.')
    }
    if (discussionDurationSeconds < 5 || discussionDurationSeconds > 600 || discussionDurationSeconds % 5 !== 0) {
      throw new ConflictException('Discussion time must be between 5 seconds and 10 minutes in 5-second steps.')
    }
    const count = await this.players.count({ where: { roomId: room.id, online: true } })
    room.categoryIds = selectedCategories
    room.spyCount = Math.max(1, Math.min(spyCount, Math.floor(count / 3)))
    room.discussionDurationSeconds = discussionDurationSeconds
    await this.rooms.save(room)
    this.events.publish(room.code)
    return this.getByCode(room.code)
  }

  async leave(code: string, userId: string) {
    const room = await this.findRoom(code)
    const member = await this.players.findOne({ where: { roomId: room.id, userId } })
    if (!member) throw new NotFoundException('Player is not in this room.')
    member.online = false
    await this.players.save(member)
    if (room.hostUserId === userId) {
      room.hostUserId = null
      room.hostElectionOpen = await this.players.exist({ where: { roomId: room.id, online: true } })
      await this.rooms.save(room)
      await this.electionVotes.delete({ roomId: room.id })
    }
    this.events.publish(room.code)
    return this.getByCode(room.code)
  }

  async electionCandidates(code: string, userId: string) {
    const room = await this.findRoom(code)
    if (!await this.players.exist({ where: { roomId: room.id, userId } })) throw new ConflictException('Join this room to vote.')
    const members = await this.players.find({ where: { roomId: room.id, online: true }, relations: { user: true } })
    return members.map(member => ({ id: member.userId, name: member.user.fullName }))
  }

  async voteHost(code: string, voterId: string, candidateId: string) {
    const room = await this.findRoom(code)
    if (!room.hostElectionOpen) throw new ConflictException('There is no host election open.')
    const voter = await this.players.findOne({ where: { roomId: room.id, userId: voterId, online: true } })
    const candidate = await this.players.findOne({ where: { roomId: room.id, userId: candidateId, online: true } })
    if (!voter || !candidate) throw new NotFoundException('Only active players can vote in this election.')
    let ballot = await this.electionVotes.findOne({ where: { roomId: room.id, voterUserId: voterId } })
    if (ballot) {
      ballot.candidateUserId = candidateId
      await this.electionVotes.save(ballot)
    } else {
      await this.electionVotes.save(this.electionVotes.create({ roomId: room.id, voterUserId: voterId, candidateUserId: candidateId }))
    }
    const ballots = await this.electionVotes.find({ where: { roomId: room.id } })
    const needed = Math.floor((await this.players.count({ where: { roomId: room.id, online: true } }) / 2)) + 1
    const totals = new Map<string, number>()
    ballots.forEach(vote => totals.set(vote.candidateUserId, (totals.get(vote.candidateUserId) || 0) + 1))
    const winner = [...totals.entries()].find(([, votes]) => votes >= needed)
    if (winner) {
      room.hostUserId = winner[0]
      room.hostElectionOpen = false
      await this.rooms.save(room)
    }
    this.events.publish(room.code)
    return { room: await this.getByCode(room.code), votesSubmitted: ballots.length, requiredVotes: needed }
  }

  private async findRoom(code: string) {
    const room = await this.rooms.findOne({ where: { code: code.toUpperCase() } })
    if (!room) throw new NotFoundException('Room code was not found.')
    return room
  }
}
