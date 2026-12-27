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
  const idLower = (modelId || '').toLowerCase().replace(/^~+/, '').trim();
  const base = (raw || '').toLowerCase().replace(/^~+/, '').trim();

  const slashIdx = idLower.indexOf('/');
  const idPrefix = slashIdx > 0 ? idLower.slice(0, slashIdx).trim() : '';
  const idSlug = slashIdx > 0 ? idLower.slice(slashIdx + 1).trim() : idLower;

  const detectFromText = (txt: string, strictPrefix: boolean): string | null => {
    if (!txt) return null;
    if (txt.includes('deepseek')) return 'deepseek';
    if (txt.includes('qwen') || /\bqwq\b|qwq-/.test(txt)) return 'qwen';
    if (txt.includes('nvidia') || /\bnemotron\b|nemotron-/.test(txt)) return 'nvidia';
    if (
      txt === 'google' ||
      txt === 'gemini' ||
      txt === 'gemma' ||
      (strictPrefix
        ? txt.startsWith('google') || txt.startsWith('gemini')
        : /\b(gemini|gemma|imagen|veo|lyria|learnlm)\b|gemini-|gemma-/.test(txt))
    ) {
      return 'google';
    }
    if (
      txt === 'openai' ||
      (strictPrefix
        ? txt.startsWith('openai')
        : /\b(gpt|chatgpt|dall-e|whisper|tts-1|codex)\b|gpt[-_.]?\d|^o[134](?:-|$)|\/o[134](?:-|$)/.test(txt))
    ) {
      return 'openai';
    }
    if (
      txt === 'anthropic' ||
      txt === 'claude' ||
      (strictPrefix ? txt.startsWith('anthropic') : /\bclaude\b|claude-/.test(txt))
    ) {
      return 'anthropic';
    }
    if (txt === 'x-ai' || txt === 'xai' || /\bgrok\b|grok-/.test(txt)) return 'x-ai';
    if (/\b(mistral|mixtral|codestral|pixtral|ministral|devstral|magistral)\b|mistral|mixtral/.test(txt)) {
      return 'mistral';
    }
    if (txt === 'z-ai' || txt === 'zai' || txt === 'zhipu' || /\b(glm|chatglm)\b|glm-/.test(txt)) {
      return 'z-ai';
    }
    if (txt.includes('moonshot') || /\bkimi\b|kimi-/.test(txt)) return 'moonshot';
    if (txt.includes('minimax') || /\bminimax\b/.test(txt)) return 'minimax';
    if (txt === 'meta' || txt === 'meta-llama' || txt.includes('meta-llama') || txt.includes('llama')) {
      return 'meta';
    }
    if (txt === 'cohere' || /\b(command-r|command-a)\b|cohere\//.test(txt)) return 'cohere';
    if (txt === 'microsoft' || /\bphi-[234]|wizardlm/.test(txt)) return 'microsoft';
    if (txt === 'amazon' || /\bnova-(pro|lite|micro|premier)\b/.test(txt)) return 'amazon';
    if (txt === 'tencent' || txt.includes('hunyuan')) return 'tencent';
    if (txt.includes('xiaomi') || /\bmimo\b/.test(txt)) return 'xiaomi';
    if (txt.includes('prime-intellect') || /\bintellect\b/.test(txt)) return 'prime-intellect';
    if (txt.includes('particle')) return 'particle-ai';
    if (txt.includes('recursive')) return 'recursive';
    if (txt.includes('liquid') || /\blfm-/.test(txt)) return 'liquid';
    if (txt.includes('scaledown')) return 'scaledown';
    if (txt.includes('stealth')) return 'stealth';
    if (txt.includes('reflection')) return 'reflection';
    if (txt.includes('subquadratic')) return 'subquadratic';
    if (txt.includes('sensenova')) return 'sensenova';
    if (txt.includes('fish-audio') || txt.includes('fishaudio')) return 'fish-audio';
    if (txt.includes('black-forest-labs') || /\b(flux|bfl)\b|flux[-./]/.test(txt)) return 'black-forest-labs';
    if (txt.includes('midjourney')) return 'midjourney';
    if (txt.includes('ideogram')) return 'ideogram';
    if (txt.includes('stability') || /\b(stable-diffusion|sdxl|sd3)\b|sd-\d/.test(txt)) return 'stability';
    if (txt.includes('recraft')) return 'recraft';
    if (txt.includes('runway') || /\bgen-[34]\b/.test(txt)) return 'runway';
    if (txt.includes('kling') || txt.includes('kwaivgi') || txt.includes('kuaishou')) return 'kling';
    if (txt.includes('luma') || txt.includes('lumalabs')) return 'luma';
    if (txt.includes('bytedance') || txt.includes('seedream') || txt.includes('seedance') || txt.includes('doubao')) return 'bytedance';
    if (/\b(wanx|wan-ai|wan2)\b|wan[-_.]\d/.test(txt)) return 'wan';
    if (txt.includes('hailuo')) return 'hailuo';
    if (txt.includes('suno') || txt.includes('udio')) return 'suno';
    if (txt.includes('elevenlabs') || txt.includes('eleven-')) return 'elevenlabs';
    if (txt.includes('xkiro')) return 'xkiro';
    if (txt === 'groq' || txt.startsWith('groq/')) return 'groq';
    if (txt.includes('together')) return 'together';
    if (txt.includes('perplexity') || /\bsonar\b|sonar-/.test(txt)) return 'perplexity';
    if (txt.includes('allenai') || /\b(olmo|molmo|tulu)\b/.test(txt)) return 'allenai';
    if (txt.includes('nous') || /\bhermes\b/.test(txt)) return 'nousresearch';
    if (txt.includes('arcee') || /\btrinity\b/.test(txt)) return 'arcee-ai';
    if (txt.includes('ai21') || /\bjamba\b/.test(txt)) return 'ai21';
    if (txt.includes('stepfun') || txt.includes('01-ai') || txt.includes('baichuan') || txt.includes('baidu') || /\b(ernie|yi-)\b/.test(txt)) return '01-ai';
    if (txt.includes('huggingface') || txt.startsWith('hf/')) return 'huggingface';
    if (txt.includes('venice') || txt.includes('dolphin') || txt.includes('cognitivecomputations')) return 'venice';
    if (txt.includes('sarvam') || txt.includes('inception') || /\bmercury\b/.test(txt)) return 'inception';
    if (txt === 'yuianai') return 'yuianai';
    if (txt === 'openrouter') return 'openrouter';
    return null;
  };

  const fromSlugFamily = detectFromText(idSlug, false);
  if (fromSlugFamily) return fromSlugFamily;

  const fromIdPrefix = detectFromText(idPrefix, true);
  if (fromIdPrefix) return fromIdPrefix;

  const fromFullId = detectFromText(idLower, false);
  if (fromFullId) return fromFullId;

  const fromRaw = detectFromText(base, false);
  if (fromRaw) return fromRaw;

  if (base.includes('inferway')) return 'qwen';
  if (base.includes('cerra')) return 'google';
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
  'black-forest-labs': 'FLUX (Black Forest)',
  midjourney: 'Midjourney',
  ideogram: 'Ideogram',
  stability: 'Stability AI',
  recraft: 'Recraft',
  runway: 'Runway',
  kling: 'Kling AI',
  luma: 'Luma AI',
  bytedance: 'ByteDance Seed',
  wan: 'Wan AI',
  hailuo: 'Hailuo AI',
  suno: 'Suno AI',
  elevenlabs: 'ElevenLabs',
  xkiro: 'Xkiro',
  groq: 'Groq',
  together: 'Together AI',
  perplexity: 'Perplexity',
  allenai: 'AllenAI',
  nousresearch: 'Nous Research',
  'arcee-ai': 'Arcee AI',
  ai21: 'AI21 Labs',
  '01-ai': '01.AI / StepFun',
  huggingface: 'HuggingFace',
  venice: 'Venice / Dolphin',
  inception: 'Inception / Sarvam',
  yuianai: 'Cerra Special',
  openrouter: 'OpenRouter',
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

export function stripElicitationTags(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/<ElicitationsGroup\b[^>]*>[\s\S]*?<\/ElicitationsGroup>/gi, '')
    .replace(/<\/?ElicitationsGroup\b[^>]*>/gi, '')
    .replace(/<Elicitation\b[^>]*\/?>(?:[\s\S]*?<\/Elicitation>)?/gi, '')
    .replace(/<\/Elicitation>/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd();
}

export const DEFAULT_USD_TO_IDR = 18000;

export function formatPerMillionIdr(
  rawPrice?: string,
  usdToIdr: number = DEFAULT_USD_TO_IDR
): string {
  const num = Number(rawPrice ?? 0);
  if (!Number.isFinite(num) || num <= 0) return 'Rp.0';
  const perMUsd = num < 0.001 ? num * 1_000_000 : num;
  const rate = Number.isFinite(usdToIdr) && usdToIdr > 0 ? usdToIdr : DEFAULT_USD_TO_IDR;
  const idr = Math.round(perMUsd * rate);
  return `Rp.${idr.toLocaleString('id-ID')}`;
}

export function formatPerMillionUsd(rawPrice?: string): string {
  const num = Number(rawPrice ?? 0);
  if (!Number.isFinite(num) || num <= 0) return '$0';
  const perM = num < 0.001 ? num * 1_000_000 : num;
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
