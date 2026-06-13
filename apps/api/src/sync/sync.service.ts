import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SyncService {
  constructor(private readonly prisma: PrismaService) {}

  async push(userId: string, snapshot: Record<string, unknown>) {
    const version = typeof snapshot.version === 'number' ? snapshot.version : 1;
    const payload = snapshot as Prisma.InputJsonValue;
    return this.prisma.userSnapshot.upsert({
      where: { userId },
      create: { userId, version, payload },
      update: { version, payload },
    });
  }

  async pull(userId: string) {
    const row = await this.prisma.userSnapshot.findUnique({ where: { userId } });
    return {
      snapshot: row?.payload ?? null,
      serverVersion: row?.version ?? 0,
    };
  }
}
