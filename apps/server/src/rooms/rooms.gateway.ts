import { Logger } from '@nestjs/common'
import { ConnectedSocket, MessageBody, OnGatewayConnection, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets'
import { JwtService } from '@nestjs/jwt'
import type { Server, Socket } from 'socket.io'
import { RoomsService } from './rooms.service.js'
import { RoomEventsService } from './room-events.service.js'
import { isTrustedClientOrigin } from '../common/client-origin.js'

@WebSocketGateway({ cors: { origin: (origin, callback) => callback(null, !origin || isTrustedClientOrigin(origin)), credentials: true } })
export class RoomsGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Server
  private readonly logger = new Logger(RoomsGateway.name)
  constructor(private readonly jwt: JwtService, private readonly rooms: RoomsService, private readonly events: RoomEventsService) {}

  afterInit(server: Server) { this.events.attach(server) }

  async handleConnection(client: Socket) {
    const token = client.handshake.auth?.token
    if (typeof token !== 'string') { client.disconnect(true); return }
    try {
      client.data.authPromise = this.jwt.verifyAsync<{ sub: string }>(token)
      client.data.user = await client.data.authPromise
    }
    catch { client.disconnect(true) }
  }

  @SubscribeMessage('room:subscribe')
  async subscribe(@ConnectedSocket() client: Socket, @MessageBody() payload: { code?: string }) {
    const code = String(payload?.code || '').toUpperCase()
    if (!code) return
    try { const user = client.data.user || await client.data.authPromise; const userId = user?.sub; if (!userId) return; await this.rooms.getByCode(code, userId); await client.join(code); client.emit('room:changed') }
    catch (error) { this.logger.warn(`Rejected socket subscription to room ${code}: ${String(error)}`); client.disconnect(true) }
  }

  @SubscribeMessage('room:unsubscribe')
  unsubscribe(@ConnectedSocket() client: Socket, @MessageBody() payload: { code?: string }) {
    if (payload?.code) return client.leave(String(payload.code).toUpperCase())
  }
}
