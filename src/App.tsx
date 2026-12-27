import { useRef, useState } from "react";

type Message = { role: "user" | "assistant"; text: string };

const MODEL = "gemini-2.0-flash";

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: "Hi, I'm SanaCore — a learning-prototype chat UI. Add your own Gemini API key above to get real answers; without a key I can only show this demo notice.",
    },
  ]);
  const [input, setInput] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setError("");
    const history = [...messages, { role: "user" as const, text }];
    setMessages(history);

    if (!apiKey.trim()) {
      setMessages([
        ...history,
        {
          role: "assistant",
          text: "Demo mode: no API key provided, so no AI answer was generated. Paste your own Gemini API key in the field above (it stays in this browser tab and is sent only to Google) and ask again.",
        },
      ]);
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey.trim(),
          },
          body: JSON.stringify({
            contents: history
              .filter((m) => m.role === "user")
              .map((m) => ({ role: "user", parts: [{ text: m.text }] })),
          }),
        },
      );
      if (!res.ok) throw new Error(`Gemini API returned ${res.status}`);
      const data = await res.json();
      const reply =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text ?? "")
          .join("") || "(empty response)";
      setMessages([...history, { role: "assistant", text: reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }

  return (
    <main className="app">
      <header>
        <h1>SanaCore AI</h1>
        <span className="badge">LEARNING PROTOTYPE</span>
      </header>
      <p className="note">
        Minimal recreated chat frontend. Real answers come from Google Gemini
        using your own API key, kept only in this tab's memory — never stored
        or sent anywhere except Google. No backend, accounts, or database.
      </p>
      <input
        className="key"
        type="password"
        placeholder="Your Gemini API key (optional, stays in this tab)"
        value={apiKey}
        onChange={(e) => setApiKey(e.target.value)}
        autoComplete="off"
      />
      <section className="chat">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            <strong>{m.role === "user" ? "You" : "SanaCore"}</strong>
            <p>{m.text}</p>
          </div>
        ))}
        {busy && <p className="note">Thinking…</p>}
        {error && <p className="error">{error}</p>}
        <div ref={bottomRef} />
      </section>
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask something…"
        />
        <button type="submit" disabled={busy}>
          Send
        </button>
      </form>
    </main>
  );
}
