export interface SyncSnapshot {
  version: number;
  exp: number;
  level: number;
  totalCompanionMinutes: number;
  petName: string;
  skinPath?: string;
  settings: Record<string, unknown>;
  updatedAt: string;
}

export interface SyncPushRequest {
  snapshot: SyncSnapshot;
}

export interface SyncPullResponse {
  snapshot: SyncSnapshot | null;
  serverVersion: number;
}
