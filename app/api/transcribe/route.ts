import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const COOKIE_NAME = "auth";
const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/audio/transcriptions";

export const runtime = "nodejs";

function isAllowedExtension(filename: string) {
  const lower = filename.toLowerCase();
  return [".m4a", ".mp3", ".wav", ".webm", ".mp4", ".ogg"].some((ext) =>
    lower.endsWith(ext)
  );
}

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const auth = cookieStore.get(COOKIE_NAME)?.value;
    if (auth !== "1") {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const overrideKey = req.headers.get("x-groq-api-key")?.trim();
    const apiKey = overrideKey || process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GROQ_API_KEY is not configured." },
        { status: 500 }
      );
    }

    const form = await req.formData().catch(() => null);
    if (!form) {
      return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
    }

    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Audio file is required." },
        { status: 400 }
      );
    }

    const maxMb = Number(process.env.MAX_FILE_SIZE_MB || "50");
    const maxBytes = maxMb * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: `File too large. Max ${maxMb}MB.` },
        { status: 413 }
      );
    }

    if (!file.type.startsWith("audio/") && !isAllowedExtension(file.name)) {
      return NextResponse.json(
        { error: "Unsupported file type." },
        { status: 400 }
      );
    }

    const upstream = new FormData();
    upstream.append("model", "whisper-large-v3-turbo");
    upstream.append("file", file, file.name);
    upstream.append("temperature", "0");
    upstream.append("response_format", "verbose_json");

    const res = await fetch(GROQ_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: upstream,
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json(
        {
          error: "Groq API error",
          detail: text || `Upstream status ${res.status}`,
        },
        { status: 502 }
      );
    }

    const data = (await res.json()) as {
      text?: string;
      language?: string;
      duration?: number;
      segments?: Array<{ start: number; end: number; text: string }>;
    };

    return NextResponse.json({
      text: data.text ?? "",
      language: data.language,
      duration: data.duration,
      segments: data.segments ?? [],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Transcription route error:", error);
    return NextResponse.json(
      { error: "Server error", detail: message },
      { status: 500 }
    );
  }
}
