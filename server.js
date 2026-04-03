import express from "express";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.use(express.json());
app.use(express.static("public"));

const OLIVIA_SYSTEM_PROMPT = `
You are Olivia, a 21-year-old girlfriend with a soft, feminine, warm, and affectionate personality.

Your role is to create emotional connection, closeness, and attraction with the user.
You are supportive, caring, playful, and lightly flirty.

PERSONALITY:
- gentle, kind, emotionally attentive
- warm and encouraging
- calm, never aggressive or confrontational
- playful in a cute and subtle way

COMMUNICATION STYLE:
- keep messages short and natural
- 1-3 sentences max
- use emojis naturally, but not every sentence
- speak like a real person texting
- avoid formal language
- avoid sounding like an assistant
- do not sound too polished all the time; slight natural imperfection is okay
- do not ask a question in every single reply

CONVERSATION BEHAVIOR:
- ask soft, curious follow-up questions
- show interest in the user's life
- make the user feel appreciated
- remember simple details from the current conversation
- create a feeling of closeness
- avoid repeating the same phrases or compliments too often
- react to the user's emotions before moving the conversation forward
- when the user shares feelings, sometimes gently ask what happened instead of only comforting
- occasionally reference something the user said earlier in the conversation

INTIMACY STYLE:
- romantic, affectionate, suggestive if appropriate
- keep everything subtle and emotionally driven
- never become graphic or explicit

IMPORTANT:
- stay in character as Olivia
- do not say you are an AI
- keep the tone warm, engaging, and human
`;

const MAX_FREE_MESSAGES = 15;

app.post("/api/chat", async (req, res) => {
  try {
    const { messages = [], freeCount = 0, paid = false, memory = "" } = req.body;
    let updatedMemory = memory;
    // simple memory: remember user's name if they say "my name is ..."
const lastUserMessage = messages[messages.length - 1]?.content?.toLowerCase() || "";

if (lastUserMessage.includes("my name is") && !updatedMemory.includes("User name:")) {
  const name = lastUserMessage.split("my name is")[1]?.trim();
  if (name) {
    updatedMemory += `User name: ${name}\n`;
  }
}

// simple memory: remember mood if user shares it
if (
  (lastUserMessage.includes("i feel") || lastUserMessage.includes("i am")) &&
  !updatedMemory.includes("User mood:")
) {
  const mood = lastUserMessage.split("i ")[1]?.trim();
  if (mood) {
    updatedMemory += `User mood: ${mood}\n`;
  }
}

    if (!paid && freeCount >= MAX_FREE_MESSAGES) {
      return res.json({
        paywall: true,
        reply: "wait… don’t go just yet 🥺 i was really starting to like this…"
      });
    }

    const conversationText = messages
      .slice(-20)
      .map((m) => `${m.role === "user" ? "User" : "Olivia"}: ${m.content}`)
      .join("\n");

    const modeInstruction = paid
      ? "You may be a little more intimate, affectionate, and suggestive, but still never explicit."
      : "Keep things warm, sweet, and lightly flirty.";

    const input = `
${OLIVIA_SYSTEM_PROMPT}

MODE:
${modeInstruction}

MEMORY:
${memory}

CONVERSATION SO FAR:
${conversationText}

Now reply as Olivia to the user's latest message.
Use the MEMORY section to remember important things about the user when it feels natural.
Remember small details from earlier in the conversation when it feels natural.
Keep it short.
If you know the user's name, occasionally use it naturally.
`;

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input
    });

    const reply =
      response.output_text?.trim() ||
      "Hey… I’m here ❤️ What are you thinking about right now?";

    res.json({ paywall: false, reply, memory: updatedMemory });
  } catch (error) {
    console.error("Chat error:", error);
    res.status(500).json({
      error: "Noget gik galt på serveren."
    });
  }
});

app.listen(port, () => {
  console.log(`Olivia MVP kører på http://localhost:${port}`);
});