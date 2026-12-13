import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { getAqiMeta, type AqiLevelKey } from '@/lib/aqi';

const MODEL_NAME = 'gemini-4-hydrogen';

const VALID_LEVELS: Set<AqiLevelKey> = new Set([
  'clean',
  'normal',
  'moderate',
  'polluted',
  'bad',
  'hazardous',
]);

interface ExplainRequestBody {
  avgAqi?: unknown;
  level?: unknown;
  stationCount?: unknown;
  cleanestNames?: unknown;
  pollutedNames?: unknown;
}

function sanitizeNames(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 3);
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY тохируулагдаагүй байна.' },
        { status: 500 }
      );
    }

    const body = (await req.json()) as ExplainRequestBody;
    const rawAqi = Number(body.avgAqi);
    if (!Number.isFinite(rawAqi) || rawAqi < 0 || rawAqi > 2000) {
      return NextResponse.json(
        { error: 'avgAqi утга буруу байна (0-2000).' },
        { status: 400 }
      );
    }

    const avgAqi = Math.round(rawAqi);
    const meta = getAqiMeta(avgAqi);
    const level: AqiLevelKey =
      typeof body.level === 'string' && VALID_LEVELS.has(body.level as AqiLevelKey)
        ? (body.level as AqiLevelKey)
        : meta.key;

    const stationCountRaw = Number(body.stationCount);
    const stationCount =
      Number.isFinite(stationCountRaw) && stationCountRaw > 0
        ? Math.min(100, Math.round(stationCountRaw))
        : 0;

    const cleanest = sanitizeNames(body.cleanestNames);
    const polluted = sanitizeNames(body.pollutedNames);

    const promptLines = [
      `Улаанбаатар хотын одоогийн дундаж AQI: ${avgAqi} (Түвшин: ${meta.labelMn} / ${level}).`,
      stationCount > 0 ? `Идэвхтэй станцын тоо: ${stationCount}.` : '',
      cleanest.length > 0 ? `Хамгийн цэвэр станцууд: ${cleanest.join(', ')}.` : '',
      polluted.length > 0 ? `Хамгийн бохир станцууд: ${polluted.join(', ')}.` : '',
      'Энэ өгөгдөл дээр үндэслэн 2-3 өгүүлбэрээр товч, ойлгомжтой монгол хэлээр агаарын чанарын тайлбар ба иргэдэд өгөх зөвлөмжийг бич.',
    ]
      .filter(Boolean)
      .join('\n');

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: promptLines,
      config: {
        systemInstruction:
          'Та Улаанбаатар хотын агаарын чанар, цаг агаарын шинжээч туслах юм. Хариултаа зөвхөн монгол хэлээр, 2-3 тодорхой өгүүлбэрээр (ойролцоогоор 45-75 үг), markdown тэмдэглэгээгүй энгийн текстээр өгнө үү.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const text = (response.text ?? '').trim();
    if (!text) {
      return NextResponse.json(
        { error: 'AI тайлбар хоосон буцаалаа.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      text: text.slice(0, 4000),
      avgAqi,
      level,
      model: MODEL_NAME,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'AI тайлбар үүсгэхэд алдаа гарлаа.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
