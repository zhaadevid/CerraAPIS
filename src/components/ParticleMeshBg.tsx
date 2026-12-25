import { useEffect, useRef } from 'react';

interface ParticleMeshBgProps {
  seed: string;
  family?: string;
  colorMode?: 'family' | 'emerald-white';
  className?: string;
  nodeCount?: number;
  maxLinkDist?: number;
  interactive?: boolean;
}

interface MeshPalette {
  bgFrom: string;
  bgTo: string;
  node: string;
  glow: string;
  lineRgb: string;
}

const FAMILY_PALETTES: Array<{ pattern: RegExp; palette: MeshPalette }> = [
  {
    pattern: /\bdeepseek\b|deepseek\//i,
    palette: {
      bgFrom: '#040C1E',
      bgTo: '#0A2558',
      node: '#60A5FA',
      glow: 'rgba(56, 189, 248, 0.45)',
      lineRgb: '96, 165, 250',
    },
  },
  {
    pattern: /\b(nvidia|nemotron)\b|nvidia\//i,
    palette: {
      bgFrom: '#04140D',
      bgTo: '#0B3A23',
      node: '#4ADE80',
      glow: 'rgba(74, 222, 128, 0.42)',
      lineRgb: '74, 222, 128',
    },
  },
  {
    pattern: /\b(qwen|qwq|inferway)\b|qwen\//i,
    palette: {
      bgFrom: '#0E0720',
      bgTo: '#2E1065',
      node: '#C084FC',
      glow: 'rgba(167, 139, 250, 0.45)',
      lineRgb: '192, 132, 252',
    },
  },
  {
    pattern: /\b(google|gemini|gemma|lyria|veo|imagen)\b|(google|gemini)\//i,
    palette: {
      bgFrom: '#051024',
      bgTo: '#0F3460',
      node: '#67E8F9',
      glow: 'rgba(103, 232, 249, 0.45)',
      lineRgb: '125, 211, 252',
    },
  },
  {
    pattern: /\b(openai|gpt|codex|sora|whisper|o1|o3|o4)\b|openai\//i,
    palette: {
      bgFrom: '#0B0D10',
      bgTo: '#1F2937',
      node: '#E5E7EB',
      glow: 'rgba(229, 231, 235, 0.35)',
      lineRgb: '209, 213, 219',
    },
  },
  {
    pattern: /\b(meta|llama)\b|meta-llama\//i,
    palette: {
      bgFrom: '#040F26',
      bgTo: '#13357B',
      node: '#93C5FD',
      glow: 'rgba(59, 130, 246, 0.45)',
      lineRgb: '96, 165, 250',
    },
  },
  {
    pattern: /\b(anthropic|claude|sonnet|haiku|opus)\b|anthropic\//i,
    palette: {
      bgFrom: '#170E07',
      bgTo: '#422512',
      node: '#FDBA74',
      glow: 'rgba(251, 146, 60, 0.38)',
      lineRgb: '253, 186, 116',
    },
  },
  {
    pattern: /\b(mistral|mixtral|codestral|pixtral|devstral)\b|mistral/i,
    palette: {
      bgFrom: '#18090F',
      bgTo: '#4C1427',
      node: '#FB7185',
      glow: 'rgba(251, 113, 133, 0.4)',
      lineRgb: '251, 113, 133',
    },
  },
  {
    pattern: /\b(cohere|command|microsoft|phi)\b|(cohere|microsoft)\//i,
    palette: {
      bgFrom: '#04171A',
      bgTo: '#0E3F47',
      node: '#5EEAD4',
      glow: 'rgba(45, 212, 191, 0.4)',
      lineRgb: '94, 234, 212',
    },
  },
  {
    pattern: /\b(moonshot|kimi|x-ai|xai|grok|minimax)\b|(moonshot|x-ai|minimax)\//i,
    palette: {
      bgFrom: '#0B0B1E',
      bgTo: '#23235C',
      node: '#A5B4FC',
      glow: 'rgba(129, 140, 248, 0.42)',
      lineRgb: '165, 180, 252',
    },
  },
  {
    pattern: /\b(z-ai|zai|zhipu|glm|xiaomi|mimo|amazon|nova|ergo)\b/i,
    palette: {
      bgFrom: '#041812',
      bgTo: '#084231',
      node: '#6EE7B7',
      glow: 'rgba(52, 211, 153, 0.42)',
      lineRgb: '110, 231, 183',
    },
  },
];

const DEFAULT_PALETTE: MeshPalette = {
  bgFrom: '#041712',
  bgTo: '#064734',
  node: '#6EE7B7',
  glow: 'rgba(52, 211, 153, 0.4)',
  lineRgb: '110, 231, 183',
};

function getPalette(seed: string, family?: string): MeshPalette {
  const target = `${family || ''} ${seed || ''}`.toLowerCase();
  for (const item of FAMILY_PALETTES) {
    if (item.pattern.test(target)) return item.palette;
  }
  return DEFAULT_PALETTE;
}

