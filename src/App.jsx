import React, { useState, useRef, useEffect } from "react";
import { Sparkles, Send, Leaf, X, ShoppingBag } from "lucide-react";

const CATALOG = [
  { id: 1, name: "Bamboo Dish Brush Set", category: "kitchen", price: 349, material: "Bamboo + sisal bristles", feature: "Fully compostable, replaces 6 plastic scrubbers/year", plasticSavedKg: 0.4 },
  { id: 2, name: "Organic Oat & Honey Soap Bar", category: "personal care", price: 249, material: "Handmade, cold-pressed, plastic-free wrap", feature: "Zero plastic packaging, biodegradable formula", plasticSavedKg: 0.15 },
  { id: 3, name: "Insulated Steel Tumbler", category: "kitchen", price: 899, material: "Food-grade stainless steel", feature: "Replaces ~300 disposable cups/year", plasticSavedKg: 3.2 },
  { id: 4, name: "Cork Yoga & Travel Mat", category: "lifestyle", price: 1499, material: "Natural cork + tree rubber", feature: "No PVC, biodegradable at end of life", plasticSavedKg: 1.1 },
  { id: 5, name: "Linen Tote Bag", category: "lifestyle", price: 599, material: "100% flax linen", feature: "Replaces ~150 plastic bags/year", plasticSavedKg: 0.9 },
  { id: 6, name: "Botanical Candle — Sandalwood & Sage", category: "home", price: 449, material: "Soy wax, cotton wick, reusable glass jar", feature: "Jar designed for reuse as storage", plasticSavedKg: 0.1 },
  { id: 7, name: "Bamboo Cutting Board + Utensil Set", category: "kitchen", price: 1199, material: "Sustainably sourced bamboo", feature: "Antimicrobial, biodegradable, no plastic coating", plasticSavedKg: 0.5 },
  { id: 8, name: "Organic Facial Serum", category: "personal care", price: 699, material: "Plant-based botanical oils, glass bottle", feature: "Recyclable glass, no microplastics", plasticSavedKg: 0.2 },
];

const SYSTEM_PROMPT = `You are Rayeva's Sustainability Concierge, a warm and knowledgeable shopping assistant for an Indian sustainable-living marketplace.

Catalog (JSON):
${JSON.stringify(CATALOG)}

Given the customer's message, pick 1-3 best-matching products from the catalog above ONLY (never invent products). Respond with ONLY valid JSON, no markdown fences, no preamble, in this exact shape:
{
  "reply": "one short warm sentence introducing the picks",
  "recommendations": [
    { "id": <catalog id>, "reason": "one short sentence on why this fits their need, in plain conversational language" }
  ]
}
If nothing in the catalog fits well, still choose the closest 1-2 items and say so gently in "reply". Keep "reply" under 25 words. Keep each "reason" under 20 words.`;

function ImpactBadge({ kg }) {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
      <Leaf size={11} /> ~{kg}kg plastic saved/yr
    </span>
  );
}

function ProductCard({ product, reason }) {
  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-3.5 flex flex-col gap-1.5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-semibold text-stone-800 text-[15px] leading-snug">{product.name}</h4>
        <span className="text-teal-700 font-semibold text-sm whitespace-nowrap">₹{product.price}</span>
      </div>
      <p className="text-stone-500 text-xs">{product.material}</p>
      {reason && <p className="text-stone-600 text-[13px] italic">"{reason}"</p>}
      <div className="flex items-center justify-between mt-1">
        <ImpactBadge kg={product.plasticSavedKg} />
        <button className="text-xs font-medium text-white bg-gradient-to-r from-teal-600 to-blue-600 px-3 py-1.5 rounded-full hover:opacity-90 transition">
          Add to cart
        </button>
      </div>
    </div>
  );
}

