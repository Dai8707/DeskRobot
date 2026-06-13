import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { EntitlementsService } from './entitlements.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('entitlements')
@UseGuards(JwtAuthGuard)
export class EntitlementsController {
  constructor(private readonly entitlements: EntitlementsService) {}

  @Get('me')
  me(@Req() req: Request & { user: { sub: string } }) {
    return this.entitlements.getMe(req.user.sub);
  }
}
