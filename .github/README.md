```
 _    _ _           _   _____ _                        _____ _     _       _        
| |  | | |         | | /  __ \ |                      |_   _| |   (_)     | |       
| |  | | |__   __ _| |_| /  \/ |__   ___ _ __ _ __ _   _| | | |__  _ _ __ | | _____ 
| |/\| | '_ \ / _` | __| |   | '_ \ / _ \ '__| '__| | | | | | '_ \| | '_ \| |/ / __|
\  /\  / | | | (_| | |_| \__/\ | | |  __/ |  | |  | |_| | | | | | | | | | |   <\__ \
 \/  \/|_| |_|\__,_|\__|\____/_| |_|\___|_|  |_|   \__, \_/ |_| |_|_|_| |_|_|\_\___/
                                                    __/ |                           
                                                   |___/                            
```
# WhatCherryThinks

**The receipts, editorialized.** Turn WhatsApp `.txt` or Instagram `message_1.json` exports into an investigative, evidence-backed AI report about a conversation — its dynamics, inside jokes, patterns, and receipts.

Built with **Next.js 14**, **Tailwind CSS** (light/dark cherry theme), and the **Gemini API**. Chat parsing and stats run locally in your browser; no accounts or database.

## Six vibes, six engines

Pick a relationship type and get a different prompt, sections, tone, profiles, and awards:

- **Romantic** — love dynamics, flirting, fights, cringe (spicy)
- **Friends group** — roasts, hierarchy, chaos, NSFW jokes (unhinged)
- **Any friend** — loyalty, balance, disagreements, memorable moments (mild)
- **Family** — family roles and wholesome moments (family-friendly)
- **Work / team** — hierarchy, coordination, office personalities (work-safe)
- **Other** — adaptive read of any conversation (mild)

Includes "The basics, laid bare" stats and a GitHub-style every-day conversation heatmap.

## Run locally

The app lives in `web/`:

```bash
cd web
npm install
```

Add `web/.env.local`:

```env
GEMINI_API_KEY=your_key
GEMINI_MODEL=gemini-flash-latest   # optional
```

```bash
npm run dev   # http://localhost:3000
```

Deploy to Vercel with `GEMINI_API_KEY` set as an environment variable. The root `vercel.json` points Vercel at `web/` automatically (or set **Root Directory** to `web` in Project Settings). Reports are AI-generated for fun, not psychological diagnosis.
