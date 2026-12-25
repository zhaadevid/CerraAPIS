// Static ES imports ensure Vite bundles every artwork reliably into dist/
import bgEmeraldSilk from '../assets/images/model_bg_emerald_silk_1798013214101.jpg';
import bgBotanicalGlass from '../assets/images/model_bg_botanical_glass_1798013214387.jpg';
import bgObsidianLeaf from '../assets/images/model_bg_obsidian_leaf_1798013214213.jpg';
import bgArchCurves from '../assets/images/model_bg_arch_curves_1798013215811.jpg';
import bgPrismRefraction from '../assets/images/model_bg_prism_refraction_1798013215852.jpg';
import bgDeepSeek from '../assets/images/model_bg_deepseek_1798232980355.jpg';
import bgNvidia from '../assets/images/model_bg_nvidia_1798232980994.jpg';
import bgQwen from '../assets/images/model_bg_qwen_1798232981389.jpg';
import bgGemini from '../assets/images/model_bg_gemini_1798232978728.jpg';
import bgOpenAI from '../assets/images/model_bg_openai_1798232981898.jpg';
import bgMeta from '../assets/images/model_bg_meta_1798232981369.jpg';
import profileAvatar from '../assets/images/profile_avatar_cerra_1798013219140.jpg';

// Brand logo uploaded by the user (also available as /favicon.ico)
export const CERRA_LOGO_URL = '/logo.png';

export const MODEL_BACKGROUNDS: string[] = [
  bgDeepSeek,
  bgNvidia,
  bgQwen,
  bgGemini,
  bgOpenAI,
  bgMeta,
  bgArchCurves,
  bgObsidianLeaf,
  bgBotanicalGlass,
  bgPrismRefraction,
  bgEmeraldSilk,
];

export const PROFILE_AVATAR_URL = profileAvatar;

const FAMILY_BACKGROUND_RULES: Array<{ pattern: RegExp; image: string }> = [
  { pattern: /\bdeepseek\b|deepseek\//i, image: bgDeepSeek },
  { pattern: /\b(nvidia|nemotron)\b|nvidia\//i, image: bgNvidia },
  { pattern: /\b(qwen|qwq|inferway)\b|qwen\//i, image: bgQwen },
  { pattern: /\b(google|gemini|gemma|lyria|veo|imagen)\b|(google|gemini)\//i, image: bgGemini },
  { pattern: /\b(openai|gpt|codex|sora|whisper|o1|o3|o4)\b|openai\//i, image: bgOpenAI },
  { pattern: /\b(meta|llama)\b|meta-llama\//i, image: bgMeta },
  { pattern: /\b(anthropic|claude|sonnet|haiku|opus)\b|anthropic\//i, image: bgArchCurves },
  { pattern: /\b(mistral|mixtral|codestral|pixtral|devstral)\b|mistral/i, image: bgObsidianLeaf },
  { pattern: /\b(cohere|command|microsoft|phi)\b|(cohere|microsoft)\//i, image: bgBotanicalGlass },
  { pattern: /\b(moonshot|kimi|x-ai|xai|grok|minimax)\b|(moonshot|x-ai|minimax)\//i, image: bgPrismRefraction },
  { pattern: /\b(z-ai|zai|zhipu|glm|xiaomi|mimo|amazon|nova|ergo)\b/i, image: bgEmeraldSilk },
];

export function getModelBackground(modelId: string, index = 0, group?: string): string {
  const target = `${group || ''} ${modelId || ''}`.toLowerCase();
  for (const rule of FAMILY_BACKGROUND_RULES) {
    if (rule.pattern.test(target)) {
      return rule.image;
    }
  }
  let hash = 0;
  for (let i = 0; i < target.length; i++) {
    hash = (hash * 31 + target.charCodeAt(i)) >>> 0;
  }
  return MODEL_BACKGROUNDS[(hash + index) % MODEL_BACKGROUNDS.length];
}

const OBJECT_POSITIONS = [
  'object-center',
  'object-top',
  'object-bottom',
  'object-left',
  'object-right',
];

export function getModelBackgroundPosition(modelId: string): string {
  let hash = 0;
  for (let i = 0; i < modelId.length; i++) {
    hash = (hash * 17 + modelId.charCodeAt(i)) >>> 0;
  }
  return OBJECT_POSITIONS[hash % OBJECT_POSITIONS.length];
}