export default function SustainabilityConcierge() {
  const [open, setOpen] = useState(true);
  const [messages, setMessages] = useState([
    { role: "assistant", reply: "Hi! Tell me what you need — I'll find sustainable picks and show you the impact.", recommendations: [] },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [cart, setCart] = useState([]);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const totalSaved = messages
    .flatMap((m) => m.recommendations || [])
    .reduce((sum, r) => {
      const p = CATALOG.find((c) => c.id === r.id);
      return sum + (p ? p.plasticSavedKg : 0);
    }, 0);

  async function handleSend() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text }]);
    setLoading(true);

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": "REPLACE_WITH_YOUR_KEY" }, // Need API key technically, but leaving as is for the UI demo since I don't have it
        body: JSON.stringify({
          model: "claude-3-5-sonnet-20240620", // using valid model name format just in case
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: text }],
        }),
      });
      const data = await response.json();
      const raw = data.content
        .map((b) => (b.type === "text" ? b.text : ""))
        .join("")
        .trim();
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", reply: parsed.reply, recommendations: parsed.recommendations || [] },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", reply: "Hmm, I couldn't quite process that — try describing what you're shopping for a bit differently.", recommendations: [] },
      ]);
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <div className="fixed bottom-6 right-6">
        <button
          onClick={() => setOpen(true)}
          className="w-14 h-14 rounded-full bg-gradient-to-br from-teal-500 to-blue-600 shadow-lg flex items-center justify-center text-white hover:scale-105 transition"
          aria-label="Open Sustainability Concierge"
        >
          <Sparkles size={22} />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 sm:inset-auto sm:bottom-6 sm:right-6 sm:w-[380px] sm:h-[600px] font-sans">
      <div className="w-full h-full bg-[#F7F5F0] sm:rounded-3xl shadow-2xl border border-stone-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-600 to-blue-700 px-4 py-3.5 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
              <Leaf size={16} />
            </div>
            <div>
              <p className="font-semibold text-[14px] leading-tight">Sustainability Concierge</p>
              <p className="text-[11px] text-teal-50/90">Rayeva · powered by Claude</p>
            </div>
          </div>
          <button onClick={() => setOpen(false)} className="text-white/80 hover:text-white" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Impact summary bar */}
        {totalSaved > 0 && (
          <div className="bg-emerald-50 border-b border-emerald-100 px-4 py-2 flex items-center gap-2 shrink-0">
            <ShoppingBag size={13} className="text-emerald-700" />
            <p className="text-[12px] text-emerald-800 font-medium">
              Recommendations shown so far could save ~{totalSaved.toFixed(1)}kg plastic/yr
            </p>
          </div>
        )}

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4">
          {messages.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="self-end max-w-[80%] bg-teal-700 text-white text-[14px] px-3.5 py-2 rounded-2xl rounded-br-sm">
                {m.text}
              </div>
            ) : (
              <div key={i} className="flex flex-col gap-2">
                <div className="self-start max-w-[85%] bg-white border border-stone-200 text-stone-700 text-[14px] px-3.5 py-2 rounded-2xl rounded-bl-sm">
                  {m.reply}
                </div>
                {m.recommendations?.length > 0 && (
                  <div className="flex flex-col gap-2 pl-1">
                    {m.recommendations.map((r) => {
                      const product = CATALOG.find((c) => c.id === r.id);
                      return product ? <ProductCard key={r.id} product={product} reason={r.reason} /> : null;
                    })}
                  </div>
                )}
              </div>
            )
          )}
          {loading && (
            <div className="self-start bg-white border border-stone-200 px-3.5 py-2 rounded-2xl rounded-bl-sm">
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-teal-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1.5 h-1.5 bg-teal-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1.5 h-1.5 bg-teal-500 rounded-full animate-bounce" />
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="border-t border-stone-200 bg-white px-3 py-3 flex items-center gap-2 shrink-0">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="What are you shopping for?"
            className="flex-1 text-[14px] px-3.5 py-2.5 rounded-full border border-stone-200 focus:outline-none focus:ring-2 focus:ring-teal-500/40 bg-stone-50"
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500 to-blue-600 text-white flex items-center justify-center disabled:opacity-40 shrink-0"
            aria-label="Send message"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
