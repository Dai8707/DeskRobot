import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { IsDateString, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { CatalogService } from '../catalog/catalog.service';
import { BillingService } from '../billing/billing.service';
import { AdminGuard } from '../common/guards/admin.guard';
import { PrismaService } from '../prisma/prisma.service';

class CreateProductDto {
  @IsString()
  type!: string;

  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsInt()
  @Min(0)
  priceCents!: number;

  @IsOptional()
  @IsString()
  previewUrl?: string;

  @IsOptional()
  @IsString()
  assetUrl?: string;

  @IsOptional()
  @IsString()
  status?: string;
}

class UpdateProductDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  priceCents?: number;

  @IsOptional()
  @IsString()
  previewUrl?: string;

  @IsOptional()
  @IsString()
  assetUrl?: string;

  @IsOptional()
  @IsString()
  status?: string;
}

class CreateSeasonDto {
  @IsString()
  name!: string;

  @IsDateString()
  startAt!: string;

  @IsDateString()
  endAt!: string;

  @IsInt()
  @Min(0)
  priceCents!: number;
}

class UpdateSeasonDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsDateString()
  startAt?: string;

  @IsOptional()
  @IsDateString()
  endAt?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  priceCents?: number;
}

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(
    private readonly catalog: CatalogService,
    private readonly billing: BillingService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('stats/overview')
  async overview() {
    const [users, products, orders, paidOrders] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.product.count(),
      this.prisma.order.count(),
      this.prisma.order.count({ where: { status: 'paid' } }),
    ]);
    const revenue = await this.prisma.order.aggregate({
      where: { status: 'paid' },
      _sum: { amountCents: true },
    });
    return {
      users,
      products,
      orders,
      paidOrders,
      revenueCents: revenue._sum.amountCents ?? 0,
    };
  }

  @Get('products')
  listProducts() {
    return this.catalog.listAll();
  }

  @Post('products')
  createProduct(@Body() dto: CreateProductDto) {
    return this.catalog.create(dto);
  }

  @Patch('products/:id')
  updateProduct(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.catalog.update(id, dto);
  }

  @Get('orders')
  listOrders() {
    return this.billing.listAllOrders();
  }

  @Get('users')
  listUsers() {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: { id: true, phone: true, nickname: true, tier: true, createdAt: true },
    });
  }

  @Post('orders/:id/refund')
  refundOrder(@Param('id') id: string) {
    return this.billing.refundOrder(id);
  }

  @Get('seasons')
  listSeasons() {
    return this.catalog.listAllSeasons();
  }

  @Post('seasons')
  createSeason(@Body() dto: CreateSeasonDto) {
    return this.catalog.createSeason({
      name: dto.name,
      startAt: new Date(dto.startAt),
      endAt: new Date(dto.endAt),
      priceCents: dto.priceCents,
    });
  }

  @Patch('seasons/:id')
  updateSeason(@Param('id') id: string, @Body() dto: UpdateSeasonDto) {
    return this.catalog.updateSeason(id, {
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.startAt !== undefined && { startAt: new Date(dto.startAt) }),
      ...(dto.endAt !== undefined && { endAt: new Date(dto.endAt) }),
      ...(dto.priceCents !== undefined && { priceCents: dto.priceCents }),
    });
  }

  @Get('quotes')
  listQuotes() {
    return this.catalog.listQuotePacks();
  }
}
