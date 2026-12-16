import { Injectable } from '@nestjs/common'
import type { Server } from 'socket.io'

@Injectable()
export class RoomEventsService {
  private server: Server | null = null
  attach(server: Server) { this.server = server }
  publish(code: string) { this.server?.to(code.toUpperCase()).emit('room:changed') }
}
