// api/claude.js
// Fonction Vercel — utilise Google Gemini API (gratuit 1500 req/jour)
// Clé cachée côté serveur, invisible pour les utilisateurs

export default async function handler(req, res) {

  // CORS preflight
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  // Clé Gemini depuis variable d'environnement Vercel
  const API_KEY = process.env.GEMINI_API_KEY;

  if (!API_KEY) {
    return res.status(500).json({
      error: "Clé API non configurée. Va dans Vercel → Settings → Environment Variables et ajoute GEMINI_API_KEY."
    });
  }

  try {
    const { system, messages } = req.body;

    // Reconstitue le prompt complet (system + user)
    const userMessage = messages?.[0]?.content || "";
    const fullPrompt = system ? `${system}\n\n${userMessage}` : userMessage;

    // Appel à l'API Gemini
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`;

    const response = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: fullPrompt }]
          }
        ],
        generationConfig: {
          temperature: 0.9,
          maxOutputTokens: 2000,
        }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "Erreur Gemini API"
      });
    }

    // Reformate la réponse Gemini au format attendu par l'app
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

    return res.status(200).json({
      content: [{ type: "text", text }]
    });

  } catch (err) {
    return res.status(500).json({ error: "Erreur serveur : " + err.message });
  }
}
