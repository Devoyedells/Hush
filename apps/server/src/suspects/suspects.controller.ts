import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { IsBoolean, IsUUID } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { SuspectsService } from './suspects.service.js';
class MarkSuspectDto { @IsUUID() targetUserId!:string; @IsBoolean() suspect!:boolean }
@UseGuards(JwtAuthGuard) @Controller('rooms/:code/suspects')
export class SuspectsController { constructor(private readonly suspects:SuspectsService){} @Get() list(@Param('code') code:string,@Req() req:any){return this.suspects.list(code,req.user.sub)} @Post() set(@Param('code') code:string,@Req() req:any,@Body() input:MarkSuspectDto){return this.suspects.set(code,req.user.sub,input.targetUserId,input.suspect)} }
