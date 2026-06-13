import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { SyncService } from './sync.service';
import { SyncPushDto } from './sync.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('sync')
@UseGuards(JwtAuthGuard)
export class SyncController {
  constructor(private readonly sync: SyncService) {}

  @Post('push')
  push(@Req() req: Request & { user: { sub: string } }, @Body() dto: SyncPushDto) {
    return this.sync.push(req.user.sub, dto.snapshot);
  }

  @Get('pull')
  pull(@Req() req: Request & { user: { sub: string } }) {
    return this.sync.pull(req.user.sub);
  }
}
