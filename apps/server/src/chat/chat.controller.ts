import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ChatService } from './chat.service.js';
class SendMessageDto { @IsString() @MaxLength(500) text!: string; @IsOptional() @IsUUID() taggedUserId?: string }
@UseGuards(JwtAuthGuard)
@Controller('rooms/:code/chat')
export class ChatController {
  constructor(private readonly chat: ChatService) {}
  @Get() list(@Param('code') code: string, @Req() request: any) { return this.chat.list(code, request.user.sub); }
  @Post() send(@Param('code') code: string, @Req() request: any, @Body() input: SendMessageDto) { return this.chat.send(code, request.user.sub, input.text, input.taggedUserId); }
}
