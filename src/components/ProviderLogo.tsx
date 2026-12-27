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

// Dedicated raster brand & model assets (PNG / JPG only — zero SVGs)
const PRIME_INTELLECT_LOGO_URL = '/assets/aistudio/inttelect_ca70c506.png';
const SUBQUADRATIC_LOGO_URL = '/assets/aistudio/Subquadratic_6618dc75.png';
const RECURSIVE_LOGO_URL = '/assets/aistudio/recursive_ed6631c6.jpeg';
const PARTICLE_LOGO_URL = '/assets/aistudio/particle_ec748970.jpeg';
const SCALEDOWN_LOGO_URL = '/assets/aistudio/scaledown_a6833d9b.png';

const AI21_LOGO_URL = '/assets/logos/ai21.png';
const ALIBABA_LOGO_URL = '/assets/logos/alibaba.png';
const ALLENAI_LOGO_URL = '/assets/logos/allenai.png';
const AMAZON_LOGO_URL = '/assets/logos/amazon.png';
const ANTHROPIC_LOGO_URL = '/assets/logos/anthropic.png';
const ARCEE_LOGO_URL = '/assets/logos/arcee.png';
const BAICHUAN_LOGO_URL = '/assets/logos/baichuan.png';
const BAIDU_LOGO_URL = '/assets/logos/baidu.png';
const BFL_LOGO_URL = '/assets/logos/bfl.png';
const BYTEDANCE_LOGO_URL = '/assets/logos/bytedance.png';
const CEREBRAS_LOGO_URL = '/assets/logos/cerebras.png';
const COHERE_LOGO_URL = '/assets/logos/cohere.png';
const DEEPINFRA_LOGO_URL = '/assets/logos/deepinfra.png';
const DEEPSEEK_LOGO_URL = '/assets/logos/deepseek.png';
const DOUBAO_LOGO_URL = '/assets/logos/doubao.png';
const ELEVENLABS_LOGO_URL = '/assets/logos/elevenlabs.png';
const FIREWORKS_LOGO_URL = '/assets/logos/fireworks.png';
const FISHAUDIO_LOGO_URL = '/assets/logos/fishaudio.png';
const FLUX_LOGO_URL = '/assets/logos/flux.png';
const GEMINI_LOGO_URL = '/assets/logos/gemini.png';
const GEMMA_LOGO_URL = '/assets/logos/gemma.png';
const GOOGLE_LOGO_URL = '/assets/logos/google.png';
const GROK_LOGO_URL = '/assets/logos/grok.png';
const GROQ_LOGO_URL = '/assets/logos/groq.png';
const HAILUO_LOGO_URL = '/assets/logos/hailuo.png';
const HUGGINGFACE_LOGO_URL = '/assets/logos/huggingface.png';
const HUNYUAN_LOGO_URL = '/assets/logos/hunyuan.png';
const IDEOGRAM_LOGO_URL = '/assets/logos/ideogram.png';
const INCEPTION_LOGO_URL = '/assets/logos/inception.png';
const KIMI_LOGO_URL = '/assets/logos/kimi.png';
const KIRO_LOGO_URL = '/assets/logos/kiro.png';
const KLING_LOGO_URL = '/assets/logos/kling.png';
const LIQUID_AI_LOGO_URL = '/assets/logos/liquid.png';
const LUMA_LOGO_URL = '/assets/logos/luma.png';
const LYRIA_LOGO_URL = '/assets/logos/lyria.png';
const META_LOGO_URL = '/assets/logos/meta.png';
const MICROSOFT_LOGO_URL = '/assets/logos/microsoft.png';
const MIDJOURNEY_LOGO_URL = '/assets/logos/midjourney.png';
const MINIMAX_LOGO_URL = '/assets/logos/minimax.png';
const MISTRAL_LOGO_URL = '/assets/logos/mistral.png';
const MOONSHOT_LOGO_URL = '/assets/logos/moonshot.png';
const NOUS_LOGO_URL = '/assets/logos/nous.png';
const NOVA_LOGO_URL = '/assets/logos/nova.png';
const NVIDIA_LOGO_URL = '/assets/logos/nvidia.png';
const OLLAMA_LOGO_URL = '/assets/logos/ollama.png';
const OPENAI_LOGO_URL = '/assets/logos/openai.png';
const OPENROUTER_LOGO_URL = '/assets/logos/openrouter.png';
const PERPLEXITY_LOGO_URL = '/assets/logos/perplexity.png';
const PIKA_LOGO_URL = '/assets/logos/pika.png';
const QWEN_LOGO_URL = '/assets/logos/qwen.png';
const RECRAFT_LOGO_URL = '/assets/logos/recraft.png';
const REFLECTION_LOGO_URL = '/assets/logos/reflection.png';
const REKA_LOGO_URL = '/assets/logos/reka.png';
const RUNWAY_LOGO_URL = '/assets/logos/runway.png';
const SAMBANOVA_LOGO_URL = '/assets/logos/sambanova.png';
const SARVAM_LOGO_URL = '/assets/logos/sarvam.png';
const SENSENOVA_LOGO_URL = '/assets/logos/sensenova.png';
const SORA_LOGO_URL = '/assets/logos/sora.png';
const STABILITY_LOGO_URL = '/assets/logos/stability.png';
const STEPFUN_LOGO_URL = '/assets/logos/stepfun.png';
const SUNO_LOGO_URL = '/assets/logos/suno.png';
const TOGETHER_LOGO_URL = '/assets/logos/together.png';
const UDIO_LOGO_URL = '/assets/logos/udio.png';
const UPSTAGE_LOGO_URL = '/assets/logos/upstage.png';
const VENICE_LOGO_URL = '/assets/logos/venice.png';
const VIDU_LOGO_URL = '/assets/logos/vidu.png';
const WAN_LOGO_URL = '/assets/logos/wan.png';
const XAI_LOGO_URL = '/assets/logos/xai.png';
const XIAOMI_LOGO_URL = '/assets/logos/xiaomi.png';
const XKIRO_LOGO_URL = '/assets/logos/xkiro.png';
const ZEROONE_LOGO_URL = '/assets/logos/zeroone.png';
const ZHIPU_LOGO_URL = '/assets/logos/zhipu.png';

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

  const renderLogo = (
    src: string,
    title: string,
    alt: string,
    bgClass = 'bg-white',
    imgClass = 'h-full w-full object-cover',
    useLightRing = true
  ) => {
    const keepLightTile = bgClass === 'bg-white' || bgClass === 'bg-[#F5F5F5]' || bgClass === 'bg-[#F5F4EE]' || bgClass === 'bg-[#FFFBEB]';
    return (
      <span
        className={`inline-flex ${boxCls} shrink-0 items-center justify-center overflow-hidden ${bgClass} ${
          keepLightTile ? 'cerra-logo-tile-light' : ''
        } shadow-sm ${useLightRing ? lightRing : ''}`}
        title={title}
      >
        <img src={src} alt={alt} draggable={false} className={imgClass} />
      </span>
    );
  };

  // Cerra AI platform / YuianAI special mark
  if (key === 'cerra' || key === 'cerra-ai' || key.includes('yuianai') || id.startsWith('yuianai/')) {
    return renderLogo(CERRA_LOGO_URL, 'Cerra API', 'Cerra API', 'bg-black', 'h-full w-full object-cover', false);
  }

  // Lyria / Lyra (Google DeepMind)
  if (id.includes('lyria') || id.includes('lyra') || key.includes('lyria') || key.includes('lyra')) {
    return renderLogo(LYRIA_LOGO_URL, 'Google DeepMind Lyria', 'Lyria', 'bg-white', 'h-full w-full object-contain p-[14%]');
  }

  // Gemma
  if (id.includes('gemma') || key.includes('gemma')) {
    return renderLogo(GEMMA_LOGO_URL, 'Gemma', 'Gemma', 'bg-white', 'h-full w-full object-contain p-[12%]');
  }

  // Gemini & Google (Imagen / Veo / LearnLM)
  if (
    id.includes('gemini') ||
    id.includes('imagen') ||
    id.includes('veo') ||
    id.includes('learnlm') ||
    key.includes('gemini') ||
    key === 'google' ||
    id.startsWith('google/') ||
    id.startsWith('gemini/')
  ) {
    const useGoogleG = key === 'google' && !id;
    return renderLogo(
      useGoogleG ? GOOGLE_LOGO_URL : GEMINI_LOGO_URL,
      useGoogleG ? 'Google' : 'Google Gemini',
      useGoogleG ? 'Google' : 'Gemini',
      'bg-white',
      useGoogleG ? 'h-full w-full object-contain p-[16%]' : 'h-full w-full object-contain p-[14%]'
    );
  }

  // Sora (OpenAI video model) before general OpenAI match
  if (id.includes('sora') || key.includes('sora')) {
    return renderLogo(SORA_LOGO_URL, 'OpenAI Sora', 'Sora', 'bg-[#09090B]', 'h-full w-full object-cover', false);
  }

  // Nova (Amazon Nova models) before general Amazon match
  if (id.includes('nova-') || id.includes('/nova') || key === 'nova') {
    return renderLogo(NOVA_LOGO_URL, 'Amazon Nova', 'Nova', 'bg-white', 'h-full w-full object-cover');
  }

  // Doubao before ByteDance general match
  if (id.includes('doubao') || key.includes('doubao')) {
    return renderLogo(DOUBAO_LOGO_URL, 'Doubao', 'Doubao', 'bg-white', 'h-full w-full object-cover');
  }

  // Grok model vs xAI provider
  if (id.includes('grok')) {
    return renderLogo(GROK_LOGO_URL, 'xAI Grok', 'Grok', 'bg-white', 'h-full w-full object-contain p-[14%]');
  }
  if (key === 'x-ai' || key === 'xai' || id.startsWith('x-ai/')) {
    return renderLogo(XAI_LOGO_URL, 'xAI', 'xAI', 'bg-white', 'h-full w-full object-contain p-[16%]');
  }

  // Kimi model vs Moonshot AI provider
  if (id.includes('kimi') || key === 'kimi') {
    return renderLogo(KIMI_LOGO_URL, 'Moonshot Kimi', 'Kimi', 'bg-white', 'h-full w-full object-contain p-[14%]');
  }
  if (key.includes('moonshot') || id.startsWith('moonshot')) {
    return renderLogo(MOONSHOT_LOGO_URL, 'Moonshot AI', 'Moonshot AI', 'bg-white', 'h-full w-full object-contain p-[14%]');
  }

  // NVIDIA & Nemotron
  if (
    key.includes('nvidia') ||
    key.includes('nemotron') ||
    id.startsWith('nvidia/') ||
    id.includes('nemotron')
  ) {
    return renderLogo(NVIDIA_LOGO_URL, 'NVIDIA Nemotron', 'NVIDIA', 'bg-white', 'h-full w-full object-contain p-[10%]');
  }

  // Prime Intellect
  if (key.includes('prime-intellect') || key.includes('prime') || id.includes('intellect')) {
    return renderLogo(PRIME_INTELLECT_LOGO_URL, 'Prime Intellect', 'Prime Intellect', 'bg-black', 'h-full w-full object-cover', false);
  }

  // Liquid AI
  if (key.includes('liquid') || id.includes('lfm')) {
    return renderLogo(LIQUID_AI_LOGO_URL, 'Liquid AI', 'Liquid AI', 'bg-[#F5F5F5]', 'h-full w-full object-cover');
  }

  // Z.ai (Zhipu GLM)
  if (key.includes('z-ai') || key === 'zai' || key.includes('zhipu') || id.includes('glm')) {
    return renderLogo(ZHIPU_LOGO_URL, 'Z.ai / Zhipu GLM', 'Zhipu GLM', 'bg-white', 'h-full w-full object-contain p-[12%]');
  }

  // Subquadratic
  if (key.includes('subquadratic') || id.includes('subq')) {
    return renderLogo(SUBQUADRATIC_LOGO_URL, 'Subquadratic', 'Subquadratic', 'bg-white', 'h-full w-full object-cover');
  }

  // Cohere / Command
  if (key.includes('cohere') || id.startsWith('cohere/') || id.includes('command')) {
    return renderLogo(COHERE_LOGO_URL, 'Cohere', 'Cohere', 'bg-white', 'h-full w-full object-contain p-[12%]');
  }

  // Qwen / Alibaba Cloud
  if (key.includes('qwen') || id.startsWith('qwen/') || id.includes('qwq')) {
    return renderLogo(QWEN_LOGO_URL, 'Qwen', 'Qwen', 'bg-white', 'h-full w-full object-contain p-[14%]');
  }
  if (key.includes('alibaba') || id.includes('alibaba') || key.includes('dashscope')) {
    return renderLogo(ALIBABA_LOGO_URL, 'Alibaba Cloud', 'Alibaba', 'bg-white', 'h-full w-full object-contain p-[12%]');
  }

  // DeepSeek
  if (key.includes('deepseek') || id.includes('deepseek')) {
    return renderLogo(DEEPSEEK_LOGO_URL, 'DeepSeek', 'DeepSeek', 'bg-white', 'h-full w-full object-contain p-[12%]');
  }

  // Meta / Llama
  if (key.includes('meta') || key.includes('llama') || id.includes('meta-llama/') || id.includes('llama')) {
    return renderLogo(META_LOGO_URL, 'Meta Llama', 'Meta', 'bg-white', 'h-full w-full object-contain p-[12%]');
  }

  // Mistral AI
  if (key.includes('mistral') || id.includes('mistral') || id.includes('mixtral') || id.includes('codestral') || id.includes('pixtral')) {
    return renderLogo(MISTRAL_LOGO_URL, 'Mistral AI', 'Mistral', 'bg-white', 'h-full w-full object-contain p-[14%]');
  }

  // OpenAI
  if (key.includes('openai') || id.startsWith('openai/') || /\b(gpt|chatgpt|whisper|tts-|dall-e|codex)\b/.test(id)) {
    return renderLogo(OPENAI_LOGO_URL, 'OpenAI', 'OpenAI', 'bg-white', 'h-full w-full object-contain p-[18%]');
  }

  // Anthropic / Claude
  if (key.includes('anthropic') || id.includes('claude') || id.includes('haiku') || id.includes('sonnet') || id.includes('opus')) {
    return renderLogo(ANTHROPIC_LOGO_URL, 'Anthropic Claude', 'Anthropic', 'bg-white', 'h-full w-full object-contain p-[14%]');
  }

  // Microsoft
  if (key.includes('microsoft') || id.startsWith('microsoft/') || id.includes('phi-')) {
    return renderLogo(MICROSOFT_LOGO_URL, 'Microsoft', 'Microsoft', 'bg-white', 'h-full w-full object-contain p-1');
  }

  // Amazon
  if (key.includes('amazon') || id.startsWith('amazon/') || key.includes('bedrock')) {
    return renderLogo(AMAZON_LOGO_URL, 'Amazon', 'Amazon', 'bg-white', 'h-full w-full object-contain p-0.5');
  }

  // MiniMax
  if (key.includes('minimax') || id.includes('minimax')) {
    return renderLogo(MINIMAX_LOGO_URL, 'MiniMax', 'MiniMax', 'bg-white', 'h-full w-full object-contain p-0.5');
  }

  // Tencent / Hunyuan
  if (key.includes('tencent') || id.startsWith('tencent/') || id.includes('hunyuan')) {
    return renderLogo(HUNYUAN_LOGO_URL, 'Tencent Hunyuan', 'Tencent', 'bg-white', 'h-full w-full object-contain p-0.5');
  }

  // Xiaomi / MiMo
  if (key.includes('xiaomi') || id.startsWith('xiaomi/') || id.includes('mimo')) {
    return renderLogo(XIAOMI_LOGO_URL, 'Xiaomi MiMo', 'Xiaomi', 'bg-white', 'h-full w-full object-contain p-0.5');
  }

  // Particle AI
  if (key.includes('particle') || id.includes('particle')) {
    return renderLogo(PARTICLE_LOGO_URL, 'Particle AI', 'Particle AI', 'bg-black', 'h-full w-full object-cover', false);
  }

  // Recursive
  if (key.includes('recursive') || id.includes('recursive') || id.includes('flint')) {
    return renderLogo(RECURSIVE_LOGO_URL, 'Recursive', 'Recursive', 'bg-black', 'h-full w-full object-cover', false);
  }

  // ScaleDown
  if (key.includes('scaledown') || id.includes('scaledown')) {
    return renderLogo(SCALEDOWN_LOGO_URL, 'ScaleDown', 'ScaleDown', 'bg-white', 'h-full w-full object-contain p-0.5');
  }

  // Auto Router / OpenRouter
  if (key.includes('openrouter') || key.includes('auto')) {
    return renderLogo(OPENROUTER_LOGO_URL, 'Auto Router', 'Auto Router', 'bg-white', 'h-full w-full object-contain p-0.5');
  }

  // Stealth
  if (key.includes('stealth')) {
    return renderLogo(OPENROUTER_LOGO_URL, 'Stealth', 'Stealth', 'bg-[#18181B]', 'h-full w-full object-contain p-1 invert brightness-200', false);
  }

  // Reflection
  if (key.includes('reflection') || id.includes('reflection') || id.includes('beam')) {
    return renderLogo(REFLECTION_LOGO_URL, 'Reflection', 'Reflection', 'bg-[#F5F4EE]', 'h-full w-full object-cover');
  }

  // SenseNova
  if (key.includes('sensenova') || key.includes('sense') || id.includes('sensenova')) {
    return renderLogo(SENSENOVA_LOGO_URL, 'SenseNova', 'SenseNova', 'bg-white', 'h-full w-full object-contain p-0.5');
  }

  // Fish Audio (raster PNG instead of inline SVG)
  if (key.includes('fish-audio') || key.includes('fishaudio') || id.includes('fish-audio') || id.includes('fishaudio')) {
    return renderLogo(FISHAUDIO_LOGO_URL, 'Fish Audio', 'Fish Audio', 'bg-[#0F172A]', 'h-full w-full object-cover', false);
  }

  // FLUX vs Black Forest Labs
  if (id.includes('flux') || key.includes('flux')) {
    return renderLogo(FLUX_LOGO_URL, 'FLUX', 'FLUX', 'bg-white', 'h-full w-full object-contain p-[14%]');
  }
  if (key.includes('black-forest') || key === 'bfl' || id.includes('black-forest')) {
    return renderLogo(BFL_LOGO_URL, 'Black Forest Labs', 'BFL', 'bg-white', 'h-full w-full object-contain p-[14%]');
  }

  // Midjourney
  if (key.includes('midjourney') || id.includes('midjourney')) {
    return renderLogo(MIDJOURNEY_LOGO_URL, 'Midjourney', 'Midjourney', 'bg-white', 'h-full w-full object-contain p-[12%]');
  }

  // Ideogram
  if (key.includes('ideogram') || id.includes('ideogram')) {
    return renderLogo(IDEOGRAM_LOGO_URL, 'Ideogram', 'Ideogram', 'bg-[#16161A]', 'h-full w-full object-cover', false);
  }

  // Stability AI / Stable Diffusion
  if (key.includes('stability') || id.includes('stability') || id.includes('stable-diffusion') || id.includes('sdxl') || id.includes('sd3')) {
    return renderLogo(STABILITY_LOGO_URL, 'Stability AI', 'Stability AI', 'bg-[#1E1B4B]', 'h-full w-full object-cover', false);
  }

  // Recraft
  if (key.includes('recraft') || id.includes('recraft')) {
    return renderLogo(RECRAFT_LOGO_URL, 'Recraft', 'Recraft', 'bg-[#111827]', 'h-full w-full object-cover', false);
  }

  // Runway
  if (key.includes('runway') || id.includes('runway')) {
    return renderLogo(RUNWAY_LOGO_URL, 'Runway', 'Runway', 'bg-[#09090B]', 'h-full w-full object-cover', false);
  }

  // Kling AI
  if (key.includes('kling') || key.includes('kwaivgi') || id.includes('kling') || id.includes('kwaivgi')) {
    return renderLogo(KLING_LOGO_URL, 'Kling AI', 'Kling AI', 'bg-[#071514]', 'h-full w-full object-cover', false);
  }

  // Luma AI
  if (key.includes('luma') || id.includes('luma')) {
    return renderLogo(LUMA_LOGO_URL, 'Luma AI', 'Luma AI', 'bg-[#0B1021]', 'h-full w-full object-cover', false);
  }

  // Pika / Vidu video models
  if (key.includes('pika') || id.includes('pika')) {
    return renderLogo(PIKA_LOGO_URL, 'Pika', 'Pika', 'bg-[#111113]', 'h-full w-full object-cover', false);
  }
  if (key.includes('vidu') || id.includes('vidu')) {
    return renderLogo(VIDU_LOGO_URL, 'Vidu AI', 'Vidu AI', 'bg-[#09090B]', 'h-full w-full object-cover', false);
  }

  // ByteDance / Seedream / Seedance
  if (key.includes('bytedance') || id.includes('bytedance') || id.includes('seedream') || id.includes('seedance')) {
    return renderLogo(BYTEDANCE_LOGO_URL, 'ByteDance Seed', 'ByteDance', 'bg-white', 'h-full w-full object-cover');
  }

  // Wan AI
  if (key === 'wan' || id.includes('wan-ai') || id.includes('wanx') || /wan[-_.]?\d/.test(id)) {
    return renderLogo(WAN_LOGO_URL, 'Wan AI', 'Wan AI', 'bg-[#0F172A]', 'h-full w-full object-cover', false);
  }

  // Hailuo AI
  if (key.includes('hailuo') || id.includes('hailuo')) {
    return renderLogo(HAILUO_LOGO_URL, 'Hailuo AI', 'Hailuo AI', 'bg-[#18121E]', 'h-full w-full object-cover', false);
  }

  // Udio vs Suno Music AI
  if (key.includes('udio') || id.includes('udio')) {
    return renderLogo(UDIO_LOGO_URL, 'Udio', 'Udio', 'bg-white', 'h-full w-full object-contain p-[14%]');
  }
  if (key.includes('suno') || id.includes('suno')) {
    return renderLogo(SUNO_LOGO_URL, 'Suno AI', 'Suno AI', 'bg-white', 'h-full w-full object-contain p-[14%]');
  }

  // ElevenLabs
  if (key.includes('elevenlabs') || id.includes('elevenlabs')) {
    return renderLogo(ELEVENLABS_LOGO_URL, 'ElevenLabs', 'ElevenLabs', 'bg-white', 'h-full w-full object-contain p-[18%]');
  }

  // Xkiro vs Kiro
  if (key.includes('xkiro') || id.includes('xkiro')) {
    return renderLogo(XKIRO_LOGO_URL, 'Xkiro', 'Xkiro', 'bg-[#041E17]', 'h-full w-full object-cover', false);
  }
  if (key === 'kiro' || id.includes('kiro')) {
    return renderLogo(KIRO_LOGO_URL, 'Kiro', 'Kiro', 'bg-[#111113]', 'h-full w-full object-cover', false);
  }

  // Inference infrastructure & cloud providers
  if (key === 'groq' || id.startsWith('groq/')) {
    return renderLogo(GROQ_LOGO_URL, 'Groq', 'Groq', 'bg-white', 'h-full w-full object-contain p-[14%]');
  }
  if (key.includes('cerebras') || id.startsWith('cerebras/')) {
    return renderLogo(CEREBRAS_LOGO_URL, 'Cerebras', 'Cerebras', 'bg-white', 'h-full w-full object-cover');
  }
  if (key.includes('fireworks') || id.includes('fireworks')) {
    return renderLogo(FIREWORKS_LOGO_URL, 'Fireworks AI', 'Fireworks AI', 'bg-[#0F172A]', 'h-full w-full object-cover', false);
  }
  if (key.includes('deepinfra') || id.includes('deepinfra')) {
    return renderLogo(DEEPINFRA_LOGO_URL, 'DeepInfra', 'DeepInfra', 'bg-[#0F172A]', 'h-full w-full object-cover', false);
  }
  if (key.includes('sambanova') || id.includes('sambanova')) {
    return renderLogo(SAMBANOVA_LOGO_URL, 'SambaNova', 'SambaNova', 'bg-white', 'h-full w-full object-cover');
  }
  if (key.includes('ollama') || id.includes('ollama')) {
    return renderLogo(OLLAMA_LOGO_URL, 'Ollama', 'Ollama', 'bg-white', 'h-full w-full object-contain p-[12%]');
  }
  if (key.includes('together') || id.includes('together')) {
    return renderLogo(TOGETHER_LOGO_URL, 'Together AI', 'Together AI', 'bg-[#0F172A]', 'h-full w-full object-cover', false);
  }

  // Perplexity / Sonar
  if (key.includes('perplexity') || id.includes('perplexity') || id.includes('sonar')) {
    return renderLogo(PERPLEXITY_LOGO_URL, 'Perplexity', 'Perplexity', 'bg-white', 'h-full w-full object-contain p-[12%]');
  }

  // Distinct Chinese / Asian AI Labs: StepFun, Baidu, 01.AI, Baichuan, Upstage, Reka
  if (key.includes('stepfun') || id.includes('step-') || id.includes('stepfun')) {
    return renderLogo(STEPFUN_LOGO_URL, 'StepFun', 'StepFun', 'bg-white', 'h-full w-full object-cover');
  }
  if (key.includes('baidu') || id.includes('ernie')) {
    return renderLogo(BAIDU_LOGO_URL, 'Baidu ERNIE', 'Baidu', 'bg-white', 'h-full w-full object-cover');
  }
  if (key.includes('01-ai') || id.includes('01-ai') || id.includes('yi-')) {
    return renderLogo(ZEROONE_LOGO_URL, '01.AI', '01.AI', 'bg-[#0F172A]', 'h-full w-full object-cover', false);
  }
  if (key.includes('baichuan') || id.includes('baichuan')) {
    return renderLogo(BAICHUAN_LOGO_URL, 'Baichuan', 'Baichuan', 'bg-[#1E293B]', 'h-full w-full object-cover', false);
  }
  if (key.includes('upstage') || id.includes('solar')) {
    return renderLogo(UPSTAGE_LOGO_URL, 'Upstage', 'Upstage', 'bg-white', 'h-full w-full object-cover');
  }
  if (key.includes('reka') || id.includes('reka')) {
    return renderLogo(REKA_LOGO_URL, 'Reka AI', 'Reka', 'bg-white', 'h-full w-full object-cover');
  }

  // AllenAI / Olmo
  if (key.includes('allenai') || id.includes('allenai') || id.includes('olmo') || id.includes('molmo')) {
    return renderLogo(ALLENAI_LOGO_URL, 'AllenAI', 'AllenAI', 'bg-white', 'h-full w-full object-contain p-[12%]');
  }

  // Nous Research / Hermes
  if (key.includes('nous') || id.includes('nous') || id.includes('hermes')) {
    return renderLogo(NOUS_LOGO_URL, 'Nous Research', 'Nous Research', 'bg-white', 'h-full w-full object-contain p-[10%]');
  }

  // Arcee AI
  if (key.includes('arcee') || id.includes('arcee') || id.includes('trinity')) {
    return renderLogo(ARCEE_LOGO_URL, 'Arcee AI', 'Arcee AI', 'bg-[#0B132B]', 'h-full w-full object-cover', false);
  }

  // AI21 Labs / Jamba
  if (key.includes('ai21') || id.includes('ai21') || id.includes('jamba')) {
    return renderLogo(AI21_LOGO_URL, 'AI21 Labs', 'AI21', 'bg-[#311042]', 'h-full w-full object-cover', false);
  }

  // HuggingFace
  if (key.includes('huggingface') || id.startsWith('hf/')) {
    return renderLogo(HUGGINGFACE_LOGO_URL, 'HuggingFace', 'HuggingFace', 'bg-[#FFFBEB]', 'h-full w-full object-cover');
  }

  // Venice / Dolphin
  if (key.includes('venice') || id.includes('venice') || id.includes('dolphin')) {
    return renderLogo(VENICE_LOGO_URL, 'Venice AI', 'Venice AI', 'bg-[#111827]', 'h-full w-full object-cover', false);
  }

  // Inception / Mercury separated from Sarvam
  if (key.includes('sarvam') || id.includes('sarvam')) {
    return renderLogo(SARVAM_LOGO_URL, 'Sarvam AI', 'Sarvam', 'bg-[#0C1427]', 'h-full w-full object-cover', false);
  }
  if (key.includes('inception') || id.includes('inception') || id.includes('mercury')) {
    return renderLogo(INCEPTION_LOGO_URL, 'Inception Labs', 'Inception', 'bg-[#0C1427]', 'h-full w-full object-cover', false);
  }

  // Fallback monogram for completely unknown future providers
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
