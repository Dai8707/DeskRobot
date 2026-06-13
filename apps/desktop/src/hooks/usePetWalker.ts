import { useEffect, useRef, useState } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { PhysicalPosition } from '@tauri-apps/api/dpi';
import { getCurrentWindow, primaryMonitor } from '@tauri-apps/api/window';

export const CAT_SPRITE_PX = 100;
export const CAT_WINDOW_PAD = 12;

type Facing = 'left' | 'right';

interface WalkerBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

interface WalkerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

async function loadBounds(windowPx: number): Promise<WalkerBounds | null> {
  const monitor = await primaryMonitor();
  if (!monitor) return null;
  const wa = monitor.workArea;
  return {
    minX: wa.position.x,
    minY: wa.position.y,
    maxX: wa.position.x + wa.size.width - windowPx,
    maxY: wa.position.y + wa.size.height - windowPx,
  };
}

export function usePetWalker(enabled: boolean, paused: boolean) {
  const [facing, setFacing] = useState<Facing>('right');
  const [walking, setWalking] = useState(false);
  const stateRef = useRef<WalkerState | null>(null);
  const boundsRef = useRef<WalkerBounds | null>(null);

  useEffect(() => {
    if (!enabled || !isTauri()) {
      setWalking(false);
      return;
    }

    const windowPx = CAT_SPRITE_PX + CAT_WINDOW_PAD;
    let raf = 0;
    let cancelled = false;

    const boot = async () => {
      const win = getCurrentWindow();
      const bounds = await loadBounds(windowPx);
      if (!bounds || cancelled) return;
      boundsRef.current = bounds;

      const pos = await win.outerPosition();
      stateRef.current = {
        x: clamp(pos.x, bounds.minX, bounds.maxX),
        y: clamp(pos.y, bounds.minY, bounds.maxY),
        vx: 1.4 + Math.random() * 0.6,
        vy: 1.0 + Math.random() * 0.5,
      };
      setWalking(true);

      const tick = async () => {
        if (cancelled) return;
        if (paused) {
          raf = requestAnimationFrame(tick);
          return;
        }

        const boundsNow = boundsRef.current;
        const state = stateRef.current;
        if (!boundsNow || !state) {
          raf = requestAnimationFrame(tick);
          return;
        }

        state.x += state.vx;
        state.y += state.vy;

        if (state.x <= boundsNow.minX) {
          state.x = boundsNow.minX;
          state.vx = Math.abs(state.vx);
          setFacing('right');
        } else if (state.x >= boundsNow.maxX) {
          state.x = boundsNow.maxX;
          state.vx = -Math.abs(state.vx);
          setFacing('left');
        }

        if (state.y <= boundsNow.minY) {
          state.y = boundsNow.minY;
          state.vy = Math.abs(state.vy);
        } else if (state.y >= boundsNow.maxY) {
          state.y = boundsNow.maxY;
          state.vy = -Math.abs(state.vy);
        }

        try {
          await win.setPosition(new PhysicalPosition(Math.round(state.x), Math.round(state.y)));
        } catch (e) {
          throw new Error(`移动桌宠窗口失败: ${e instanceof Error ? e.message : String(e)}`);
        }

        raf = requestAnimationFrame(tick);
      };

      raf = requestAnimationFrame(tick);
    };

    boot().catch((e: Error) => {
      throw new Error(`启动漫游失败: ${e.message}`);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      setWalking(false);
    };
  }, [enabled, paused]);

  const syncFromWindow = async () => {
    if (!isTauri()) return;
    const win = getCurrentWindow();
    const pos = await win.outerPosition();
    if (stateRef.current) {
      stateRef.current.x = pos.x;
      stateRef.current.y = pos.y;
    }
  };

  return { facing, walking, syncFromWindow };
}
