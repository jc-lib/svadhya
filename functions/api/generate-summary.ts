const GROQ_MODELS = [
  'llama-3.3-70b-versatile',
  'openai/gpt-oss-120b',
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'llama-3.1-8b-instant',
];
const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-2.5-flash'];

interface CFEnv {
  GROQ_API_KEY?: string;
  GEMINI_API_KEY?: string;
}

interface DeckParams {
  title: string;
  author: string;
  genre: string;
  bookLanguage: 'en' | 'bn';
  outputLanguage: 'en' | 'bn';
  pageCount: 3 | 4 | 5;
  year?: number;
  synopsis?: string;
}

function buildPrompts(params: DeckParams) {
  const { title, author, genre, bookLanguage, outputLanguage, pageCount, year, synopsis } = params;
  const layoutPlan =
    pageCount === 3
      ? ['overview', 'framework', 'journey']
      : pageCount === 4
        ? ['overview', 'framework', 'journey', 'deep-dive']
        : ['overview', 'framework', 'journey', 'deep-dive', 'playbook'];

  const targetLangName =
    outputLanguage === 'bn'
      ? 'Bengali (বাংলা, natural literary & modern standard Bengali script)'
      : 'English';
  const bookLangName = bookLanguage === 'bn' ? 'Bengali' : 'English';

  const systemInstruction = [
    'You are an editorial director and visual infographic designer creating crisp, original, magazine-grade book summary decks.',
    'Never reproduce verbatim passages from copyrighted books. Always synthesize ideas, themes, structures, historical context, and takeaways in your own words.',
    'Write every single visible text field (kickers, headlines, leads, labels, chart notes, glossary, actions, cheatSheet, editorialNote) strictly in the requested output language.',
    'Keep barData values meaningful relative thematic emphasis weights from 25 to 95. Make donutData percentages sum cleanly to 100.',
    'Use crisp, scannable, vivid prose. Keep each description strictly to 1 short sentence (under 22 words).',
    'Respond ONLY with a valid JSON object matching the exact structure requested.',
  ].join(' ');

  const prompt = [
    `Prepare a colorful, deeply insightful ${pageCount}-page visual summary & infographic deck for the ${bookLangName} book:`,
    `Title: "${title}"`,
    `Author: "${author}"`,
    `Genre: "${genre}"`,
    year ? `Published: ${year}` : '',
    synopsis ? `Reader context: ${synopsis}` : '',
    '',
    `Output language: ${targetLangName}.`,
    `Generate EXACTLY ${pageCount} pages in this exact layout sequence: ${layoutPlan.join(', ')}.`,
    '',
    'Top-level JSON keys required: "readingTime" (string), "coreThesis" (string), "editorialNote" (string), "pages" (array of page objects).',
    'Every page object requires: "pageNumber" (integer 1..N), "layout" (string), "kicker" (2-3 words), "headline" (string), "lead" (2 concise sentences).',
    'Per-layout content requirements:',
    '- Page 1 ("overview"): "stats" (4 objects with {value, label, detail}) and "pillars" (3 objects with {number: "01".."03", title, summary}).',
    '- Page 2 ("framework"): "flowTitle" (string), "flowSteps" (4 objects with {step: "01".."04", title, description}), "chartTitle" (string), "chartSubtitle" (string), "barData" (4 objects with {label, value (number 35..95), unit: "%", note}).',
    '- Page 3 ("journey"): "timelineTitle" (string), "timeline" (4 objects with {marker, heading, insight}), "shiftTitle" (string), "shifts" (3 objects with {from, to, why}), "pullQuote" (original paraphrased sentence), "pullQuoteContext" (string).',
    pageCount >= 4
      ? '- Page 4 ("deep-dive"): "donutTitle" (string), "donutSubtitle" (string), "donutData" (4 objects with {label, percent (numbers summing to 100), note}), "glossaryTitle" (string), "glossary" (4 objects with {term, meaning}).'
      : '',
    pageCount === 5
      ? '- Page 5 ("playbook"): "checklistTitle" (string), "actions" (5 objects with {title, timeframe, description}), "audienceTitle" (string), "audiences" (4 strings), "cheatSheet" (4 strings).'
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  return { systemInstruction, prompt };
}

function normalizeParsedDeck(rawText: string, outputLanguage: 'en' | 'bn', pageCount: 3 | 4 | 5) {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    parsed = JSON.parse(cleaned);
  }

  if (!Array.isArray(parsed.pages) || parsed.pages.length === 0) {
    throw new Error(`Generated ${outputLanguage.toUpperCase()} summary format was incomplete.`);
  }

  return {
    readingTime: String(parsed.readingTime || (outputLanguage === 'bn' ? '৫ মিনিটে পড়ুন' : '5 min read')),
    coreThesis: String(parsed.coreThesis || ''),
    editorialNote: String(
      parsed.editorialNote ||
        (outputLanguage === 'bn'
          ? 'মূল ভাবনা ও কাঠামোর মৌলিক দৃশ্যমান সংক্ষেপ।'
          : 'Original visual synthesis of core ideas and themes.')
    ),
    pages: parsed.pages.slice(0, pageCount),
  };
}

async function fetchAvailableGroqModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) return [];
    const data = (await res.json().catch(() => ({}))) as { data?: Array<{ id?: string; active?: boolean }> };
    if (!Array.isArray(data.data)) return [];
    return data.data
      .filter((m) => m?.id && m.active !== false && !/whisper|tts|guard|safeguard|prompt-guard|orpheus/i.test(m.id))
      .map((m) => m.id as string);
  } catch {
    return [];
  }
}

