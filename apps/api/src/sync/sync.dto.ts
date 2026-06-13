import { IsObject } from 'class-validator';

export class SyncPushDto {
  @IsObject()
  snapshot!: Record<string, unknown>;
}
