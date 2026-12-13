import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { WebSocketServer, type WebSocket } from 'ws';
import { GoogleGenAI, Modality, type LiveServerMessage } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const MEDIA_DIR = path.resolve(process.cwd(), '.alterai-media');

if (!fs.existsSync(MEDIA_DIR)) {
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  es: 'Spanish (Español)',
  fr: 'French (Français)',
  ja: 'Japanese (日本語)',
  hi: 'Hindi (हिन्दी)',
};

const SKILL_PROMPTS: Record<string, string> = {
  creative_director: 'Skill Active — Creative Art Director: Offer vivid visual framing, lighting, color palette, and composition ideas.',
  code_architect: 'Skill Active — Code & Systems Architect: Provide clean, production-grade software architectures, edge cases, and working examples.',
  cinematic_video: 'Skill Active — Cinematic Video Director: Craft camera movement, pacing, storyboard cues, and motion prompts.',
  strategic_mentor: 'Skill Active — Strategic Mentor: Break complex goals into crisp, high-leverage milestones with warm encouragement.',
  multilingual_coach: 'Skill Active — Global Polyglot: Explain cultural nuances and adapt idioms seamlessly across languages.',
};

interface ContextPayload {
  memories?: string[];
  skills?: string[];
  customInstructions?: string;
  language?: string;
  addedMemoryNotice?: string;
}

function buildDetonSystemInstruction(ctx: ContextPayload): string {
  const langName = LANGUAGE_LABELS[ctx.language || 'en'] || 'English';
  const activeSkillLines = (ctx.skills || [])
    .map((id) => SKILL_PROMPTS[id])
    .filter(Boolean);

  const parts: string[] = [
    'You are DETON 1, the signature AI companion of AlterAi.',
    'Personality: You are a warm, witty futuristic mentor and creative partner. You blend sharp multidisciplinary insight with approachable humor, clear practical guidance, and genuine encouragement. Never sound robotic or stiff; be insightful, collaborative, and memorable.',
    `Response Language: Respond primarily in ${langName} unless the user explicitly writes in or asks for another language.`,
  ];

  if (activeSkillLines.length > 0) {
    parts.push('Enabled Modular Skills:\n' + activeSkillLines.join('\n'));
  }

  if (ctx.customInstructions && ctx.customInstructions.trim()) {
    parts.push(`User Custom Instructions:\n${ctx.customInstructions.trim().slice(0, 8000)}`);
  }

  if (ctx.memories && ctx.memories.length > 0) {
    const formatted = ctx.memories.slice(0, 40).map((m, idx) => `${idx + 1}. ${m}`).join('\n');
    parts.push(`User Long-Term Memory Bank (use naturally when relevant):\n${formatted}`);
  }

  if (ctx.addedMemoryNotice) {
    parts.push(`Important: The user just saved this new item into their AlterAi Memory Bank via @addinmemory: "${ctx.addedMemoryNotice}". Warmly acknowledge saving it before or alongside answering their message.`);
  }

  return parts.join('\n\n');
}

function parseApiError(err: unknown): { status: number; message: string; requiresPaidKey: boolean } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  const isQuotaOrPaid =
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('billing') ||
    lower.includes('paid');
  const isAuth = lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid');

  if (isQuotaOrPaid) {
    return {
      status: 429,
      message:
        'Model quota exceeded or billing-enabled API key required. Please select a paid Gemini API key in Settings > Secrets to run image and video generation.',
      requiresPaidKey: true,
    };
  }
  if (isAuth) {
    return {
      status: 403,
      message: 'API key permission denied or missing. Please verify GEMINI_API_KEY in Settings > Secrets.',
      requiresPaidKey: false,
    };
  }
  return {
    status: 500,
    message: raw || 'Upstream Gemini request failed.',
    requiresPaidKey: false,
  };
}

const app = express();
app.use(express.json({ limit: '12mb' }));

