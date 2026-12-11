export class OllamaClient {
  private baseUrl: string;
  private model: string;

  constructor(baseUrl = "http://localhost:11434", model = "qwen3:0.6b") {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.model = model;
  }

  setModel(model: string) {
    this.model = model;
  }

  async checkConnection(timeoutMs = 4000): Promise<boolean> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${this.baseUrl}/api/tags`, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      return res.ok;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Converts a sequence of recognized gesture labels into a single grammatically
   * correct English sentence. Returns ONLY the sentence text.
   * Uses JSON output format to avoid Qwen3 thinking mode contamination.
   */
  async generateSentence(signs: string[], timeoutMs = 30000): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const signList = signs.join(", ");
    const prompt = `You convert recognized gesture sequences into grammatically correct English sentences.

Recognized gestures (in order): ${signList}

Rules:
- Output ONLY valid JSON.
- Do not explain, do not add thinking text, do not add markdown code blocks.
- Output format: {"sentence": "...", "confidence": 0.0-1.0}
- Make the sentence natural and grammatically correct.
- If the signs are unclear, output the best-guess sentence.

Sentence:`;

    try {
      const res = await fetch(`${this.baseUrl}/api/generate`, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: this.model,
          prompt,
          stream: false,
          options: {
            num_ctx: 512,
            num_predict: 300,
            temperature: 0.1,
            top_p: 0.9,
            think: false,
          },
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Ollama error ${res.status}${text ? ": " + text : ""}`);
      }

      const data = (await res.json()) as { response?: string; thinking?: string };
      let rawResponse = (data.response || "").trim();

      // Try to extract sentence from JSON response
      let parsedSentence: string | null = null;

      // Attempt 1: Direct JSON parse
      try {
        const parsed = JSON.parse(rawResponse);
        if (parsed && typeof parsed.sentence === "string") {
          parsedSentence = parsed.sentence.trim();
        }
      } catch {
        // Not pure JSON, continue to extraction attempts
      }

      // Attempt 2: Extract just the sentence value using regex
      // Matches: "sentence": "some text" or "sentence":"some text"
      if (!parsedSentence) {
        const sentenceMatch = rawResponse.match(/"sentence"\s*:\s*"([^"]*(?:\\.[^"]*)*)"/);
        if (sentenceMatch && sentenceMatch[1]) {
          parsedSentence = sentenceMatch[1].replace(/\\n/g, " ").replace(/\\"/g, '"').trim();
        }
      }

      // Attempt 3: Extract JSON object from within text
      if (!parsedSentence) {
        const jsonMatch = rawResponse.match(/\{[\s\S]*?\}/);
        if (jsonMatch) {
          try {
            const parsed = JSON.parse(jsonMatch[0]);
            if (parsed && typeof parsed.sentence === "string") {
              parsedSentence = parsed.sentence.trim();
            }
          } catch {
            // JSON extraction failed
          }
        }
      }

      // Attempt 4: Fallback - clean the raw response as plain text
      if (!parsedSentence) {
        parsedSentence = this.cleanRawResponse(rawResponse);
      }

      return parsedSentence || "I couldn't form a clear sentence from those signs.";
    } catch (err: any) {
      if (err.name === "AbortError") {
        throw new Error("Ollama request timed out. Is the model loaded?");
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Fallback: clean raw text response when JSON parsing fails.
   * Removes thinking text, preambles, and extracts just the sentence.
   */
  private cleanRawResponse(text: string): string {
    let s = text.trim();

    // Strip think tags
    s = s.replace(/\[\s\S\]*?<\/think>/gi, "").trim();
    s = s.replace(/<\/?think>/gi, "").trim();

    // If text looks like JSON, try to extract just the sentence value
    const jsonSentenceMatch = s.match(/"sentence"\s*:\s*"([^"]*)/);
    if (jsonSentenceMatch && jsonSentenceMatch[1]) {
      return jsonSentenceMatch[1].replace(/\\n/g, " ").replace(/\\"/g, '"').trim();
    }

    // If too long, it's likely thinking text - take the last short sentence
    if (s.length > 100) {
      const parts = s.split(/([.!?])\s*/);
      const sentences: string[] = [];
      for (let i = 0; i < parts.length; i += 2) {
        const part = parts[i]?.trim();
        const punct = parts[i + 1] || "";
        if (part) sentences.push(part + punct);
      }

      const realSentences = sentences.filter(s2 => {
        const len = s2.length;
        const isThinkingPreamble = /^(okay|alright|well|let's|first|then|the user|i need|wait|however|but|and|or|now|see|look|consider|think|believe|suppose|assume|guess|imagine|right|the input|the signs|recognized gestures|in order|just the|if we|we need|let me|i need to|i should|i can|i will|i am|i'm)\b/i.test(s2.trim());
        return !isThinkingPreamble && len > 2 && len < 150;
      });

      if (realSentences.length > 0) {
        s = realSentences[realSentences.length - 1].trim();
      } else {
        const lastPart = sentences[sentences.length - 1]?.trim() || "";
        s = lastPart.length > 0 && lastPart.length < 100 ? lastPart : "";
      }
    }

    // Remove thinking preambles
    s = s.replace(/^(okay|alright|well|let's|first|then|the user|i need|wait|however|but|so|and|or|then|now|look|see|consider|think|believe|suppose|assume|guess|imagine|alright|right)\b[\s,:-]*/gi, "").trim();

    s = s.replace(/^(sentence:|output:|answer:)/i, "").trim();

    return s;
  }
}

export const ollamaClient = new OllamaClient();
