import { useState } from 'react';
import {
  ArrowLeft,
  Copy,
  Check,
  ShieldCheck,
  Coins,
  Terminal,
  Server,
  Layers,
  AlertTriangle,
  Braces,
  KeyRound,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import type { Language } from '../lib/types';
import { CodeBlock } from './CodeBlock';
import { CERRA_API_BASE_URL as BASE_URL } from '../lib/constants';

interface DocsViewProps {
  language: Language;
  onBack: () => void;
}

type CodeLang = 'curl' | 'node' | 'python' | 'openai' | 'php';

const SAMPLE_MODEL = 'qwen/qwen3.8-max';

export function DocsView({ language, onBack }: DocsViewProps) {
  const isEn = language === 'en';
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [codeLang, setCodeLang] = useState<CodeLang>('curl');

  function copyText(key: string, text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(''), 1800);
  }

  const codeSnippets: Record<CodeLang, { lang: string; code: string; note: string }> = {
    curl: {
      lang: 'bash',
      note: isEn
        ? 'Direct HTTP request using cURL. Set "stream": true for SSE streaming.'
        : 'Request HTTP langsung memakai cURL. Ubah "stream": true untuk streaming SSE.',
      code: `curl -X POST "${BASE_URL}/chat/completions" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer sk-crra-your_api_key" \\
  -d '{
    "model": "${SAMPLE_MODEL}",
    "stream": false,
    "temperature": 0.7,
    "messages": [
      { "role": "system", "content": "Kamu adalah asisten yang ringkas dan membantu." },
      { "role": "user", "content": "Halo, jelaskan REST API dalam 2 kalimat." }
    ]
  }'`,
    },
    node: {
      lang: 'javascript',
      note: isEn
        ? 'Native fetch in Node.js 18+ (never expose your API key on the client).'
        : 'Memakai fetch bawaan Node.js 18+ (jangan taruh API key di kode frontend publik).',
      code: `const res = await fetch('${BASE_URL}/chat/completions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: 'Bearer sk-crra-your_api_key',
  },
  body: JSON.stringify({
    model: '${SAMPLE_MODEL}',
    stream: false,
    temperature: 0.7,
    messages: [
      { role: 'system', content: 'Kamu adalah asisten yang ringkas dan membantu.' },
      { role: 'user', content: 'Halo, jelaskan REST API dalam 2 kalimat.' },
    ],
  }),
});

if (!res.ok) {
  const err = await res.json();
  throw new Error(err?.error?.message || 'Request gagal');
}

const data = await res.json();
console.log(data.choices[0].message.content);`,
    },
    python: {
      lang: 'python',
      note: isEn
        ? 'Standard requests library example with timeout and error handling.'
        : 'Contoh menggunakan library requests lengkap dengan timeout dan pengecekan error.',
      code: `import requests

res = requests.post(
    "${BASE_URL}/chat/completions",
    headers={
        "Content-Type": "application/json",
        "Authorization": "Bearer sk-crra-your_api_key",
    },
    json={
        "model": "${SAMPLE_MODEL}",
        "stream": False,
        "temperature": 0.7,
        "messages": [
            {"role": "system", "content": "Kamu adalah asisten yang ringkas dan membantu."},
            {"role": "user", "content": "Halo, jelaskan REST API dalam 2 kalimat."},
        ],
    },
    timeout=60,
)
res.raise_for_status()
data = res.json()
print(data["choices"][0]["message"]["content"])`,
    },
    openai: {
      lang: 'javascript',
      note: isEn
        ? 'Compatible with the official OpenAI SDK by setting baseURL.'
        : 'Kompatibel langsung dengan OpenAI SDK resmi cukup dengan mengganti baseURL.',
      code: `import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.CERRA_API_KEY, // sk-crra-...
  baseURL: '${BASE_URL}',
});

const completion = await client.chat.completions.create({
  model: '${SAMPLE_MODEL}',
  messages: [
    { role: 'user', content: 'Halo, bantu buatkan ringkasan singkat.' },
  ],
});

console.log(completion.choices[0].message.content);`,
    },
    php: {
      lang: 'php',
      note: isEn
        ? 'Simple PHP cURL integration with JSON payload.'
        : 'Integrasi PHP cURL sederhana dengan payload JSON.',
      code: `<?php
$payload = json_encode([
    'model' => '${SAMPLE_MODEL}',
    'stream' => false,
    'temperature' => 0.7,
    'messages' => [
        ['role' => 'user', 'content' => 'Halo, jelaskan REST API dalam 2 kalimat.'],
    ],
]);

$ch = curl_init('${BASE_URL}/chat/completions');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 60,
    CURLOPT_POSTFIELDS => $payload,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'Authorization: Bearer sk-crra-your_api_key',
    ],
]);

$raw = curl_exec($ch);
curl_close($ch);

$data = json_decode($raw, true);
echo $data['choices'][0]['message']['content'] ?? '';`,
    },
  };

  const hmacSnippet = `import crypto from 'node:crypto';

const timestamp = Math.floor(Date.now() / 1000).toString();
const rawBody = JSON.stringify({
  model: '${SAMPLE_MODEL}',
  messages: [{ role: 'user', content: 'Halo' }],
});

const signature = crypto
  .createHmac('sha256', process.env.CERRA_API_SECRET)
  .update(\`\${timestamp}.\${rawBody}\`)
  .digest('hex');

// Kirim bersama header:
// X-Cerra-Timestamp: <timestamp>
// X-Cerra-Signature: sha256=<signature>`;

  const sampleModelsResponse = `{
  "object": "list",
  "data": [
    {
      "id": "${SAMPLE_MODEL}",
      "object": "model",
      "owned_by": "qwen",
      "name": "Qwen 3.8 Max",
      "status": "active",
      "context_length": 131072,
      "billing_mode": "pay-as-you-go"
    }
  ]
}`;

  const sampleResponse = `{
  "id": "chatcmpl-cerra-01",
  "object": "chat.completion",
  "model": "${SAMPLE_MODEL}",
  "billing_mode": "pay-as-you-go",
  "cost_idr": 12,
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "REST API adalah antarmuka komunikasi antar aplikasi melalui protokol HTTP."
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 22,
    "completion_tokens": 14,
    "total_tokens": 36
  }
}`;

  const sampleSse = `data: {"id":"chatcmpl-cerra-01","object":"chat.completion.chunk","model":"${SAMPLE_MODEL}","choices":[{"index":0,"delta":{"content":"REST API "}}]}

data: {"id":"chatcmpl-cerra-01","object":"chat.completion.chunk","model":"${SAMPLE_MODEL}","choices":[{"index":0,"delta":{"content":"adalah antarmuka komunikasi."}}]}

data: [DONE]`;

  const requestParams = [
    {
      name: 'model',
      type: 'string',
      req: isEn ? 'Required' : 'Wajib',
      desc: isEn
        ? 'Active model ID from GET /models.'
        : 'ID model aktif dari endpoint GET /models.',
    },
    {
      name: 'messages',
      type: 'array',
      req: isEn ? 'Required' : 'Wajib',
      desc: isEn
        ? 'Non-empty array of { role: "system" | "user" | "assistant", content }.'
        : 'Array tidak kosong berisi { role: "system" | "user" | "assistant", content }.',
    },
    {
      name: 'stream',
      type: 'boolean',
      req: isEn ? 'Optional' : 'Opsional',
      desc: isEn
        ? 'Enable Server-Sent Events (SSE) token streaming. Default: false.'
        : 'Aktifkan streaming token berbasis SSE. Default: false.',
    },
    {
      name: 'temperature',
      type: 'number',
      req: isEn ? 'Optional' : 'Opsional',
      desc: isEn
        ? 'Controls creativity between 0.0 (focused) and 2.0 (creative).'
        : 'Mengatur variasi jawaban dari 0.0 (fokus) hingga 2.0 (kreatif).',
    },
    {
      name: 'top_p',
      type: 'number',
      req: isEn ? 'Optional' : 'Opsional',
      desc: isEn
        ? 'Nucleus sampling probability between 0.0 and 1.0.'
        : 'Batas sampling probabilitas antara 0.0 dan 1.0.',
    },
    {
      name: 'max_tokens',
      type: 'integer',
      req: isEn ? 'Optional' : 'Opsional',
      desc: isEn
        ? 'Maximum generated tokens (up to 65,536 depending on model).'
        : 'Jumlah maksimum token keluaran (hingga 65.536 sesuai model).',
    },
    {
      name: 'stop',
      type: 'string | string[]',
      req: isEn ? 'Optional' : 'Opsional',
      desc: isEn
        ? 'Custom sequence(s) where generation stops immediately.'
        : 'Kata atau karakter penghenti generasi jawaban.',
    },
  ];

  const errorRows = [
    {
      code: '200',
      label: 'OK',
      desc: isEn ? 'Request succeeded (JSON or SSE stream).' : 'Permintaan berhasil (JSON atau stream SSE).',
      fix: isEn ? 'Process choices[0].message.content.' : 'Baca hasil pada choices[0].message.content.',
    },
    {
      code: '400',
      label: 'Bad Request',
      desc: isEn ? 'Malformed JSON or empty messages array.' : 'Format JSON salah atau array messages kosong.',
      fix: isEn ? 'Validate JSON and include at least 1 message.' : 'Pastikan JSON valid dan minimal ada 1 pesan.',
    },
    {
      code: '401',
      label: 'Unauthorized',
      desc: isEn
        ? 'Missing, revoked, expired, or invalid API key / HMAC signature.'
        : 'API key tidak ada, nonaktif, kedaluwarsa, atau signature salah.',
      fix: isEn ? 'Check Authorization header and key status.' : 'Periksa header Authorization dan status key.',
    },
    {
      code: '402',
      label: 'Payment Required',
      desc: isEn ? 'Wallet balance is too low for the request.' : 'Saldo wallet tidak mencukupi.',
      fix: isEn ? 'Top up your balance in the Top Up menu.' : 'Lakukan pengisian saldo di menu Isi Saldo.',
    },
    {
      code: '404',
      label: 'Not Found',
      desc: isEn ? 'Model ID is not available in the active catalog.' : 'ID model tidak ada di katalog aktif.',
      fix: isEn ? 'Fetch valid IDs via GET /models.' : 'Ambil ID model aktif melalui GET /models.',
    },
    {
      code: '429',
      label: 'Rate Limited',
      desc: isEn ? 'Per-key request rate limit reached.' : 'Batas kecepatan permintaan per kunci API tercapai.',
      fix: isEn ? 'Wait according to Retry-After header.' : 'Tunggu sesuai nilai header Retry-After.',
    },
    {
      code: '502',
      label: 'Bad Gateway',
      desc: isEn ? 'Upstream model provider returned an error.' : 'Penyedia model tujuan gagal merespons.',
      fix: isEn ? 'Retry with exponential backoff.' : 'Coba ulang setelah beberapa detik.',
    },
    {
      code: '503',
      label: 'Maintenance',
      desc: isEn ? 'Selected model is temporarily unavailable.' : 'Model sedang dalam pemeliharaan sementara.',
      fix: isEn ? 'Switch to another active model.' : 'Gunakan model aktif lain sementara waktu.',
    },
  ];

  const steps = [
    {
      num: '01',
      title: isEn ? 'Create an API Key' : 'Buat Kunci API',
      desc: isEn
        ? 'Open the API Keys menu and generate a secret key starting with sk-crra-.'
        : 'Buka menu Kunci API lalu buat kunci baru berawalan sk-crra-.',
    },
    {
      num: '02',
      title: isEn ? 'Set Base URL' : 'Pasang Base URL',
      desc: isEn
        ? 'Point your HTTP client or OpenAI SDK to https://api.cerrapi.web.id/v1.'
        : 'Arahkan HTTP client atau OpenAI SDK ke https://api.cerrapi.web.id/v1.',
    },
    {
      num: '03',
      title: isEn ? 'Select an Active Model' : 'Pilih Model Aktif',
      desc: isEn
        ? 'Pick any available model ID from GET /models such as qwen/qwen3.8-max.'
        : 'Pilih ID model yang tersedia di GET /models, misalnya qwen/qwen3.8-max.',
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Compact Header */}
      <div className="cerra-docs-section-in flex items-center gap-3.5 border-b border-[#E2E4EC] pb-5">
        <button
          type="button"
          onClick={onBack}
          aria-label={isEn ? 'Back' : 'Kembali'}
          className="cerra-back-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E2E4EC] bg-white text-[#0D1F18] hover:border-[#064734]/40 hover:text-[#064734]"
        >
          <ArrowLeft className="cerra-back-icon h-4 w-4" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#064734]">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Cerra API v1</span>
          </div>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-[#0D1F18] sm:text-3xl">
            {isEn ? 'API Documentation' : 'Dokumentasi API'}
          </h1>
        </div>
      </div>

      {/* Base URL Hero */}
      <section className="cerra-docs-section-in rounded-2xl bg-[#064734] p-5 text-[#F7F7FF] shadow-[0_12px_32px_-16px_rgba(6,71,52,0.55)] sm:p-6">
        <div className="flex items-center gap-2 text-xs font-medium text-[#F7F7FF]/75">
          <Server className="h-4 w-4" />
          <span>Base URL</span>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-white/12 px-4 py-3">
          <code className="truncate font-mono text-sm font-medium">{BASE_URL}</code>
          <button
            type="button"
            onClick={() => copyText('base', BASE_URL)}
            aria-label="Copy Base URL"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/14 text-[#F7F7FF] transition-colors hover:bg-white/24"
          >
            {copiedKey === 'base' ? (
              <Check className="h-4 w-4 text-emerald-300" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </button>
        </div>
      </section>

      {/* Quick Start 3-Step Strip */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {steps.map((s) => (
          <div
            key={s.num}
            className="flex flex-col gap-2 rounded-2xl border border-[#E2E4EC] bg-white p-5 transition-colors hover:border-[#064734]/30"
          >
            <span className="font-mono text-xs font-semibold text-[#064734]">{s.num}</span>
            <h2 className="text-sm font-semibold text-[#0D1F18]">{s.title}</h2>
            <p className="text-xs leading-relaxed text-[#52605A]">{s.desc}</p>
          </div>
        ))}
      </section>

      {/* Endpoints & Pay-As-You-Go */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6 lg:col-span-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0D1F18]">
            <Layers className="h-4 w-4 text-[#064734]" />
            <span>{isEn ? 'Available Endpoints' : 'Daftar Endpoint'}</span>
          </div>

          <div className="mt-4 space-y-3">
            <div className="rounded-xl border border-[#E2E4EC]/70 bg-[#F7F7FF] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="rounded-md bg-[#E6F0EC] px-2 py-0.5 font-semibold text-[#064734]">
                    GET
                  </span>
                  <span className="font-semibold text-[#0D1F18]">/models</span>
                </div>
                <span className="text-[11px] text-[#52605A]">
                  {isEn ? 'Auth Required' : 'Perlu Autentikasi'}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#52605A]">
                {isEn
                  ? 'Returns all active models along with context limits and capabilities.'
                  : 'Menampilkan seluruh model aktif beserta batas konteks dan kapabilitasnya.'}
              </p>
            </div>

            <div className="rounded-xl border border-[#E2E4EC]/70 bg-[#F7F7FF] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="rounded-md bg-[#E6F0EC] px-2 py-0.5 font-semibold text-[#064734]">
                    GET
                  </span>
                  <span className="font-semibold text-[#0D1F18]">/models/:id</span>
                </div>
                <span className="text-[11px] text-[#52605A]">
                  {isEn ? 'Auth Required' : 'Perlu Autentikasi'}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#52605A]">
                {isEn
                  ? `Retrieves detail for one model, e.g. /models/${SAMPLE_MODEL}.`
                  : `Mengambil detail satu model, misalnya /models/${SAMPLE_MODEL}.`}
              </p>
            </div>

            <div className="rounded-xl border border-[#E2E4EC]/70 bg-[#F7F7FF] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="rounded-md bg-[#064734] px-2 py-0.5 font-semibold text-[#F7F7FF]">
                    POST
                  </span>
                  <span className="font-semibold text-[#0D1F18]">/chat/completions</span>
                </div>
                <span className="text-[11px] text-[#52605A]">JSON / SSE</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#52605A]">
                {isEn
                  ? 'Generates assistant responses. Compatible with OpenAI SDK and supports real-time streaming.'
                  : 'Menghasilkan balasan chat AI. Kompatibel dengan OpenAI SDK dan mendukung streaming SSE.'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0D1F18]">
            <Coins className="h-4 w-4 text-[#064734]" />
            <span>Pay-As-You-Go</span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-xl bg-[#F7F7FF] p-3.5">
              <p className="text-[11px] text-[#52605A]">Token Input</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#0D1F18] tabular-nums">
                Rp.45 <span className="text-xs font-normal text-[#52605A]">/ 1K</span>
              </p>
            </div>
            <div className="rounded-xl bg-[#F7F7FF] p-3.5">
              <p className="text-[11px] text-[#52605A]">Token Output</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#064734] tabular-nums">
                Rp.90 <span className="text-xs font-normal text-[#52605A]">/ 1K</span>
              </p>
            </div>
          </div>

          <div className="mt-3.5 flex-1 rounded-xl border border-[#E2E4EC] p-3.5 font-mono text-[11px] leading-relaxed text-[#0D1F18]">
            <p className="mb-1.5 font-sans text-[11px] font-medium text-[#52605A]">
              {isEn ? 'Response Headers' : 'Header Respons'}
            </p>
            <p className="truncate">X-Cerra-Billing: pay-as-you-go</p>
            <p className="truncate">X-Cerra-Cost-IDR: 12</p>
            <p className="truncate">X-Cerra-RateLimit-Remaining: 59</p>
          </div>
        </div>
      </section>

      {/* Authentication & Optional HMAC */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0D1F18]">
              <KeyRound className="h-4 w-4 text-[#064734]" />
              <span>{isEn ? 'API Key Authentication' : 'Autentikasi API Key'}</span>
            </div>
            <span className="font-mono text-[11px] text-[#064734]">sk-crra-...</span>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-[#52605A]">
            {isEn
              ? 'Send your API key using either header below on every /v1 request.'
              : 'Kirim API key melalui salah satu header berikut pada setiap permintaan ke /v1.'}
          </p>

          <div className="mt-4 space-y-2.5">
            {[
              { id: 'auth-bearer', value: 'Authorization: Bearer sk-crra-your_api_key' },
              { id: 'auth-xkey', value: 'X-API-Key: sk-crra-your_api_key' },
            ].map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#F7F7FF] px-3.5 py-3"
              >
                <code className="truncate font-mono text-xs font-semibold text-[#064734]">
                  {h.value}
                </code>
                <button
                  type="button"
                  onClick={() => copyText(h.id, h.value)}
                  aria-label="Copy header"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#52605A] transition-colors hover:bg-[#E6F0EC] hover:text-[#064734]"
                >
                  {copiedKey === h.id ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 rounded-xl bg-[#E6F0EC]/55 p-3.5 text-xs text-[#0D1F18]">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#064734]" />
              <span>
                {isEn
                  ? 'Store keys in environment variables (.env), never commit them to Git.'
                  : 'Simpan API key di file .env server, jangan pernah di-commit ke Git.'}
              </span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#064734]" />
              <span>
                {isEn
                  ? 'Always call the API from your backend server, not directly from client browsers.'
                  : 'Panggil API dari server backend agar API key tidak terlihat pengguna publik.'}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0D1F18]">
              <ShieldCheck className="h-4 w-4 text-[#064734]" />
              <span>
                {isEn ? 'Optional HMAC-SHA256 Signing' : 'Penandatanganan HMAC-SHA256 Opsional'}
              </span>
            </div>
            <span className="font-mono text-[11px] text-[#064734]">
              {isEn ? '300s window' : 'Jendela 300 dtk'}
            </span>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-[#52605A]">
            {isEn
              ? 'If CERRA_API_SECRET is enabled on the gateway, sign "<timestamp>.<raw_json_body>" and include X-Cerra-Timestamp plus X-Cerra-Signature.'
              : 'Jika CERRA_API_SECRET aktif di server gateway, tanda tangani "<timestamp>.<raw_json_body>" dan sertakan header X-Cerra-Timestamp serta X-Cerra-Signature.'}
          </p>

          <div className="mt-3">
            <CodeBlock language="javascript" code={hmacSnippet} uiLanguage={language} />
          </div>
        </div>
      </section>

      {/* Request Parameters Table */}
      <section className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0D1F18]">
          <Braces className="h-4 w-4 text-[#064734]" />
          <span>
            {isEn
              ? 'Request Parameters (POST /chat/completions)'
              : 'Parameter Permintaan (POST /chat/completions)'}
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="border-b border-[#E2E4EC] text-xs font-medium text-[#52605A]">
                <th className="pr-4 pb-3">Field</th>
                <th className="px-4 pb-3">{isEn ? 'Type' : 'Tipe'}</th>
                <th className="px-4 pb-3">Status</th>
                <th className="pl-4 pb-3">{isEn ? 'Description' : 'Keterangan'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEF3] text-xs">
              {requestParams.map((p) => (
                <tr key={p.name} className="align-top">
                  <td className="py-3 pr-4 font-mono font-semibold text-[#064734]">{p.name}</td>
                  <td className="py-3 px-4 font-mono text-[#52605A] whitespace-nowrap">{p.type}</td>
                  <td className="py-3 px-4 font-medium text-[#0D1F18] whitespace-nowrap">{p.req}</td>
                  <td className="py-3 pl-4 leading-relaxed text-[#52605A]">{p.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Code Examples */}
      <section className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0D1F18]">
              <Terminal className="h-4 w-4 text-[#064734]" />
              <span>{isEn ? 'Code Examples' : 'Contoh Kode Integrasi'}</span>
            </div>
            <p className="mt-1 text-xs text-[#52605A]">{codeSnippets[codeLang].note}</p>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#F7F7FF] p-1">
            {(
              [
                { id: 'curl', label: 'cURL' },
                { id: 'node', label: 'Node.js' },
                { id: 'python', label: 'Python' },
                { id: 'openai', label: 'OpenAI SDK' },
                { id: 'php', label: 'PHP' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCodeLang(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                  codeLang === tab.id
                    ? 'bg-[#064734] text-[#F7F7FF] shadow-sm'
                    : 'text-[#52605A] hover:text-[#064734]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3">
          <CodeBlock
            language={codeSnippets[codeLang].lang}
            code={codeSnippets[codeLang].code}
            uiLanguage={language}
          />
        </div>
      </section>

      {/* Response Formats */}
      <section className="space-y-4">
        <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
          <p className="text-sm font-semibold text-[#0D1F18]">
            {isEn ? 'Sample Response — GET /models' : 'Contoh Respons — GET /models'}
          </p>
          <p className="mt-1 text-xs text-[#52605A]">
            {isEn
              ? 'Active models returned by the gateway.'
              : 'Daftar model aktif yang dikembalikan oleh gateway.'}
          </p>
          <CodeBlock language="json" code={sampleModelsResponse} uiLanguage={language} />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
            <p className="text-sm font-semibold text-[#0D1F18]">
              {isEn ? 'JSON Response' : 'Respons JSON'}
            </p>
            <p className="mt-1 text-xs text-[#52605A]">
              {isEn ? 'When stream is false (default).' : 'Saat parameter stream bernilai false.'}
            </p>
            <CodeBlock language="json" code={sampleResponse} uiLanguage={language} />
          </div>
          <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
            <p className="text-sm font-semibold text-[#0D1F18]">Streaming SSE</p>
            <p className="mt-1 text-xs text-[#52605A]">
              {isEn
                ? 'When stream is true, ended with data: [DONE].'
                : 'Saat stream bernilai true, ditutup dengan data: [DONE].'}
            </p>
            <CodeBlock language="text" code={sampleSse} uiLanguage={language} />
          </div>
        </div>
      </section>

      {/* HTTP Status Codes & Troubleshooting */}
      <section className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0D1F18]">
          <AlertTriangle className="h-4 w-4 text-[#064734]" />
          <span>{isEn ? 'HTTP Status Codes & Troubleshooting' : 'Kode Status HTTP & Solusi'}</span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="border-b border-[#E2E4EC] text-xs font-medium text-[#52605A]">
                <th className="pr-4 pb-3">{isEn ? 'Code' : 'Kode'}</th>
                <th className="px-4 pb-3">Status</th>
                <th className="px-4 pb-3">{isEn ? 'Meaning' : 'Keterangan'}</th>
                <th className="pl-4 pb-3">{isEn ? 'Suggested Action' : 'Tindakan'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEF3] text-xs">
              {errorRows.map((row) => (
                <tr key={row.code} className="align-top">
                  <td className="py-3 pr-4 font-mono font-semibold text-[#064734]">{row.code}</td>
                  <td className="py-3 px-4 font-medium text-[#0D1F18] whitespace-nowrap">
                    {row.label}
                  </td>
                  <td className="py-3 px-4 text-[#52605A]">{row.desc}</td>
                  <td className="py-3 pl-4 text-[#52605A]">{row.fix}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