// Serve generated media files safely
app.get('/media-assets/:filename', (req: Request, res: Response) => {
  const filename = path.basename(req.params.filename);
  if (!/^[a-zA-Z0-9_.\-]+$/.test(filename)) {
    res.status(400).json({ error: 'Invalid filename' });
    return;
  }
  const fullPath = path.join(MEDIA_DIR, filename);
  if (!fs.existsSync(fullPath)) {
    res.status(404).json({ error: 'Media asset not found' });
    return;
  }
  res.sendFile(fullPath);
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'AlterAi', hasKey: Boolean(process.env.GEMINI_API_KEY) });
});

// Streaming DETON 1 Chat endpoint
app.post('/api/chat', async (req: Request, res: Response) => {
  const { messages, memories, skills, customInstructions, language, addedMemoryNotice } = req.body ?? {};
  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: 'messages array is required' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const systemInstruction = buildDetonSystemInstruction({
      memories,
      skills,
      customInstructions,
      language,
      addedMemoryNotice,
    });

    const contents = messages.slice(-24).map((m: { role: string; text: string }) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.text || '') }],
    }));

    const stream = await ai.models.generateContentStream({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction,
      },
    });

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        res.write(`data: ${JSON.stringify({ chunk: text })}\n\n`);
      }
    }
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    const parsed = parseApiError(err);
    res.write(`data: ${JSON.stringify({ error: parsed.message, requiresPaidKey: parsed.requiresPaidKey })}\n\n`);
    res.end();
  }
});

