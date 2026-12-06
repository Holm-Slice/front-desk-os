export interface ChatTurn {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function generateOllamaReply(
  messages: ChatTurn[],
  model = process.env.OLLAMA_MODEL || "qwen2.5:7b",
  options?: { jsonMode?: boolean; maxTokens?: number },
): Promise<string> {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://100.126.219.16:11434";

  const res = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages,
      stream: false,
      keep_alive: "30m",
      ...(options?.jsonMode ? { format: "json" } : {}),
      options: {
        temperature: 0.2,
        num_predict: options?.maxTokens ?? 250,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Ollama error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return data.message?.content?.trim() || "";
}