function createSeededRandom(seed: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

const EMERALD_WHITE_PALETTE: MeshPalette = {
  bgFrom: '#031711',
  bgTo: '#064734',
  node: '#4ADE80',
  glow: 'rgba(52, 211, 153, 0.42)',
  lineRgb: '74, 222, 128',
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function interpolateGreenWhiteRgb(t: number): [number, number, number] {
  // t = 0 -> vibrant emerald green (34, 211, 138), t = 1 -> crisp pure white (255, 255, 255)
  const clamped = Math.max(0, Math.min(1, t));
  return [
    Math.round(lerp(34, 255, clamped)),
    Math.round(lerp(211, 255, clamped)),
    Math.round(lerp(138, 255, clamped)),
  ];
}

export function ParticleMeshBg({
  seed,
  family,
  colorMode = 'family',
  className = '',
  nodeCount = 26,
  maxLinkDist = 86,
  interactive = true,
}: ParticleMeshBgProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const palette = colorMode === 'emerald-white' ? EMERALD_WHITE_PALETTE : getPalette(seed, family);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const parent = canvas.parentElement;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = 300;
    let height = 252;
    let dpr = 1;
    let particles: Particle[] = [];
    let rafId = 0;
    let visible = true;

    const rand = createSeededRandom(`${family || ''}:${seed}`);

    const initParticles = () => {
      particles = Array.from({ length: nodeCount }, () => {
        const angle = rand() * Math.PI * 2;
        const speed = 0.14 + rand() * 0.24;
        return {
          x: rand() * width,
          y: rand() * height,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 1.15 + rand() * 1.55,
          alpha: 0.45 + rand() * 0.5,
          phase: rand() * Math.PI * 2,
        };
      });
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(120, Math.round(rect.width));
      height = Math.max(120, Math.round(rect.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (particles.length === 0) initParticles();
      else {
        for (const p of particles) {
          p.x = Math.min(width, Math.max(0, p.x));
          p.y = Math.min(height, Math.max(0, p.y));
        }
      }
    };

    let tick = 0;
    const isColorCycle = colorMode === 'emerald-white';

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      if (!reducedMotion) {
        tick += 0.016;
      }

      // Move particles softly and bounce smoothly at borders
      if (!reducedMotion) {
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x <= 0 || p.x >= width) {
            p.vx = -p.vx;
            p.x = Math.min(width, Math.max(0, p.x));
          }
          if (p.y <= 0 || p.y >= height) {
            p.vy = -p.vy;
            p.y = Math.min(height, Math.max(0, p.y));
          }
        }
      }

      const pointer = pointerRef.current;

      // Draw interconnected mesh web ("jaring-jaring")
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        const aMix = isColorCycle ? 0.5 + 0.5 * Math.sin(tick * 1.2 + a.phase) : 0;

        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < maxLinkDist * maxLinkDist) {
            const dist = Math.sqrt(distSq);
            const strength = 1 - dist / maxLinkDist;
            let strokeColor = `rgba(${palette.lineRgb}, ${(strength * 0.44).toFixed(3)})`;
            if (isColorCycle) {
              const bMix = 0.5 + 0.5 * Math.sin(tick * 1.2 + b.phase);
              const [r, g, bl] = interpolateGreenWhiteRgb((aMix + bMix) * 0.5);
              strokeColor = `rgba(${r}, ${g}, ${bl}, ${(strength * 0.52).toFixed(3)})`;
            }
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 0.75 + strength * 0.55;
            ctx.stroke();
          }
        }

        // Pointer mesh links on hover
        if (interactive && pointer.active) {
          const pdx = a.x - pointer.x;
          const pdy = a.y - pointer.y;
          const pMax = maxLinkDist * 1.25;
          const pDistSq = pdx * pdx + pdy * pdy;
          if (pDistSq < pMax * pMax) {
            const pDist = Math.sqrt(pDistSq);
            const pStrength = 1 - pDist / pMax;
            let pointerStroke = `rgba(${palette.lineRgb}, ${(pStrength * 0.65).toFixed(3)})`;
            if (isColorCycle) {
              const [r, g, bl] = interpolateGreenWhiteRgb(aMix);
              pointerStroke = `rgba(${r}, ${g}, ${bl}, ${(pStrength * 0.75).toFixed(3)})`;
            }
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = pointerStroke;
            ctx.lineWidth = 0.9 + pStrength * 0.5;
            ctx.stroke();
          }
        }
      }

      // Draw glowing particle nodes
      for (const p of particles) {
        if (isColorCycle) {
          const mix = 0.5 + 0.5 * Math.sin(tick * 1.2 + p.phase);
          const [r, g, b] = interpolateGreenWhiteRgb(mix);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.28)`;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 1.12, 0, Math.PI * 2);
          ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
          ctx.globalAlpha = Math.min(1, p.alpha + 0.15);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2);
          ctx.fillStyle = palette.glow;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = palette.node;
          ctx.globalAlpha = p.alpha;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      if (!reducedMotion && visible) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handlePointerMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
    };

    resize();
    drawFrame();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const isVisible = entries.some((entry) => entry.isIntersecting);
              visible = isVisible;
              if (visible && !reducedMotion) {
                window.cancelAnimationFrame(rafId);
                rafId = window.requestAnimationFrame(drawFrame);
              } else {
                window.cancelAnimationFrame(rafId);
              }
            },
            { threshold: 0.05 }
          )
        : null;
    io?.observe(canvas);

    if (interactive && parent) {
      parent.addEventListener('mousemove', handlePointerMove);
      parent.addEventListener('mouseleave', handlePointerLeave);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      io?.disconnect();
      if (interactive && parent) {
        parent.removeEventListener('mousemove', handlePointerMove);
        parent.removeEventListener('mouseleave', handlePointerLeave);
      }
    };
  }, [seed, family, colorMode, nodeCount, maxLinkDist, interactive, palette.glow, palette.lineRgb, palette.node]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      style={{
        background: `radial-gradient(circle at 82% 18%, ${palette.bgTo} 0%, ${palette.bgFrom} 72%)`,
      }}
    >
      <canvas ref={canvasRef} className="h-full w-full" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/72 via-black/26 to-black/10" />
    </div>
  );
}
