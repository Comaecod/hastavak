import { useState } from "react";

const THINKING_MESSAGES = [
  "Translating hand magic to words…",
  "Decoding finger poetry…",
  "Teaching computers to read hands…",
  "Turning waves into words…",
  "Hands are talking, I'm listening…",
  "Converting silent speech…",
  "Making sense of finger gymnastics…",
  "Translating the unspoken…",
  "Reading between the fingers…",
  "Giving your hands a voice…",
  "Hand-to-text conversion in progress…",
  "Deciphering the silent code…",
  "Your hands have stories to tell…",
  "Turning gestures into grammar…",
  "Almost there, fingers are wise…",
  "Thinking with my digital brain…",
  "Converting air-writing to real text…",
  "Your signs are speaking loudly…",
  "Translating the language of hands…",
  "Almost done, the sentence is forming…",
];

function getRandomMessage() {
  return THINKING_MESSAGES[Math.floor(Math.random() * THINKING_MESSAGES.length)];
}

export default function OutputPanel({
  sentence,
  signs,
  onClear,
  onConvert,
  isGenerating = false,
}: {
  sentence: string;
  signs: string[];
  onClear: () => void;
  onConvert: () => void;
  isGenerating?: boolean;
}) {
  const [thinkingMessage, setThinkingMessage] = useState<string>(getRandomMessage());

  const handleCopy = () => {
    if (!sentence) return;
    navigator.clipboard.writeText(sentence);
  };

  // Pick a new random message whenever generating starts
  if (isGenerating && thinkingMessage === THINKING_MESSAGES[0]) {
    setThinkingMessage(getRandomMessage());
  }

  return (
    <section className="glass-panel p-5 md:p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <h2 className="text-sm font-semibold text-saffron-400 uppercase tracking-wider">
            Recognized Signs
          </h2>
          <span className="text-[10px] text-white/40">
            {signs.length} sign{signs.length !== 1 ? "s" : ""}
          </span>
        </div>
        {!isGenerating && (
          <button
            onClick={onClear}
            className="btn-ghost text-[11px] md:text-xs"
          >
            Clear sentence
          </button>
        )}
      </div>

      {/* Raw recognized signs as chips */}
      <div className="flex flex-wrap gap-2 mb-4">
        {signs.length > 0 ? (
          signs.map((sign, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-saffron-400 text-xs font-medium uppercase tracking-wider"
            >
              {sign}
            </span>
          ))
        ) : (
          <span className="text-white/40 text-xs italic">
            No signs detected yet
          </span>
        )}
      </div>

      {/* Sentence output */}
      <div className="relative group mb-3">
        <div
          className="bg-white text-navy-900 rounded-xl p-5 md:p-7 min-h-[120px] md:min-h-[160px] border border-white/30 shadow-xl text-lg md:text-xl leading-relaxed break-words whitespace-pre-wrap text-balance"
        >
          {isGenerating ? (
            <span className="text-saffron-400 italic font-medium animate-pulse">
              {thinkingMessage}
            </span>
          ) : sentence || (
            <span className="text-navy-700 italic">
              No sentence recognized yet. Start the camera and sign.
            </span>
          )}
        </div>
        {sentence && !isGenerating && (
          <button
            onClick={handleCopy}
            aria-label="Copy sentence"
            className="absolute right-3 top-3 p-1.5 rounded-lg bg-white/90 text-navy-900 hover:bg-white transition opacity-0 group-hover:opacity-100"
            title="Copy to clipboard"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 002 2z"
              />
            </svg>
          </button>
        )}
        {isGenerating && (
          <div className="absolute right-3 top-3 flex items-center gap-1">
            <div className="w-3 h-3 border-2 border-saffron-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-[10px] text-saffron-400 font-medium">Processing…</span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] text-white/50">
        <span>
          {sentence ? sentence.split(/\s+/).filter(Boolean).length : 0} words
        </span>
        <span className="text-white/40">
          {isGenerating ? "Ollama thinking…" : "Gesture → Text"}
        </span>
      </div>

      {/* Convert button */}
      {signs.length > 0 && !isGenerating && (
        <button
          onClick={onConvert}
          className="mt-4 w-full py-3 rounded-xl bg-saffron-500 text-white font-semibold text-sm shadow-lg shadow-saffron-500/30 hover:bg-saffron-400 disabled:opacity-50 disabled:pointer-events-none transition"
        >
          Convert to Sentence
        </button>
      )}
    </section>
  );
}
