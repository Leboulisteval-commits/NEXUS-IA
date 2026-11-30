// Réglages fixes de NEXUS AI (public).
// Les clés Groq / OpenRouter / Tavily / Cloudflare NE SONT PAS ici : ce sont des secrets du Worker Cloudflare.
export const VERSION = "2.4.2";
export const WORKER_URL = "https://worker-nexus-relais.leboulisteval.workers.dev/";
// Fournisseurs proposés pour ajouter une IA personnelle (API de type OpenAI).
// « cat » : fournisseur dont Nexus connaît déjà les modèles → l'IA personnelle remplace alors les crédits partagés de Nexus.
export const MODELES_PERSO = [
  { nom: "Groq", cat: "groq", url: "https://api.groq.com/openai/v1", model: "*", aide: "console.groq.com/keys" },
  { nom: "OpenRouter", cat: "openrouter", url: "https://openrouter.ai/api/v1", model: "*", aide: "openrouter.ai/keys" },
  { nom: "Cloudflare", cat: "cloudflare", url: "https://api.cloudflare.com/client/v4/accounts/TON_ACCOUNT_ID/ai/v1", model: "*", aide: "dash.cloudflare.com → Workers AI → Utiliser l'API REST (remplace TON_ACCOUNT_ID dans l'adresse)" },
  { nom: "OpenAI", url: "https://api.openai.com/v1", model: "*", aide: "platform.openai.com/api-keys" },
  { nom: "Google Gemini", url: "https://generativelanguage.googleapis.com/v1beta/openai", model: "*", aide: "aistudio.google.com/apikey" },
  { nom: "Mistral", url: "https://api.mistral.ai/v1", model: "*", aide: "console.mistral.ai/api-keys" },
  { nom: "NVIDIA", url: "https://integrate.api.nvidia.com/v1", model: "*", aide: "build.nvidia.com (clé nvapi-…)" },
  { nom: "DeepSeek", url: "https://api.deepseek.com/v1", model: "*", aide: "platform.deepseek.com/api_keys" },
  { nom: "xAI (Grok)", url: "https://api.x.ai/v1", model: "*", aide: "console.x.ai" },
  { nom: "Together AI", url: "https://api.together.xyz/v1", model: "*", aide: "api.together.ai/settings/api-keys" },
  { nom: "Cerebras", url: "https://api.cerebras.ai/v1", model: "*", aide: "cloud.cerebras.ai" },
  { nom: "Fireworks", url: "https://api.fireworks.ai/inference/v1", model: "*", aide: "fireworks.ai/account/api-keys" },
  { nom: "Autre", url: "", model: "*", aide: "Adresse d'une API compatible OpenAI + ta clé : Nexus trouve les modèles tout seul." },
];
