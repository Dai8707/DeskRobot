import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  listPublished() {
    return this.prisma.product.findMany({
      where: { status: 'published' },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException(`商品不存在: ${id}`);
    return product;
  }

  listAll() {
    return this.prisma.product.findMany({ orderBy: { updatedAt: 'desc' } });
  }

  create(data: {
    type: string;
    name: string;
    description?: string;
    priceCents: number;
    previewUrl?: string;
    assetUrl?: string;
    status?: string;
  }) {
    return this.prisma.product.create({ data });
  }

  update(id: string, data: Partial<{
    type: string;
    name: string;
    description: string;
    priceCents: number;
    previewUrl: string;
    assetUrl: string;
    status: string;
  }>) {
    return this.prisma.product.update({ where: { id }, data });
  }

  listActiveSeasons() {
    const now = new Date();
    return this.prisma.season.findMany({
      where: { startAt: { lte: now }, endAt: { gte: now } },
      orderBy: { startAt: 'desc' },
    });
  }

  listAllSeasons() {
    return this.prisma.season.findMany({ orderBy: { startAt: 'desc' } });
  }

  createSeason(data: { name: string; startAt: Date; endAt: Date; priceCents: number; config?: object }) {
    return this.prisma.season.create({
      data: {
        name: data.name,
        startAt: data.startAt,
        endAt: data.endAt,
        priceCents: data.priceCents,
        config: (data.config ?? {}) as Prisma.InputJsonValue,
      },
    });
  }

  updateSeason(id: string, data: Partial<{ name: string; startAt: Date; endAt: Date; priceCents: number; config: object }>) {
    return this.prisma.season.update({ where: { id }, data });
  }

  listQuotePacks() {
    return this.prisma.product.findMany({
      where: { type: 'quote_pack' },
      orderBy: { updatedAt: 'desc' },
    });
  }
}
