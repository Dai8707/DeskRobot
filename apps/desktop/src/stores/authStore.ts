import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';
import { desktopApi, type Entitlement } from '../lib/api';
import { pushSyncFromLocal, usePetStore } from './petStore';

interface AuthStore {
  loggedIn: boolean;
  entitlements: Entitlement | null;
  loading: boolean;
  checkAuth: () => Promise<void>;
  login: (phone: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshEntitlements: () => Promise<void>;
  syncNow: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set) => ({
  loggedIn: false,
  entitlements: null,
  loading: true,

  checkAuth: async () => {
    const auth = await invoke<{ accessToken: string } | null>('get_auth_state');
    if (!auth) {
      set({ loggedIn: false, entitlements: null, loading: false });
      return;
    }
    try {
      const entitlements = await desktopApi.entitlements();
      set({ loggedIn: true, entitlements, loading: false });
    } catch {
      try {
        await desktopApi.refresh();
        const entitlements = await desktopApi.entitlements();
        set({ loggedIn: true, entitlements, loading: false });
      } catch {
        await invoke('clear_auth_state');
        set({ loggedIn: false, entitlements: null, loading: false });
      }
    }
  },

  login: async (phone: string) => {
    await desktopApi.smsLogin(phone);
    const entitlements = await desktopApi.entitlements();
    set({ loggedIn: true, entitlements, loading: false });
    await usePetStore.getState().refreshData();
    await pushSyncFromLocal();
  },

  logout: async () => {
    await desktopApi.logout();
    set({ loggedIn: false, entitlements: null });
  },

  refreshEntitlements: async () => {
    const entitlements = await desktopApi.entitlements();
    set({ entitlements });
  },

  syncNow: async () => {
    const pull = await desktopApi.syncPull();
    if (pull.snapshot) {
      const local = await invoke<{
        progression: { exp: number };
      }>('get_app_data');

      const remoteExp = pull.snapshot.exp;
      const localExp = local.progression.exp;
      if (remoteExp > localExp) {
        await invoke('add_exp', { amount: remoteExp - localExp, reason: 'cloud_sync' });
      }
    }
    await pushSyncFromLocal();
    await usePetStore.getState().refreshData();
  },
}));