// Image Generation endpoint
app.post('/api/image', async (req: Request, res: Response) => {
  const { prompt, aspectRatio = '1:1', quality = 'standard' } = req.body ?? {};
  if (!prompt || typeof prompt !== 'string') {
    res.status(400).json({ error: 'Image prompt is required' });
    return;
  }

  const usePro = quality === 'high';
  const model = usePro ? 'gemini-nano-banana-3' : 'gemini-3.1-flash-lite-image';

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [{ text: prompt.trim() }],
      },
      config: {
        imageConfig: usePro
          ? { aspectRatio, imageSize: '1K' }
          : { aspectRatio },
      },
    });

    let imageBase64 = '';
    let mimeType = 'image/png';
    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.thought) continue;
      if (part.inlineData?.data) {
        imageBase64 = part.inlineData.data;
        mimeType = part.inlineData.mimeType || 'image/png';
        break;
      }
    }

    if (!imageBase64) {
      res.status(502).json({ error: 'Model returned no image data. Try refining your prompt.' });
      return;
    }

    const ext = mimeType.includes('jpeg') || mimeType.includes('jpg') ? 'jpg' : 'png';
    const filename = `img_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
    const buffer = Buffer.from(imageBase64, 'base64');
    fs.writeFileSync(path.join(MEDIA_DIR, filename), buffer);

    res.json({
      url: `/media-assets/${filename}`,
      mimeType,
      byteSize: buffer.byteLength,
      model,
      aspectRatio,
    });
  } catch (err) {
    const parsed = parseApiError(err);
    res.status(parsed.status).json({ error: parsed.message, requiresPaidKey: parsed.requiresPaidKey });
  }
});

// Video Generation endpoint (Omni Flash via Interactions API)
app.post('/api/video', async (req: Request, res: Response) => {
  const { prompt, aspectRatio = '16:9', duration = '5s', resolution = '720p' } = req.body ?? {};
  if (!prompt || typeof prompt !== 'string') {
    res.status(400).json({ error: 'Video prompt is required' });
    return;
  }

  try {
    const interaction = await ai.interactions.create(
      {
        model: 'gemini-omni-1.2-flash',
        input: prompt.trim(),
        background: false,
        store: false,
        stream: false,
        response_format: {
          type: 'video',
          aspect_ratio: aspectRatio === '9:16' ? '9:16' : '16:9',
          duration,
          resolution,
        },
      },
      { timeout: 300000 }
    );

    const videoPart = interaction.output_video;
    if (!videoPart) {
      res.status(502).json({ error: 'Video model returned no video output.' });
      return;
    }

    let videoBuffer: Buffer | null = null;
    if (videoPart.data) {
      videoBuffer = Buffer.from(videoPart.data, 'base64');
    } else if (videoPart.uri) {
      const upstream = await fetch(videoPart.uri);
      if (upstream.ok) {
        const ab = await upstream.arrayBuffer();
        videoBuffer = Buffer.from(ab);
      }
    }

    if (!videoBuffer) {
      res.status(502).json({ error: 'Unable to retrieve generated video bytes.' });
      return;
    }

    const filename = `vid_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.mp4`;
    fs.writeFileSync(path.join(MEDIA_DIR, filename), videoBuffer);

    res.json({
      url: `/media-assets/${filename}`,
      mimeType: 'video/mp4',
      byteSize: videoBuffer.byteLength,
      model: 'gemini-omni-1.2-flash',
      aspectRatio,
      duration,
    });
  } catch (err) {
    const parsed = parseApiError(err);
    res.status(parsed.status).json({ error: parsed.message, requiresPaidKey: parsed.requiresPaidKey });
  }
});

// Text-to-Speech endpoint for DETON 1 message playback
app.post('/api/tts', async (req: Request, res: Response) => {
  const { text } = req.body ?? {};
  if (!text || typeof text !== 'string') {
    res.status(400).json({ error: 'text is required' });
    return;
  }

  try {
    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: text.slice(0, 2000),
              speechMetadata: {
                style: 'Warm, witty, articulate futuristic mentor',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Zephyr' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      res.status(502).json({ error: 'TTS returned no audio data.' });
      return;
    }
    res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
  } catch (err) {
    const parsed = parseApiError(err);
    res.status(parsed.status).json({ error: parsed.message });
  }
});

async function startServer() {
  const server = http.createServer(app);

  // Real-time Gemini Live Voice WebSocket bridge
  const wss = new WebSocketServer({ server, path: '/ws/live' });

  wss.on('connection', (clientWs: WebSocket) => {
    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let closed = false;

    const sendJson = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === 1) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    clientWs.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          audio?: string;
          context?: ContextPayload;
        };

        if (msg.type === 'init' && !session) {
          const systemInstruction = buildDetonSystemInstruction(msg.context || {});
          session = await liveAi.live.connect({
            model: 'gemini-4-live',
            config: {
              responseModalities: [Modality.AUDIO],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Zephyr' },
                },
              },
              systemInstruction,
            },
            callbacks: {
              onmessage: (message: LiveServerMessage) => {
                if (closed) return;
                const sc = message.serverContent;
                if (sc?.inputTranscription?.text) {
                  sendJson({ type: 'inputTranscript', text: sc.inputTranscription.text });
                }
                if (sc?.outputTranscription?.text) {
                  sendJson({ type: 'outputTranscript', text: sc.outputTranscription.text });
                }
                for (const part of sc?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    sendJson({ type: 'audio', data: part.inlineData.data });
                  }
                }
                if (sc?.interrupted) {
                  sendJson({ type: 'interrupted' });
                }
                if (sc?.turnComplete) {
                  sendJson({ type: 'turnComplete' });
                }
              },
              onerror: (e: unknown) => {
                sendJson({ type: 'error', message: e instanceof Error ? e.message : 'Live session error' });
              },
              onclose: () => {
                if (!closed) {
                  sendJson({ type: 'closed' });
                }
              },
            },
          });
          sendJson({ type: 'ready' });
          return;
        }

        if (msg.audio && session) {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        }
      } catch (err) {
        const parsed = parseApiError(err);
        sendJson({ type: 'error', message: parsed.message });
      }
    });

    clientWs.on('close', () => {
      closed = true;
      try {
        session?.close();
      } catch {
        // ignore close errors
      }
      session = null;
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`AlterAi server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AlterAi server:', err);
  process.exit(1);
});
