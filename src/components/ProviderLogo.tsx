import { CERRA_LOGO_URL } from '../lib/assets';

interface ProviderLogoProps {
  provider: string;
  modelId?: string;
  size?: 'sm' | 'md' | 'lg';
  onDark?: boolean;
}

const SIZE_CLASS = {
  sm: 'h-6 w-6 rounded-lg',
  md: 'h-7 w-7 rounded-lg',
  lg: 'h-10 w-10 rounded-xl',
} as const;

const NVIDIA_LOGO_URL = '/assets/aistudio/nvidia_49834d46.jpg';
const PRIME_INTELLECT_LOGO_URL = '/assets/aistudio/inttelect_ca70c506.png';
const LIQUID_AI_LOGO_URL = '/assets/aistudio/liquidai_fcbfb498.png';
const GLM_LOGO_URL = '/assets/aistudio/glm_06ac8818.jpg';
const GEMINI_LOGO_URL = '/assets/aistudio/gemini_ee522449.jpg';
const SUBQUADRATIC_LOGO_URL = '/assets/aistudio/Subquadratic_6618dc75.png';
const COHERE_LOGO_URL = '/assets/aistudio/comment_87ae1470.jpg';
const QWEN_LOGO_URL = '/assets/aistudio/qwen_140b7d8b.jpg';
const RECURSIVE_LOGO_URL = '/assets/aistudio/recursive_ed6631c6.jpeg';
const REFLECTION_LOGO_URL = '/assets/aistudio/reflection_e47cef07.png';
const PARTICLE_LOGO_URL = '/assets/aistudio/particle_ec748970.jpeg';
const SCALEDOWN_LOGO_URL = '/assets/aistudio/scaledown_a6833d9b.png';
const SENSENOVA_LOGO_URL = '/assets/aistudio/sensenova_543bcf0d.png';

const ANTHROPIC_LOGO_URL = '/assets/logos/anthropic.svg';
const OPENAI_LOGO_URL = '/assets/logos/openai.svg';
const DEEPSEEK_LOGO_URL = '/assets/logos/deepseek.svg';
const META_LOGO_URL = '/assets/logos/meta.svg';
const MISTRAL_LOGO_URL = '/assets/logos/mistral.svg';
const MICROSOFT_LOGO_URL = '/assets/logos/microsoft.svg';
const GEMMA_LOGO_URL = '/assets/logos/gemma.svg';
const GOOGLE_LOGO_URL = '/assets/logos/google.svg';
const LYRIA_LOGO_URL = '/assets/logos/lyria.svg';
const MINIMAX_LOGO_URL = '/assets/logos/minimax.svg';
const KIMI_LOGO_URL = '/assets/logos/kimi.svg';
const HUNYUAN_LOGO_URL = '/assets/logos/hunyuan.svg';
const XAI_LOGO_URL = '/assets/logos/xai.svg';
const XIAOMI_LOGO_URL = '/assets/logos/xiaomi.svg';
const AMAZON_LOGO_URL = '/assets/logos/amazon.svg';
const OPENROUTER_LOGO_URL = '/assets/logos/openrouter.svg';
const FLUX_LOGO_URL = '/assets/logos/flux.svg';
const MIDJOURNEY_LOGO_URL = '/assets/logos/midjourney.svg';
const IDEOGRAM_LOGO_URL = '/assets/logos/ideogram.svg';
const STABILITY_LOGO_URL = '/assets/logos/stability.svg';
const RECRAFT_LOGO_URL = '/assets/logos/recraft.svg';
const RUNWAY_LOGO_URL = '/assets/logos/runway.svg';
const KLING_LOGO_URL = '/assets/logos/kling.svg';
const LUMA_LOGO_URL = '/assets/logos/luma.svg';
const BYTEDANCE_LOGO_URL = '/assets/logos/bytedance.svg';
const WAN_LOGO_URL = '/assets/logos/wan.svg';
const HAILUO_LOGO_URL = '/assets/logos/hailuo.svg';
const SUNO_LOGO_URL = '/assets/logos/suno.svg';
const ELEVENLABS_LOGO_URL = '/assets/logos/elevenlabs.svg';
const XKIRO_LOGO_URL = '/assets/logos/xkiro.svg';
const GROQ_LOGO_URL = '/assets/logos/groq.svg';
const TOGETHER_LOGO_URL = '/assets/logos/together.svg';
const PERPLEXITY_LOGO_URL = '/assets/logos/perplexity.svg';
const BAICHUAN_LOGO_URL = '/assets/logos/baichuan.svg';
const ALLENAI_LOGO_URL = '/assets/logos/allenai.svg';
const NOUS_LOGO_URL = '/assets/logos/nous.svg';
const ARCEE_LOGO_URL = '/assets/logos/arcee.svg';
const AI21_LOGO_URL = '/assets/logos/ai21.svg';
const HUGGINGFACE_LOGO_URL = '/assets/logos/huggingface.svg';
const VENICE_LOGO_URL = '/assets/logos/venice.svg';
const SARVAM_LOGO_URL = '/assets/logos/sarvam.svg';

