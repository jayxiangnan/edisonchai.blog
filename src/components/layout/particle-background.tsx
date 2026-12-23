"use client";

import { useEffect, useRef } from "react";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  offsetX: number;
  offsetY: number;
  springX: number;
  springY: number;
  affinity: number;
  radius: number;
  depth: number;
  color: 0 | 1;
  phase: number;
  speed: number;
  diamond: boolean;
};

type Palette = { accent: string; accent2: string; light: boolean };

function readPalette(): Palette {
  const styles = getComputedStyle(document.documentElement);
  const accent = styles.getPropertyValue("--accent-rgb").trim() || "79, 216, 232";
  const accent2 = styles.getPropertyValue("--accent-2-rgb").trim() || "139, 124, 246";
  const light = document.documentElement.dataset.theme === "light";
  return { accent, accent2, light };
}

/** 预渲染柔光贴图，避免每帧重复创建径向渐变。 */
function makeGlow(rgb: string): HTMLCanvasElement {
  const size = 64;
  const cv = document.createElement("canvas");
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, `rgba(${rgb}, 0.55)`);
    g.addColorStop(0.35, `rgba(${rgb}, 0.18)`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  return cv;
}

/**
 * 全站背景粒子层：缓慢漂移的光点、星座连线与少量菱形节点，
 * 采用 Lumen 双强调色并跟随明暗主题；尊重 reduced-motion，隐藏标签页时暂停。
 */
