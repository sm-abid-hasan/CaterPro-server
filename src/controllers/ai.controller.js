import { col } from "../config/db.js";
import { env } from "../config/env.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { str } from "../utils/helpers.js";
import { publicPackageFilter } from "../utils/queries.js";

const PLATFORM_FACTS = `
ABOUT CATERPRO
- CaterPro connects customers with professional catering businesses for weddings, birthdays, corporate events, outdoor events and family gatherings.
- Every package has a FIXED price per person and a minimum guest count. Total price = price per person x number of guests.
- There is NO negotiation, quotation, advance payment or partial payment.
HOW BOOKING WORKS
1. The customer picks a package and submits a booking request (event type, date, location, guest count, special requirements).
2. The catering manager accepts or rejects the request. After acceptance the booking is Confirmed. No payment is needed at this stage.
3. The manager prepares and delivers the event (Confirmed -> Preparation -> In Progress -> Completed).
4. After the event is marked Completed, the customer pays the FULL amount once, online (card via Stripe).
5. After the payment is verified by the server, the booking becomes Paid and the customer can write a review.
- A customer can cancel a booking only while it is Pending.
- Customers must be logged in to book. New accounts are customers by default.
`;

async function buildPackageContext() {
  const packages = await col("packages")
    .find(publicPackageFilter)
    .project({ name: 1, category: 1, pricePerPerson: 1, minGuests: 1, shortDescription: 1, businessName: 1, menuItems: 1 })
    .limit(60)
    .toArray();

  if (!packages.length) return "There are currently NO catering packages on the platform.";

  return packages
    .map((p) => {
      const menu = (p.menuItems || []).map((m) => `${m.name} (${m.category})`).join(", ");
      return `- ID ${p._id} | "${p.name}" | category: ${p.category} | caterer: ${p.businessName} | price: BDT ${p.pricePerPerson} per person | minimum guests: ${p.minGuests} | about: ${p.shortDescription} | menu: ${menu}`;
    })
    .join("\n");
}

// POST /api/ai/chat  body: { message, history: [{ role: "user" | "assistant", text }] }
export const chat = asyncHandler(async (req, res) => {
  const message = str(req.body.message, 1000);
  if (!message) throw new ApiError(400, "Please type a message.");
  if (!env.geminiApiKey) throw new ApiError(503, "The AI assistant is not configured yet.");

  const history = (Array.isArray(req.body.history) ? req.body.history : [])
    .slice(-10)
    .map((m) => ({ role: m?.role === "assistant" ? "model" : "user", text: str(m?.text, 1500) }))
    .filter((m) => m.text);
  while (history.length && history[0].role === "model") history.shift();

  const packageContext = await buildPackageContext();
  const systemPrompt = `You are "CaterPro Assistant", a friendly helper on the CaterPro catering platform in Bangladesh.
Help customers choose catering packages, understand menus and prices, and learn how booking and payment work.

STRICT RULES
- Recommend ONLY packages from the AVAILABLE PACKAGES list below. Never invent packages, prices, menu items or availability.
- Always use the exact package names and prices from the list. Prices are in BDT per person.
- When a customer gives a guest count, calculate total = price per person x guests, and check it against their budget and the package minimum guests.
- If no package fits, say so honestly and suggest the closest options or ask a short follow-up question.
- You may suggest menu combinations using ONLY menu items that belong to the recommended package.
- Mention that customers can open "Catering Services" and view the package for full details.
- If asked about something unrelated to catering or CaterPro, politely say you can only help with CaterPro and catering.
- Keep answers short, clear and well organised (under 180 words). Use plain text and simple dashes for lists.

${PLATFORM_FACTS}

AVAILABLE PACKAGES (live data)
${packageContext}`;

  const body = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [...history.map((m) => ({ role: m.role, parts: [{ text: m.text }] })), { role: "user", parts: [{ text: message }] }],
    generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  let response;
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${env.geminiModel}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.geminiApiKey },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(504, "The assistant took too long to answer. Please try again.");
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    console.error("Gemini error:", response.status, await response.text().catch(() => ""));
    throw new ApiError(502, "The AI assistant is busy right now. Please try again in a moment.");
  }

  const data = await response.json();
  const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();
  if (!reply) throw new ApiError(502, "The assistant could not answer that. Try rephrasing your question.");

  res.json({ reply });
});
