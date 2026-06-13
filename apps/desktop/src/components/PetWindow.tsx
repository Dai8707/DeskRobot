import { useEffect, useRef, useState } from 'react';
import { convertFileSrc, invoke, isTauri } from '@tauri-apps/api/core';
import { LogicalSize } from '@tauri-apps/api/dpi';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { CAT_SPRITE_PX, CAT_WINDOW_PAD, usePetWalker } from '../hooks/usePetWalker';
import { usePetStore } from '../stores/petStore';
import { ChibiCat } from './ChibiCat';
import './PetWindow.css';

/** 演示：猫咪满屏漫游 */
const CAT_WALK_DEMO = true;
const defaultPet = '/assets/default-pet.svg';
const PET_BASE_PX = CAT_SPRITE_PX;
const WINDOW_PAD_PX = CAT_WINDOW_PAD;
const DRAG_THRESHOLD = 5;
const DRAG_PAUSE_MS = 4000;

function resolveSkinSrc(skinPath: string): string {
  if (skinPath === 'default') return defaultPet;
  if (skinPath.startsWith('http://') || skinPath.startsWith('https://')) return skinPath;
  if (isTauri()) return convertFileSrc(skinPath);
  return defaultPet;
}

async function fitPetWindow(scale: number) {
  if (!isTauri()) return;
  const window = getCurrentWindow();
  const size = Math.round(PET_BASE_PX * scale + WINDOW_PAD_PX);
  await window.setShadow(false);
  await window.setSize(new LogicalSize(size, size));
}

export function PetWindow() {
  const { pet, settings, loading, init, interact, tickMinute, completeFirstLaunch } = usePetStore();
  const pointerStart = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const didDrag = useRef(false);
  const pauseWalkUntil = useRef(0);
  const [bouncing, setBouncing] = useState(false);
  const [walkPaused, setWalkPaused] = useState(false);

  const walkEnabled = CAT_WALK_DEMO && isTauri();
  const { facing, walking, syncFromWindow } = usePetWalker(walkEnabled, walkPaused);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setWalkPaused(Date.now() < pauseWalkUntil.current);
    }, 200);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    init().catch((e: Error) => {
      throw new Error(`初始化失败: ${e.message}`);
    });
    const timer = setInterval(() => {
      tickMinute().catch((e: Error) => {
        throw new Error(`陪伴计时失败: ${e.message}`);
      });
    }, 60_000);
    return () => clearInterval(timer);
  }, [init, tickMinute]);

  useEffect(() => {
    if (!pet) return;
    fitPetWindow(pet.scale).catch((e: Error) => {
      throw new Error(`调整窗口大小失败: ${e.message}`);
    });
  }, [pet?.scale, pet]);

  useEffect(() => {
    if (!settings || settings.firstLaunchDone || !isTauri()) return;
    invoke('open_settings').catch((e: Error) => {
      throw new Error(`打开设置失败: ${e.message}`);
    });
    completeFirstLaunch().catch((e: Error) => {
      throw new Error(`完成引导失败: ${e.message}`);
    });
  }, [settings, completeFirstLaunch]);

  const pauseWalkBriefly = () => {
    pauseWalkUntil.current = Date.now() + DRAG_PAUSE_MS;
    setWalkPaused(true);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button === 2) {
      e.preventDefault();
      if (isTauri()) {
        void invoke('open_settings').catch((err: Error) => {
          throw new Error(`打开设置失败: ${err.message}`);
        });
      }
      return;
    }
    if (e.button !== 0) return;
    pointerStart.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const start = pointerStart.current;
    if (!start || start.pointerId !== e.pointerId) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) return;

    pointerStart.current = null;
    didDrag.current = true;
    pauseWalkBriefly();
    if (isTauri()) {
      void getCurrentWindow().startDragging();
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const start = pointerStart.current;
    if (!start || start.pointerId !== e.pointerId) {
      if (didDrag.current) {
        didDrag.current = false;
        void syncFromWindow();
      }
      return;
    }
    pointerStart.current = null;

    if (didDrag.current) {
      didDrag.current = false;
      void syncFromWindow();
      return;
    }

    setBouncing(true);
    window.setTimeout(() => setBouncing(false), 320);
    void interact();
  };

  if (loading || !pet) {
    return null;
  }

  const useChibiCat = pet.skinPath === 'default';
  const skinSrc = resolveSkinSrc(pet.skinPath);
  const isGif = !useChibiCat && pet.skinPath.toLowerCase().endsWith('.gif');

  return (
    <div
      className="pet-root"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        pointerStart.current = null;
      }}
    >
      <div className={useChibiCat ? 'pet-sprite pet-sprite--chibi' : 'pet-sprite'}>
        {useChibiCat ? (
          <ChibiCat
            walking={walking}
            bouncing={bouncing}
            facing={facing}
            scale={pet.scale}
            label={pet.name}
          />
        ) : (
          <img
            src={skinSrc}
            alt={pet.name}
            className={`pet-image${isGif ? ' pet-gif' : ''}${bouncing ? ' pet-image--bounce' : ''}`}
            style={{ transform: `scale(${pet.scale})` }}
            draggable={false}
          />
        )}
      </div>
    </div>
  );
}