async function generateWithGroq(params: DeckParams, apiKey: string) {
  const { systemInstruction, prompt } = buildPrompts(params);
  const tried = new Set<string>();
  const candidates = [...GROQ_MODELS];
  let discovered = false;
  let lastError: Error | null = null;

  while (candidates.length > 0) {
    const model = candidates.shift()!;
    if (tried.has(model)) continue;
    tried.add(model);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 50000);

    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.4,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: prompt },
          ],
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errMsg = data?.error?.message || `Groq API error (${res.status})`;
        const err = new Error(`Groq (${res.status}): ${errMsg}`);
        if (res.status === 404 || /does not exist|not found|decommissioned|not have access/i.test(errMsg)) {
          lastError = err;
          if (candidates.length === 0 && !discovered) {
            discovered = true;
            const liveModels = await fetchAvailableGroqModels(apiKey);
            for (const m of liveModels) {
              if (!tried.has(m)) candidates.push(m);
            }
          }
          continue;
        }
        throw err;
      }

      const rawText = data?.choices?.[0]?.message?.content?.trim();
      if (!rawText) {
        throw new Error(`Received an empty ${params.outputLanguage.toUpperCase()} response from Groq.`);
      }

      return normalizeParsedDeck(rawText, params.outputLanguage, params.pageCount);
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError || new Error('No accessible Groq chat model found for this API key.');
}

async function generateWithGemini(params: DeckParams, apiKey: string) {
  const { systemInstruction, prompt } = buildPrompts(params);
  let lastError: Error | null = null;

  for (const model of GEMINI_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 50000);

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.4,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errMsg = data?.error?.message || `Gemini API error (${res.status})`;
        const err = new Error(`Gemini (${res.status}): ${errMsg}`);
        if (res.status === 404 || /not found|not supported/i.test(errMsg)) {
          lastError = err;
          continue;
        }
        throw err;
      }

      const parts = data?.candidates?.[0]?.content?.parts;
      const rawText = Array.isArray(parts)
        ? parts
            .map((p: { text?: string }) => p?.text || '')
            .join('')
            .trim()
        : '';

      if (!rawText) {
        throw new Error(`Received an empty ${params.outputLanguage.toUpperCase()} response from Gemini.`);
      }

      return normalizeParsedDeck(rawText, params.outputLanguage, params.pageCount);
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError || new Error('Gemini could not generate a summary.');
}

export async function onRequestPost(context: { request: Request; env: CFEnv }) {
  try {
    const body = (await context.request.json().catch(() => ({}))) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 160) : '';
    const author = typeof body.author === 'string' ? body.author.trim().slice(0, 140) : '';
    const genre = typeof body.genre === 'string' ? body.genre.trim().slice(0, 60) : 'general';
    const bookLanguage: 'en' | 'bn' = body.bookLanguage === 'bn' ? 'bn' : 'en';
    const outputLanguage: 'en' | 'bn' =
      body.outputLanguage === 'bn' || body.outputLanguage === 'en' ? body.outputLanguage : bookLanguage;
    const rawPageCount = Number(body.pageCount);
    const pageCount: 3 | 4 | 5 =
      rawPageCount === 3 || rawPageCount === 4 || rawPageCount === 5 ? rawPageCount : 4;
    const year = Number.isFinite(Number(body.year)) ? Number(body.year) : undefined;
    const synopsis = typeof body.synopsis === 'string' ? body.synopsis.trim().slice(0, 500) : '';

    const groqApiKey =
      typeof body.groqApiKey === 'string' && body.groqApiKey.trim()
        ? body.groqApiKey.trim()
        : context.env?.GROQ_API_KEY?.trim() || '';
    const geminiApiKey =
      typeof body.geminiApiKey === 'string' && body.geminiApiKey.trim()
        ? body.geminiApiKey.trim()
        : context.env?.GEMINI_API_KEY?.trim() || '';

    if (!title || !author) {
      return Response.json({ error: 'Book title and author are required.' }, { status: 400 });
    }

    if (!groqApiKey && !geminiApiKey) {
      return Response.json(
        {
          error:
            'No API key is configured yet. Please paste your Groq or Gemini API key using the AI Keys button in the top bar.',
        },
        { status: 503 }
      );
    }

    const deckParams: DeckParams = {
      title,
      author,
      genre,
      bookLanguage,
      outputLanguage,
      pageCount,
      year,
      synopsis,
    };

    let groqError: unknown = null;
    if (groqApiKey) {
      try {
        const deck = await generateWithGroq(deckParams, groqApiKey);
        return Response.json({ language: outputLanguage, provider: 'groq', deck });
      } catch (err) {
        groqError = err;
        if (!geminiApiKey) {
          throw err;
        }
      }
    }

    if (geminiApiKey) {
      const deck = await generateWithGemini(deckParams, geminiApiKey);
      return Response.json({
        language: outputLanguage,
        provider: 'gemini',
        failoverFrom: groqError ? 'groq' : undefined,
        deck,
      });
    }

    return Response.json({ error: 'Unable to generate summary.' }, { status: 500 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected error while generating summary.';
    const statusMatch = message.match(/\b(400|401|403|404|429|500|503)\b/);
    const status = statusMatch ? Number(statusMatch[1]) : 500;

    if (status === 401 || status === 403 || /API_KEY_INVALID|invalid_api_key|permission|unauthorized/i.test(message)) {
      return Response.json(
        { error: `${message} — Please check your key in AI Keys.` },
        { status: status === 401 ? 401 : 403 }
      );
    }

    if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(message)) {
      return Response.json(
        { error: 'Rate limit or quota reached. Please wait a moment, or add a backup Gemini/Groq key in AI Keys.' },
        { status: 429 }
      );
    }

    return Response.json({ error: message }, { status: 500 });
  }
}
