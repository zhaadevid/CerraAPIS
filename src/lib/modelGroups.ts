/**
 * Shared helpers for normalizing AI model group names and stripping
 * noisy parenthetical suffixes like "(Free)" or "(----)".
 */

export function cleanModelName(raw: string): string {
  return (raw || '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s*\[[^\]]*\]\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/:\s*$/, '')
    .trim();
}

export function stripFreeSuffix(rawId: string): string {
  return (rawId || '').trim().replace(/:free$/i, '');
}

export function normalizeGroupSlug(raw: string, modelId?: string): string {
  const combined = `${raw || ''} ${modelId || ''}`.toLowerCase().replace(/^~+/, '').trim();
  const base = (raw || '').toLowerCase().replace(/^~+/, '').trim();

  if (base.includes('qwen') || combined.includes('qwen/')) return 'qwen';
  if (base.includes('meta') || base.includes('llama') || combined.includes('meta-llama/')) return 'meta';
  if (base.includes('google') || base.includes('gemini') || combined.startsWith('google/') || combined.startsWith('gemini/')) return 'google';
  if (base.includes('nvidia') || combined.includes('nvidia/')) return 'nvidia';
  if (base.includes('cohere') || combined.includes('cohere/')) return 'cohere';
  if (base.includes('deepseek') || combined.includes('deepseek')) return 'deepseek';
  if (base.includes('mistral') || combined.includes('mistral')) return 'mistral';
  if (base.includes('z-ai') || base.includes('zai') || base.includes('zhipu') || base.includes('glm') || combined.includes('glm')) return 'z-ai';
  if (base.includes('openai') || combined.includes('openai/')) return 'openai';
  if (base.includes('anthropic') || combined.includes('anthropic/')) return 'anthropic';
  if (base.includes('microsoft') || combined.includes('microsoft/')) return 'microsoft';
  if (base.includes('amazon') || combined.includes('amazon/')) return 'amazon';
  if (base.includes('minimax') || combined.includes('minimax/')) return 'minimax';
  if (base.includes('moonshot') || base.includes('kimi') || combined.includes('moonshot')) return 'moonshot';
  if (base.includes('tencent') || combined.includes('tencent/')) return 'tencent';
  if (base === 'x-ai' || base === 'xai' || combined.includes('x-ai/') || combined.includes('grok')) return 'x-ai';
  if (base.includes('xiaomi') || combined.includes('xiaomi/')) return 'xiaomi';
  if (base.includes('prime-intellect') || base.includes('prime')) return 'prime-intellect';
  if (base.includes('particle')) return 'particle-ai';
  if (base.includes('recursive')) return 'recursive';
  if (base.includes('liquid')) return 'liquid';
  if (base.includes('scaledown')) return 'scaledown';
  if (base.includes('stealth')) return 'stealth';
  if (base.includes('reflection')) return 'reflection';
  if (base.includes('subquadratic')) return 'subquadratic';
  if (base.includes('sensenova')) return 'sensenova';
  if (base.includes('fish-audio') || base.includes('fishaudio') || combined.includes('fish-audio/')) return 'fish-audio';
  if (base.includes('openrouter')) return 'openrouter';
  if (base.includes('inferway')) return 'qwen';
  if (base.includes('yuianai') || combined.startsWith('yuianai/')) return 'yuianai';
  if (base.includes('cerra') || base.includes('gemini-helium')) return 'google';
  return base || 'other';
}

const GROUP_LABELS: Record<string, string> = {
  qwen: 'Qwen',
  meta: 'Meta',
  google: 'Google',
  nvidia: 'NVIDIA',
  cohere: 'Cohere',
  deepseek: 'DeepSeek',
  mistral: 'Mistral',
  'z-ai': 'Z.ai',
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  microsoft: 'Microsoft',
  amazon: 'Amazon',
  minimax: 'MiniMax',
  moonshot: 'Moonshot AI',
  tencent: 'Tencent',
  'x-ai': 'xAI',
  xiaomi: 'Xiaomi',
  'prime-intellect': 'Prime Intellect',
  'particle-ai': 'Particle AI',
  recursive: 'Recursive',
  liquid: 'Liquid AI',
  scaledown: 'ScaleDown',
  stealth: 'Stealth',
  reflection: 'Reflection',
  subquadratic: 'Subquadratic',
  sensenova: 'SenseNova',
  'fish-audio': 'Fish Audio',
  yuianai: 'Cerra Special',
  openrouter: 'Auto Router',
  other: 'Lainnya',
};

export function formatGroupLabel(slug: string): string {
  const key = (slug || '').toLowerCase().replace(/^~+/, '').trim();
  if (GROUP_LABELS[key]) return GROUP_LABELS[key];
  return cleanModelName(
    key
      .split(/[-_]+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ')
  );
}

export function sanitizeModelDescription(raw: string): string {
  return (raw || '')
    .replace(/https?:\/\/(?:[\w-]+\.)?(?:openrouter\.ai|xkiro\.com|yuianai\.me)\S*/gi, '')
    .replace(/\bmelalui\s+gateway\s+(?:openrouter|xkiro(?:\.com)?|yuianai(?:\.me)?)\.?\b/gi, '')
    .replace(/\blewat\s+yuianai\b/gi, 'lewat Cerra API')
    .replace(/\b(?:openrouter(?:\.ai)?|xkiro(?:\.com)?|yuianai(?:\.me)?)\b/gi, 'Cerra API')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export const DEFAULT_USD_TO_IDR = 18000;

export function formatPerMillionIdr(
  rawPrice?: string,
  usdToIdr: number = DEFAULT_USD_TO_IDR
): string {
  const num = Number(rawPrice ?? 0);
  if (!Number.isFinite(num) || num <= 0) return 'Rp.0';
  const perMUsd = num < 0.005 ? num * 1_000_000 : num;
  const rate = Number.isFinite(usdToIdr) && usdToIdr > 0 ? usdToIdr : DEFAULT_USD_TO_IDR;
  const idr = Math.round(perMUsd * rate);
  return `Rp.${idr.toLocaleString('id-ID')}`;
}

export function formatPerMillionUsd(rawPrice?: string): string {
  const num = Number(rawPrice ?? 0);
  if (!Number.isFinite(num) || num <= 0) return '$0';
  const perM = num < 0.005 ? num * 1_000_000 : num;
  if (perM >= 10) return `$${perM.toFixed(0)}`;
  if (Number.isInteger(perM)) return `$${perM}`;
  if (perM < 1) return `$${Number(perM.toFixed(3))}`;
  return `$${perM.toFixed(2).replace(/0$/, '')}`;
}

export function formatPerRequestUsd(rawPrice?: string): string {
  const num = Number(rawPrice ?? 0);
  if (!Number.isFinite(num) || num <= 0) return '$0';
  return `$${num.toFixed(2).replace(/\.?0+$/, '')}`;
}
