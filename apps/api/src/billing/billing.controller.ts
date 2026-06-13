import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { BillingService } from './billing.service';
import { CreateOrderDto } from './billing.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('billing')
@UseGuards(JwtAuthGuard)
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Post('orders')
  create(@Req() req: Request & { user: { sub: string } }, @Body() dto: CreateOrderDto) {
    return this.billing.createOrder(req.user.sub, dto.productId);
  }

  @Get('orders')
  list(@Req() req: Request & { user: { sub: string } }) {
    return this.billing.listUserOrders(req.user.sub);
  }

  @Get('orders/:id')
  getOne(@Req() req: Request & { user: { sub: string } }, @Param('id') id: string) {
    return this.billing.getOrder(req.user.sub, id);
  }

  /** 开发环境模拟支付 */
  @Post('orders/:id/mock-pay')
  mockPay(@Req() req: Request & { user: { sub: string } }, @Param('id') id: string) {
    return this.billing.mockPay(req.user.sub, id);
  }
}