function normalize(raw?: string): string {
  return (raw || '').toLowerCase().replace(/^~+/, '').trim();
}

export function ProviderLogo({
  provider,
  modelId,
  size = 'md',
  onDark = false,
}: ProviderLogoProps) {
  const key = normalize(provider);
  const id = normalize(modelId);
  const boxCls = SIZE_CLASS[size];
  const lightRing = onDark ? '' : 'ring-1 ring-black/8';

  // Cerra AI platform mark
  if (key === 'cerra' || key === 'cerra-ai') {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-black shadow-sm`}
      >
        <img
          src={CERRA_LOGO_URL}
          alt="Cerra API"
          draggable={false}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  // Lyria / Lyra (Google DeepMind)
  if (id.includes('lyria') || id.includes('lyra') || key.includes('lyria') || key.includes('lyra')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white p-1 shadow-sm ${lightRing}`}
        title="Google DeepMind Lyria"
      >
        <img
          src={LYRIA_LOGO_URL}
          alt="Lyria"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // Gemma (official Google Gemma prism mark)
  if (id.includes('gemma') || key.includes('gemma')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white p-1 shadow-sm ${lightRing}`}
        title="Gemma"
      >
        <img
          src={GEMMA_LOGO_URL}
          alt="Gemma"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // Gemini & Google group mark (includes Imagen / Veo)
  if (
    id.includes('gemini') ||
    id.includes('imagen') ||
    id.includes('veo') ||
    key.includes('gemini') ||
    key === 'google' ||
    id.startsWith('google/') ||
    id.startsWith('gemini/')
  ) {
    const useGoogleG = key === 'google' && !id;
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white shadow-sm ${lightRing} ${
          useGoogleG ? 'p-1' : ''
        }`}
        title="Google Gemini"
      >
        <img
          src={useGoogleG ? GOOGLE_LOGO_URL : GEMINI_LOGO_URL}
          alt="Gemini"
          draggable={false}
          className={useGoogleG ? 'h-full w-full object-contain' : 'h-full w-full scale-[1.08] object-cover'}
        />
      </span>
    );
  }

  // NVIDIA
  if (key.includes('nvidia') || id.startsWith('nvidia/')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#76B900] shadow-sm`}
        title="NVIDIA"
      >
        <img
          src={NVIDIA_LOGO_URL}
          alt="NVIDIA"
          draggable={false}
          className="h-full w-full scale-[1.06] object-cover"
        />
      </span>
    );
  }

  // Prime Intellect
  if (key.includes('prime-intellect') || key.includes('prime') || id.includes('intellect')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-black shadow-sm`}
        title="Prime Intellect"
      >
        <img
          src={PRIME_INTELLECT_LOGO_URL}
          alt="Prime Intellect"
          draggable={false}
          className="h-full w-full scale-[1.06] object-cover"
        />
      </span>
    );
  }

  // Liquid AI
  if (key.includes('liquid') || id.includes('lfm')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#F5F5F5] shadow-sm ${lightRing}`}
        title="Liquid AI"
      >
        <img
          src={LIQUID_AI_LOGO_URL}
          alt="Liquid AI"
          draggable={false}
          className="h-full w-full scale-[1.06] object-cover"
        />
      </span>
    );
  }

  // Z.ai (Zhipu GLM)
  if (key.includes('z-ai') || key === 'zai' || key.includes('zhipu') || id.includes('glm')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-black shadow-sm`}
        title="Z.ai"
      >
        <img
          src={GLM_LOGO_URL}
          alt="Z.ai GLM"
          draggable={false}
          className="h-full w-full scale-[1.2] object-cover"
        />
      </span>
    );
  }

  // Subquadratic
  if (key.includes('subquadratic') || id.includes('subq')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white shadow-sm ${lightRing}`}
        title="Subquadratic"
      >
        <img
          src={SUBQUADRATIC_LOGO_URL}
          alt="Subquadratic"
          draggable={false}
          className="h-full w-full scale-[1.08] object-cover"
        />
      </span>
    );
  }

  // Cohere / Command
  if (key.includes('cohere') || id.startsWith('cohere/') || id.includes('command')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white shadow-sm ${lightRing}`}
        title="Cohere"
      >
        <img
          src={COHERE_LOGO_URL}
          alt="Cohere"
          draggable={false}
          className="h-full w-full scale-[1.12] object-cover"
        />
      </span>
    );
  }

  // Qwen / Alibaba
  if (key.includes('qwen') || id.startsWith('qwen/')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#184BFF] shadow-sm`}
        title="Qwen"
      >
        <img
          src={QWEN_LOGO_URL}
          alt="Qwen"
          draggable={false}
          className="h-full w-full scale-[1.14] object-cover"
        />
      </span>
    );
  }

  // DeepSeek
  if (key.includes('deepseek') || id.includes('deepseek')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white p-1 shadow-sm ${lightRing}`}
        title="DeepSeek"
      >
        <img
          src={DEEPSEEK_LOGO_URL}
          alt="DeepSeek"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // Meta / Llama
  if (key.includes('meta') || key.includes('llama') || id.includes('meta-llama/')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white p-1 shadow-sm ${lightRing}`}
        title="Meta"
      >
        <img
          src={META_LOGO_URL}
          alt="Meta"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // Mistral AI
  if (key.includes('mistral') || id.includes('mistral')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white p-1 shadow-sm ${lightRing}`}
        title="Mistral"
      >
        <img
          src={MISTRAL_LOGO_URL}
          alt="Mistral"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // OpenAI
  if (key.includes('openai') || id.startsWith('openai/')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white p-1 shadow-sm ${lightRing}`}
        title="OpenAI"
      >
        <img
          src={OPENAI_LOGO_URL}
          alt="OpenAI"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // Anthropic / Claude
  if (key.includes('anthropic') || id.includes('claude') || id.includes('haiku')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white p-1 shadow-sm ${lightRing}`}
        title="Anthropic Claude"
      >
        <img
          src={ANTHROPIC_LOGO_URL}
          alt="Anthropic"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // Microsoft
  if (key.includes('microsoft') || id.startsWith('microsoft/')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white p-1.5 shadow-sm ${lightRing}`}
        title="Microsoft"
      >
        <img
          src={MICROSOFT_LOGO_URL}
          alt="Microsoft"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // Amazon
  if (key.includes('amazon') || id.startsWith('amazon/')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white p-1 shadow-sm ${lightRing}`}
        title="Amazon"
      >
        <img
          src={AMAZON_LOGO_URL}
          alt="Amazon"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // MiniMax
  if (key.includes('minimax') || id.includes('minimax')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white p-1 shadow-sm ${lightRing}`}
        title="MiniMax"
      >
        <img
          src={MINIMAX_LOGO_URL}
          alt="MiniMax"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // Moonshot AI / Kimi
  if (key.includes('moonshot') || key.includes('kimi') || id.includes('kimi')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white p-1 shadow-sm ${lightRing}`}
        title="Moonshot AI Kimi"
      >
        <img
          src={KIMI_LOGO_URL}
          alt="Kimi"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // Tencent / Hunyuan
  if (key.includes('tencent') || id.startsWith('tencent/') || id.includes('hunyuan')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white p-0.5 shadow-sm ${lightRing}`}
        title="Tencent Hunyuan"
      >
        <img
          src={HUNYUAN_LOGO_URL}
          alt="Tencent"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // xAI / Grok
  if (key === 'x-ai' || key === 'xai' || id.startsWith('x-ai/') || id.includes('grok')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-black p-1 shadow-sm`}
        title="xAI Grok"
      >
        <img
          src={XAI_LOGO_URL}
          alt="xAI Grok"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // Xiaomi / MiMo
  if (key.includes('xiaomi') || id.startsWith('xiaomi/') || id.includes('mimo')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white p-0.5 shadow-sm ${lightRing}`}
        title="Xiaomi MiMo"
      >
        <img
          src={XIAOMI_LOGO_URL}
          alt="Xiaomi"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // Particle AI
  if (key.includes('particle') || id.includes('particle')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-black shadow-sm`}
        title="Particle AI"
      >
        <img
          src={PARTICLE_LOGO_URL}
          alt="Particle AI"
          draggable={false}
          className="h-full w-full scale-[1.06] object-cover"
        />
      </span>
    );
  }

  // Recursive
  if (key.includes('recursive') || id.includes('recursive') || id.includes('flint')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-black shadow-sm`}
        title="Recursive"
      >
        <img
          src={RECURSIVE_LOGO_URL}
          alt="Recursive"
          draggable={false}
          className="h-full w-full scale-[1.06] object-cover"
        />
      </span>
    );
  }

  // ScaleDown
  if (key.includes('scaledown') || id.includes('scaledown')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white shadow-sm ${lightRing}`}
        title="ScaleDown"
      >
        <img
          src={SCALEDOWN_LOGO_URL}
          alt="ScaleDown"
          draggable={false}
          className="h-full w-full object-contain p-1"
        />
      </span>
    );
  }

  // Auto Router
  if (key.includes('openrouter') || key.includes('auto')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white p-1 shadow-sm ${lightRing}`}
        title="Auto Router"
      >
        <img
          src={OPENROUTER_LOGO_URL}
          alt="Auto Router"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // Stealth
  if (key.includes('stealth')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#18181B] p-1 shadow-sm`}
        title="Stealth"
      >
        <img
          src={OPENROUTER_LOGO_URL}
          alt="Stealth"
          draggable={false}
          className="h-full w-full object-contain invert brightness-200"
        />
      </span>
    );
  }

  // Reflection
  if (key.includes('reflection') || id.includes('reflection') || id.includes('beam')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#F5F4EE] shadow-sm ${lightRing}`}
        title="Reflection"
      >
        <img
          src={REFLECTION_LOGO_URL}
          alt="Reflection"
          draggable={false}
          className="h-full w-full scale-[1.08] object-cover"
        />
      </span>
    );
  }

  // SenseNova
  if (key.includes('sensenova') || key.includes('sense') || id.includes('sensenova')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white shadow-sm ${lightRing}`}
        title="SenseNova"
      >
        <img
          src={SENSENOVA_LOGO_URL}
          alt="SenseNova"
          draggable={false}
          className="h-full w-full object-contain p-1"
        />
      </span>
    );
  }

  // Fish Audio
  if (key.includes('fish-audio') || key.includes('fishaudio') || id.includes('fish-audio')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#0F172A] text-[#38BDF8] shadow-sm`}
        title="Fish Audio"
      >
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 12c2.5-4.5 7-6 11-4.5 2 .75 3.7 2.2 5 4.5-1.3 2.3-3 3.75-5 4.5-4 1.5-8.5 0-11-4.5Z" />
          <path d="M2 8.5 4.8 12 2 15.5" />
          <circle cx="14.8" cy="11.4" r="1" fill="currentColor" stroke="none" />
        </svg>
      </span>
    );
  }

  // Black Forest Labs / FLUX
  if (key.includes('black-forest') || key === 'bfl' || key.includes('flux') || id.includes('flux') || id.includes('black-forest')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#111113] shadow-sm`} title="FLUX / Black Forest Labs">
        <img src={FLUX_LOGO_URL} alt="FLUX" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Midjourney
  if (key.includes('midjourney') || id.includes('midjourney')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#0B1220] shadow-sm`} title="Midjourney">
        <img src={MIDJOURNEY_LOGO_URL} alt="Midjourney" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Ideogram
  if (key.includes('ideogram') || id.includes('ideogram')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#16161A] shadow-sm`} title="Ideogram">
        <img src={IDEOGRAM_LOGO_URL} alt="Ideogram" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Stability AI / Stable Diffusion
  if (key.includes('stability') || id.includes('stability') || id.includes('stable-diffusion') || id.includes('sdxl') || id.includes('sd3')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#1E1B4B] shadow-sm`} title="Stability AI">
        <img src={STABILITY_LOGO_URL} alt="Stability AI" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Recraft
  if (key.includes('recraft') || id.includes('recraft')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#111827] shadow-sm`} title="Recraft">
        <img src={RECRAFT_LOGO_URL} alt="Recraft" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Runway
  if (key.includes('runway') || id.includes('runway')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#09090B] shadow-sm`} title="Runway">
        <img src={RUNWAY_LOGO_URL} alt="Runway" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Kling AI
  if (key.includes('kling') || key.includes('kwaivgi') || id.includes('kling') || id.includes('kwaivgi')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#071514] shadow-sm`} title="Kling AI">
        <img src={KLING_LOGO_URL} alt="Kling AI" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Luma AI
  if (key.includes('luma') || id.includes('luma')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#0B1021] shadow-sm`} title="Luma AI">
        <img src={LUMA_LOGO_URL} alt="Luma AI" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // ByteDance / Seedream / Seedance / Doubao
  if (key.includes('bytedance') || id.includes('bytedance') || id.includes('seedream') || id.includes('seedance') || id.includes('doubao')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white shadow-sm ${lightRing}`} title="ByteDance Seed">
        <img src={BYTEDANCE_LOGO_URL} alt="ByteDance" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Wan AI
  if (key === 'wan' || id.includes('wan-ai') || id.includes('wanx') || /wan[-_.]?\d/.test(id)) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#0F172A] shadow-sm`} title="Wan AI">
        <img src={WAN_LOGO_URL} alt="Wan AI" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Hailuo AI
  if (key.includes('hailuo') || id.includes('hailuo')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#18121E] shadow-sm`} title="Hailuo AI">
        <img src={HAILUO_LOGO_URL} alt="Hailuo AI" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Suno / Udio Music AI
  if (key.includes('suno') || key.includes('udio') || id.includes('suno') || id.includes('udio')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#141416] shadow-sm`} title="Suno AI">
        <img src={SUNO_LOGO_URL} alt="Suno AI" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // ElevenLabs
  if (key.includes('elevenlabs') || id.includes('elevenlabs')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-white shadow-sm ${lightRing}`} title="ElevenLabs">
        <img src={ELEVENLABS_LOGO_URL} alt="ElevenLabs" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Xkiro
  if (key.includes('xkiro') || id.includes('xkiro')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#041E17] shadow-sm`} title="Xkiro">
        <img src={XKIRO_LOGO_URL} alt="Xkiro" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Groq
  if (key === 'groq' || id.startsWith('groq/')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#F55036] shadow-sm`} title="Groq">
        <img src={GROQ_LOGO_URL} alt="Groq" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Together AI
  if (key.includes('together') || id.includes('together')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#0F172A] shadow-sm`} title="Together AI">
        <img src={TOGETHER_LOGO_URL} alt="Together AI" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Perplexity / Sonar
  if (key.includes('perplexity') || id.includes('perplexity') || id.includes('sonar')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#0F1E24] shadow-sm`} title="Perplexity">
        <img src={PERPLEXITY_LOGO_URL} alt="Perplexity" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // 01.AI / StepFun / Baidu Ernie / Baichuan
  if (key.includes('01-ai') || key.includes('stepfun') || key.includes('baidu') || id.includes('step-') || id.includes('ernie') || id.includes('yi-')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#1E293B] shadow-sm`} title="01.AI / StepFun">
        <img src={BAICHUAN_LOGO_URL} alt="01.AI" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // AllenAI / Olmo
  if (key.includes('allenai') || id.includes('allenai') || id.includes('olmo') || id.includes('molmo')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#0F4C81] shadow-sm`} title="AllenAI">
        <img src={ALLENAI_LOGO_URL} alt="AllenAI" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Nous Research / Hermes
  if (key.includes('nous') || id.includes('nous') || id.includes('hermes')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#18181B] shadow-sm`} title="Nous Research">
        <img src={NOUS_LOGO_URL} alt="Nous Research" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Arcee AI
  if (key.includes('arcee') || id.includes('arcee') || id.includes('trinity')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#0B132B] shadow-sm`} title="Arcee AI">
        <img src={ARCEE_LOGO_URL} alt="Arcee AI" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // AI21 Labs / Jamba
  if (key.includes('ai21') || id.includes('ai21') || id.includes('jamba')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#311042] shadow-sm`} title="AI21 Labs">
        <img src={AI21_LOGO_URL} alt="AI21" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // HuggingFace
  if (key.includes('huggingface') || id.startsWith('hf/')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#FFFBEB] shadow-sm ${lightRing}`} title="HuggingFace">
        <img src={HUGGINGFACE_LOGO_URL} alt="HuggingFace" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Venice / Dolphin
  if (key.includes('venice') || id.includes('venice') || id.includes('dolphin')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#111827] shadow-sm`} title="Venice AI">
        <img src={VENICE_LOGO_URL} alt="Venice AI" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // Inception / Mercury / Sarvam
  if (key.includes('inception') || key.includes('sarvam') || id.includes('mercury') || id.includes('sarvam')) {
    return (
      <span className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden bg-[#0C1427] shadow-sm`} title="Inception / Sarvam">
        <img src={SARVAM_LOGO_URL} alt="Inception" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  // YuianAI special fallback
  if (key.includes('yuianai') || id.startsWith('yuianai/')) {
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center font-mono text-[11px] font-bold tracking-tight ${
          onDark
            ? 'bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-300/35'
            : 'bg-[#064734] text-[#F7F7FF]'
        }`}
        title="Cerra Special"
      >
        YA
      </span>
    );
  }

  // Fallback monogram
  const letter = (key[0] || 'A').toUpperCase();
  return (
    <span
      className={`inline-flex ${boxCls} shrink-0 items-center justify-center font-mono text-[11px] font-semibold ${
        onDark
          ? 'bg-white/18 text-white'
          : 'bg-[#E6F0EC] text-[#064734]'
      }`}
      title={provider}
    >
      {letter}
    </span>
  );
}