export function ParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const context = canvasEl.getContext("2d");
    if (!context) return;
    const canvas = canvasEl;
    const ctx = context;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motionQuery.matches;

    let palette = readPalette();
    let glowA = makeGlow(palette.accent);
    let glowB = makeGlow(palette.accent2);

    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let raf = 0;
    let last = 0;

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, clientX: 0, clientY: 0, active: false };
    let pulse: { x: number; y: number; time: number } | null = null;

    // Offsets have their own velocity so attraction and release stay continuous.
    function position(p: Particle) {
      return {
        x: p.x + pointer.x * 16 * p.depth + p.offsetX,
        y: p.y + pointer.y * 16 * p.depth + p.offsetY,
      };
    }

    function seed() {
      const count = Math.max(26, Math.min(84, Math.round((width * height) / 24000)));
      particles = Array.from({ length: count }, () => {
        const diamond = Math.random() < 0.1;
        const angle = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 11;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          offsetX: 0,
          offsetY: 0,
          springX: 0,
          springY: 0,
          affinity: 0,
          radius: diamond ? 3 + Math.random() * 1.6 : 0.7 + Math.random() * 1.5,
          depth: 0.35 + Math.random() * 0.65,
          color: Math.random() < 0.24 ? 1 : 0,
          phase: Math.random() * Math.PI * 2,
          speed: 0.5 + Math.random() * 0.9,
          diamond,
        };
      });
    }

    function draw(time: number, dt: number) {
      const { accent, accent2, light } = palette;
      const maxDist = width < 640 ? 96 : 136;
      const lineBase = light ? 0.12 : 0.16;
      const pointBase = light ? 0.85 : 1;

      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        if (!reduced && dt > 0) {
          const baseX = p.x + pointer.x * 16 * p.depth;
          const baseY = p.y + pointer.y * 16 * p.depth;
          // Measure from the free position to avoid permanently trapping distant particles.
          const distance = Math.hypot(pointer.clientX - baseX, pointer.clientY - baseY);
          const influence = pointer.active ? Math.max(0, 1 - distance / 210) : 0;
          const target = Math.min(1, influence / 0.78);
          const easedTarget = target * target * (3 - 2 * target);
          p.affinity += (easedTarget - p.affinity) * (1 - Math.exp(-dt * 9));
          const targetX = (pointer.clientX - baseX) * p.affinity;
          const targetY = (pointer.clientY - baseY) * p.affinity;
          const steps = Math.max(1, Math.ceil(dt / 0.008));
          const step = dt / steps;
          for (let i = 0; i < steps; i++) {
            const damping = Math.exp(-19 * step);
            p.springX = (p.springX + (targetX - p.offsetX) * 110 * step) * damping;
            p.springY = (p.springY + (targetY - p.offsetY) * 110 * step) * damping;
            p.offsetX += p.springX * step;
            p.offsetY += p.springY * step;
          }
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const pad = 24;
        if (p.x < -pad) p.x = width + pad;
        else if (p.x > width + pad) p.x = -pad;
        if (p.y < -pad) p.y = height + pad;
        else if (p.y > height + pad) p.y = -pad;
      }

      // 星座连线
      ctx.lineWidth = 0.75;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        const { x: ax, y: ay } = position(a);
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const end = position(b);
          const dx = ax - end.x;
          const dy = ay - end.y;
          const dist2 = dx * dx + dy * dy;
          if (dist2 > maxDist * maxDist) continue;
          const dist = Math.sqrt(dist2);
          const alpha = (1 - dist / maxDist) * lineBase;
          if (alpha < 0.012) continue;
          ctx.strokeStyle = `rgba(${accent}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(end.x, end.y);
          ctx.stroke();
        }
      }

      // 光点与菱形节点
      for (const p of particles) {
        const { x, y } = position(p);
        const twinkle = 0.72 + 0.28 * Math.sin(time * p.speed + p.phase);
        const rgb = p.color ? accent2 : accent;
        const glow = p.color ? glowB : glowA;

        const proximity =
          pointer.active && !reduced
            ? Math.max(0, 1 - Math.hypot(pointer.clientX - x, pointer.clientY - y) / 120)
            : 0;
        const glowSize = p.radius * (p.diamond ? 7 : 11) * (1 + proximity * 0.8);
        ctx.globalAlpha = (p.diamond ? 0.55 : 0.7) * twinkle * pointBase;
        ctx.drawImage(glow, x - glowSize / 2, y - glowSize / 2, glowSize, glowSize);

        if (p.diamond) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(Math.PI / 4 + time * 0.12 * (p.color ? -1 : 1));
          const half = p.radius;
          ctx.globalAlpha = 0.75 * twinkle * pointBase;
          ctx.strokeStyle = `rgba(${rgb}, 0.75)`;
          ctx.lineWidth = 1;
          ctx.strokeRect(-half, -half, half * 2, half * 2);
          ctx.fillStyle = `rgba(${rgb}, 0.16)`;
          ctx.fillRect(-half, -half, half * 2, half * 2);
          ctx.restore();
        } else {
          ctx.globalAlpha = 0.8 * twinkle * pointBase;
          ctx.fillStyle = `rgba(${rgb}, 0.85)`;
          ctx.beginPath();
          ctx.arc(x, y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if (pulse && !reduced) {
        const progress = (time - pulse.time) / 0.7;
        if (progress >= 0 && progress < 1) {
          ctx.strokeStyle = `rgba(${accent}, ${0.35 * (1 - progress)})`;
          ctx.lineWidth = 1.5 * (1 - progress);
          ctx.beginPath();
          ctx.arc(pulse.x, pulse.y, 4 + progress * 70, 0, Math.PI * 2);
          ctx.stroke();
        } else if (progress >= 1) pulse = null;
      }
    }

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      if (now - last < 15) return; // Cap at roughly 60 fps.
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      const easing = 1 - Math.exp(-dt * 5);
      pointer.x += (pointer.tx - pointer.x) * easing;
      pointer.y += (pointer.ty - pointer.y) * easing;
      draw(now / 1000, dt);
    }

    function start() {
      if (raf || reduced || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      if (reduced) draw(0, 0);
    }

    function onResize() {
      resize();
      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;
    }

    function onVisibility() {
      if (document.hidden) stop();
      else start();
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      pointer.active = true;
      pointer.clientX = event.clientX;
      pointer.clientY = event.clientY;
      pointer.tx = (event.clientX / width - 0.5) * 2;
      pointer.ty = (event.clientY / height - 0.5) * 2;
    }

    function onPointerLeave() {
      pointer.active = false;
      pointer.tx = 0;
      pointer.ty = 0;
    }

    function onPointerDown(event: PointerEvent) {
      if (event.pointerType === "touch" || reduced) return;
      pulse = { x: event.clientX, y: event.clientY, time: performance.now() / 1000 };
    }

    function onMotionChange() {
      reduced = motionQuery.matches;
      stop();
      if (reduced) draw(0, 0);
      else start();
    }

    const themeObserver = new MutationObserver(() => {
      palette = readPalette();
      glowA = makeGlow(palette.accent);
      glowB = makeGlow(palette.accent2);
      if (reduced) draw(0, 0);
    });

    resize();
    start();
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("blur", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);
    motionQuery.addEventListener("change", onMotionChange);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      stop();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      motionQuery.removeEventListener("change", onMotionChange);
      themeObserver.disconnect();
    };
  }, []);

  return (
    <div className="site-bg" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
