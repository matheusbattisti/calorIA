import { NextResponse } from "next/server";
import type { MealAnalysis } from "@/types/analysis";

export const runtime = "nodejs";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENROUTER_API_KEY;
    const model = process.env.OPENROUTER_MODEL;

    if (!apiKey) {
      return NextResponse.json(
        { error: "OPENROUTER_API_KEY não configurada no servidor." },
        { status: 500 },
      );
    }

    if (!model) {
      return NextResponse.json(
        { error: "OPENROUTER_MODEL não configurada no servidor." },
        { status: 500 },
      );
    }

    const formData = await request.formData();
    const image = formData.get("image");

    if (!(image instanceof File)) {
      return NextResponse.json(
        { error: "Envie uma imagem no campo `image` do form data." },
        { status: 400 },
      );
    }

    if (!image.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "O arquivo enviado precisa ser uma imagem." },
        { status: 400 },
      );
    }

    const imageBuffer = Buffer.from(await image.arrayBuffer());
    const base64Image = imageBuffer.toString("base64");
    const dataUri = `data:${image.type};base64,${base64Image}`;

    const systemPrompt = `Você é um nutricionista computacional especializado em estimar calorias e macros a partir de fotos de refeições.

Analise a imagem enviada e identifique os alimentos visíveis, porções aproximadas, calorias e distribuição de macros.
Use estimativas realistas para comida caseira e pratos montados. Se não for possível identificar algo, seja conservador.

Responda APENAS com JSON válido, sem markdown, sem comentários e sem texto antes ou depois.`;

    const userPrompt = `Analise esta foto de refeição e retorne exatamente este JSON:

{
  "alimentos": [{ "nome": string, "quantidade": string, "calorias": number }],
  "totais": { "calorias": number, "proteinas": number, "carboidratos": number, "gorduras": number }
}`;

    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.OPENROUTER_HTTP_REFERER ?? "http://localhost:3000",
        "X-Title": process.env.OPENROUTER_APP_NAME ?? "Caloria",
      },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: systemPrompt,
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: userPrompt,
              },
              {
                type: "image_url",
                image_url: {
                  url: dataUri,
                },
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json(
        {
          error: "A API do OpenRouter não conseguiu analisar a imagem.",
          providerError: errorText.slice(0, 1000),
        },
        { status: 502 },
      );
    }

    const payload = (await response.json()) as {
      choices?: Array<{
        message?: {
          content?: unknown;
        };
      }>;
    };

    const rawContent = payload.choices?.[0]?.message?.content;

    if (typeof rawContent !== "string") {
      return NextResponse.json(
        { error: "A resposta da IA veio em um formato inesperado." },
        { status: 502 },
      );
    }

    const analysis = parseAnalysisJson(rawContent);

    return NextResponse.json({ analysis });
  } catch (error) {
    console.error("[/api/analisar]", error);
    return NextResponse.json(
      { error: "Não foi possível analisar a imagem. Tente novamente." },
      { status: 500 },
    );
  }
}

function parseAnalysisJson(rawJson: string): MealAnalysis {
  const cleaned = rawJson
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();

  const parsed = JSON.parse(cleaned) as Partial<MealAnalysis>;

  if (!Array.isArray(parsed.alimentos)) {
    throw new Error("Resposta da IA inválida: alimentos precisa ser uma lista.");
  }

  if (!parsed.totais || typeof parsed.totais !== "object") {
    throw new Error("Resposta da IA inválida: totais está ausente.");
  }

  const alimentos = parsed.alimentos.map((item, index) => {
    if (!item || typeof item !== "object") {
      throw new Error(`Resposta da IA inválida: alimento ${index + 1} não é um objeto.`);
    }

    const food = item as Partial<MealAnalysis["alimentos"][number]>;

    if (typeof food.nome !== "string" || food.nome.trim().length === 0) {
      throw new Error(`Resposta da IA inválida: alimento ${index + 1} precisa de nome.`);
    }

    if (typeof food.quantidade !== "string" || food.quantidade.trim().length === 0) {
      throw new Error(`Resposta da IA inválida: alimento ${index + 1} precisa de quantidade.`);
    }

    if (typeof food.calorias !== "number" || !Number.isFinite(food.calorias)) {
      throw new Error(`Resposta da IA inválida: alimento ${index + 1} precisa de calorias numéricas.`);
    }

    return {
      nome: food.nome.trim(),
      quantidade: food.quantidade.trim(),
      calorias: Math.max(0, Math.round(food.calorias)),
    };
  });

  const totals = parsed.totais as Partial<MealAnalysis["totais"]>;
  const numericTotals: MealAnalysis["totais"] = {
    calorias: toFiniteNumber(totals.calorias, "totais.calorias"),
    proteinas: toFiniteNumber(totals.proteinas, "totais.proteinas"),
    carboidratos: toFiniteNumber(totals.carboidratos, "totais.carboidratos"),
    gorduras: toFiniteNumber(totals.gorduras, "totais.gorduras"),
  };

  return {
    alimentos,
    totais: {
      calorias: Math.max(0, Math.round(numericTotals.calorias)),
      proteinas: Math.max(0, roundOneDecimal(numericTotals.proteinas)),
      carboidratos: Math.max(0, roundOneDecimal(numericTotals.carboidratos)),
      gorduras: Math.max(0, roundOneDecimal(numericTotals.gorduras)),
    },
  };
}

function toFiniteNumber(value: unknown, field: string) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Resposta da IA inválida: ${field} precisa ser um número.`);
  }

  return value;
}

function roundOneDecimal(value: number) {
  return Math.round(value * 10) / 10;
}
