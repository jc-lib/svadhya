interface CFEnv {
  GROQ_API_KEY?: string;
  GEMINI_API_KEY?: string;
}

export async function onRequestGet(context: { env: CFEnv }) {
  return Response.json({
    hasServerGroq: Boolean(context.env?.GROQ_API_KEY?.trim()),
    hasServerGemini: Boolean(context.env?.GEMINI_API_KEY?.trim()),
  });
}
