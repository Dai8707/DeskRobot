import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';
import type { SyncSnapshot } from '@deskrobot/shared-types';
import { desktopApi } from '../lib/api';

export interface PetState {
  name: string;
  skinPath: string;
  scale: number;
  positionX: number;
  positionY: number;
  mood: string;
}

export interface Progression {
  exp: number;
  level: number;
  totalCompanionMinutes: number;
}

export interface AppSettings {
  autostart: boolean;
  alwaysOnTop: boolean;
  petScale: number;
  firstLaunchDone: boolean;
  apiBaseUrl: string;
}

interface AppDataView {
  pet: PetState;
  progression: Progression;
  settings: AppSettings;
  expProgress: number;
}

interface PetStore {
  pet: PetState | null;
  progression: Progression | null;
  settings: AppSettings | null;
  expProgress: number;
  dialogue: string | null;
  loading: boolean;
  init: () => Promise<void>;
  interact: () => Promise<void>;
  tickMinute: () => Promise<void>;
  showRandomDialogue: () => Promise<void>;
  refreshData: () => Promise<void>;
  completeFirstLaunch: () => Promise<void>;
}

export const usePetStore = create<PetStore>((set, get) => ({
  pet: null,
  progression: null,
  settings: null,
  expProgress: 0,
  dialogue: null,
  loading: true,

  refreshData: async () => {
    const data = await invoke<AppDataView>('get_app_data');
    set({
      pet: data.pet,
      progression: data.progression,
      settings: data.settings,
      expProgress: data.expProgress,
      loading: false,
    });
  },

  init: async () => {
    await get().refreshData();
  },

  showRandomDialogue: async () => {
    const quote = await invoke<string>('pick_dialogue');
    set({ dialogue: quote });
  },

  interact: async () => {
    await invoke('add_exp', { amount: 2, reason: 'click' });
    await get().refreshData();
  },

  tickMinute: async () => {
    await invoke('tick_companion_minute');
    await get().refreshData();
  },

  completeFirstLaunch: async () => {
    await invoke('complete_first_launch');
    await get().refreshData();
  },
}));

export function buildSyncSnapshot(data: AppDataView): SyncSnapshot {
  return {
    version: 1,
    exp: data.progression.exp,
    level: data.progression.level,
    totalCompanionMinutes: data.progression.totalCompanionMinutes,
    petName: data.pet.name,
    skinPath: data.pet.skinPath,
    settings: data.settings as unknown as Record<string, unknown>,
    updatedAt: new Date().toISOString(),
  };
}

export async function pushSyncFromLocal() {
  const data = await invoke<AppDataView>('get_app_data');
  await desktopApi.syncPush(buildSyncSnapshot(data));
}
