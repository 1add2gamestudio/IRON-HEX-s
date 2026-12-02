import { useEffect, useRef } from 'react';
import lobbyArtUrl from '../assets/images/iron_lobby_bg_1795766703468.jpg';

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  phase: number;
  hue: 'gold' | 'ember' | 'white';
}

interface SteamPlume {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
}

/**
 * Live animated dieselpunk citadel backdrop (Plan 2A):
 * - Painted fortress artwork with gentle cinematic breathing motion (Ken Burns)
 * - GPU-composited volumetric searchlight sweep + mech/tank furnace core glow
 * - Lightweight 60fps Canvas ember sparks, rising industrial steam wisps & distant spire arc flashes
 * Automatically pauses when tab is hidden or when prefers-reduced-motion is enabled.
 */
export function LiveLobbyBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let width = 390;
    let height = 760;
    let dpr = 1;
    let running = true;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      width = rect.width;
      height = rect.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const spawnEmber = (initialScatter: boolean): EmberParticle => {
      const r = Math.random();
      const hue: EmberParticle['hue'] = r < 0.56 ? 'ember' : r < 0.9 ? 'gold' : 'white';
      const maxLife = 3.2 + Math.random() * 4.4;
      return {
        x: Math.random() * width,
        y: initialScatter ? Math.random() * height : height * (0.68 + Math.random() * 0.36),
        vx: (Math.random() - 0.32) * 18,
        vy: -(20 + Math.random() * 42),
        radius: 1.0 + Math.random() * 2.1,
        alpha: 0.45 + Math.random() * 0.5,
        life: initialScatter ? Math.random() * maxLife : 0,
        maxLife,
        phase: Math.random() * Math.PI * 2,
        hue,
      };
    };

    const spawnSteam = (initialScatter: boolean): SteamPlume => {
      // Chimney & exhaust anchor zones (left foundry stack, central spire, lower tank exhaust)
      const anchors = [0.22, 0.52, 0.78];
      const anchorX = anchors[Math.floor(Math.random() * anchors.length)] * width;
      const maxLife = 5.5 + Math.random() * 4.5;
      return {
        x: anchorX + (Math.random() - 0.5) * 48,
        y: initialScatter
          ? height * (0.14 + Math.random() * 0.55)
          : height * (0.42 + Math.random() * 0.36),
        vx: 4 + Math.random() * 9,
        vy: -(8 + Math.random() * 12),
        radius: 26 + Math.random() * 34,
        alpha: 0.05 + Math.random() * 0.055,
        life: initialScatter ? Math.random() * maxLife : 0,
        maxLife,
      };
    };

    const embers: EmberParticle[] = Array.from({ length: 38 }, () => spawnEmber(true));
    const plumes: SteamPlume[] = Array.from({ length: 7 }, () => spawnSteam(true));

    let lastTime = performance.now();
    let elapsed = 0;
    let nextArcTime = 3.5 + Math.random() * 4;
    let arcFlash = 0;
    let arcX = width * 0.5;

    const tick = (now: number) => {
      if (!running) return;
      rafId = window.requestAnimationFrame(tick);
      if (document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      // 1. Subtle distant industrial steam wisps
      for (let i = 0; i < plumes.length; i++) {
        const p = plumes[i];
        p.life += dt;
        if (p.life >= p.maxLife || p.y < -p.radius) {
          plumes[i] = spawnSteam(false);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const t = p.life / p.maxLife;
        const fade = Math.sin(t * Math.PI);
        const curRadius = p.radius * (0.85 + t * 0.75);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, curRadius);
        grad.addColorStop(0, `rgba(218, 204, 184, ${(p.alpha * fade).toFixed(4)})`);
        grad.addColorStop(1, 'rgba(218, 204, 184, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, curRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Occasional high-citadel furnace/storm flash behind upper spires
      if (elapsed >= nextArcTime) {
        arcFlash = 0.24;
        arcX = width * (0.24 + Math.random() * 0.52);
        nextArcTime = elapsed + 5.2 + Math.random() * 4.8;
      }
      if (arcFlash > 0.005) {
        arcFlash = Math.max(0, arcFlash - dt * 0.78);
        const flashGrad = ctx.createRadialGradient(
          arcX,
          height * 0.19,
          4,
          arcX,
          height * 0.19,
          width * 0.44
        );
        flashGrad.addColorStop(0, `rgba(255, 226, 154, ${arcFlash.toFixed(3)})`);
        flashGrad.addColorStop(0.45, `rgba(245, 158, 11, ${(arcFlash * 0.45).toFixed(3)})`);
        flashGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = flashGrad;
        ctx.fillRect(0, 0, width, height * 0.5);
      }

      // 3. Additive glowing furnace embers drifting upward with organic wind sway
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        e.life += dt;
        if (e.life >= e.maxLife || e.y < -12 || e.x < -16 || e.x > width + 16) {
          embers[i] = spawnEmber(false);
          continue;
        }
        const sway = Math.sin(elapsed * 2.2 + e.phase) * 14;
        e.x += (e.vx + sway) * dt;
        e.y += e.vy * dt;

        const lifeRatio = e.life / e.maxLife;
        const fade = lifeRatio < 0.15 ? lifeRatio / 0.15 : Math.pow(1 - lifeRatio, 0.85);
        const flicker = 0.7 + 0.3 * Math.sin(elapsed * 11 + e.phase * 3);
        const a = Math.max(0, Math.min(1, e.alpha * fade * flicker));

        // Soft bloom halo
        const haloR = e.radius * 3.1;
        const haloColor =
          e.hue === 'white'
            ? `rgba(255, 245, 200, ${(a * 0.42).toFixed(3)})`
            : e.hue === 'gold'
              ? `rgba(253, 210, 72, ${(a * 0.45).toFixed(3)})`
              : `rgba(249, 115, 22, ${(a * 0.48).toFixed(3)})`;
        const halo = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, haloR);
        halo.addColorStop(0, haloColor);
        halo.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(e.x, e.y, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp glowing spark streak
        ctx.strokeStyle =
          e.hue === 'white'
            ? `rgba(255, 252, 232, ${a.toFixed(3)})`
            : e.hue === 'gold'
              ? `rgba(254, 240, 138, ${a.toFixed(3)})`
              : `rgba(255, 168, 72, ${a.toFixed(3)})`;
        ctx.lineWidth = Math.max(1, e.radius * 0.9);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x - (e.vx + sway) * 0.055, e.y - e.vy * 0.065);
        ctx.stroke();
      }
      ctx.restore();
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      running = false;
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
      {/* Base Painted Citadel Hero Art (steady composition with dynamic lighting & particle layers above) */}
      <img
        src={lobbyArtUrl}
        alt="IRON HEX Citadel"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-bottom"
      />

      {/* Twin Volumetric Industrial Searchlights sweeping gently over fortress spires */}
      <div
        className="lobby-searchlight-left absolute -top-[10%] left-[8%] w-[44%] h-[68%] opacity-[0.16] mix-blend-screen"
        style={{
          background:
            'conic-gradient(from 156deg at 50% 100%, transparent 0deg, rgba(254,232,164,0.85) 14deg, transparent 28deg)',
          transformOrigin: '50% 100%',
        }}
      />
      <div
        className="lobby-searchlight-right absolute -top-[10%] right-[6%] w-[44%] h-[68%] opacity-[0.13] mix-blend-screen"
        style={{
          background:
            'conic-gradient(from 178deg at 50% 100%, transparent 0deg, rgba(165,224,255,0.8) 13deg, transparent 26deg)',
          transformOrigin: '50% 100%',
        }}
      />

      {/* Warm Rhythmic Furnace & Dreadnought Reactor Breathing Glow near Lower Foreground */}
      <div
        className="lobby-furnace-pulse absolute inset-x-0 bottom-[14%] h-[46%] mix-blend-screen"
        style={{
          background:
            'radial-gradient(ellipse 68% 48% at 50% 62%, rgba(249, 138, 28, 0.24) 0%, rgba(234, 88, 12, 0.1) 46%, transparent 74%)',
        }}
      />

      {/* Real-Time 60fps Canvas Layer: Embers, Steam Wisps & High Spire Arc Flashes */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Measured Contrast Scrim keeping Dreadnought, Tank & Soldiers vivid while UI stays crisp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,9,12,0.52) 0%, rgba(6,9,12,0.04) 22%, rgba(6,9,12,0.02) 74%, rgba(6,9,12,0.72) 91%, rgba(6,9,12,0.92) 100%)',
        }}
      />
    </div>
  );
}
