# AI & ML features (v3.0) — setup, testing and hiding

Is update mein 3 cheezein add hui hain:

| Feature | Kya karta hai | Concept |
|---|---|---|
| **Payment-risk prediction** | Har member ke liye andaza: agli payment late hone ka chance (Low / Medium / High) aur wajah | Machine Learning — Logistic Regression (supervised) |
| **Member groups** | Members ko apne aap groups mein baantna: On-time payers / Sometimes late / Often late | Machine Learning — K-Means clustering (unsupervised) |
| **Committee Assistant** | Chatbot jo English / Roman Urdu mein committee ke sawalon ka jawab deta hai | AI — Large Language Model (Google Gemini) + live data |

Sab kuch admin panel ke naye page **AI Insights** par hai. Dashboard par bhi ek chhota "AI: who may pay late" card hai.

**v3.1:** Public page (`/p/...`) par bhi ek **Committee Assistant** hai jo aam sawalon ke jawab deta hai ("Agli BC kis ki hai?", "BC kab milti hai?", "Payment ki last date?"). Ye sirf public maloomat use karta hai. Settings → AI features **Off** karne se ye bhi chhup jata hai.

---

## Step 1 — Database upgrade (sirf ek baar)

1. supabase.com → apna project → **SQL Editor** → **New query**
2. `supabase/migrations/20261217000007_ai_features.sql` ki poori text paste karein → **Run**
3. "Success" aana chahiye. (Dobara run karna bhi safe hai.)

## Step 2 — Gemini API key (chatbot ke liye)

Bina key ke bhi chatbot chalega, lekin **"Offline mode"** mein (sirf simple keyword-based jawab). Asli AI ke liye:

1. https://aistudio.google.com/apikey par apne Google account se sign in karein → **Create API key** → key copy karein.
   Free tier ki limits Google waqtan fawqtan badalta hai, wahan check kar lein.
2. **Vercel** → apna project → **Settings → Environment Variables** → add karein:
   - `GEMINI_API_KEY` = aapki key
   - (optional) `GEMINI_MODEL` = `gemini-3.5-flash` (default yehi hai; agar Google is naam ko band kar de to AI Studio mein jo naya "flash" model ho uska naam likh dein)
3. Vercel → **Deployments** → latest deployment par **⋯ → Redeploy**.
4. Local computer par test karne ke liye yehi dono lines `.env.local` mein bhi daal dein.

⚠️ Key kabhi bhi `NEXT_PUBLIC_` ke saath na likhein, aur kisi ko share na karein.

## Step 3 — Testing (sir ko dikhane se pehle)

**A. Automatic tests (computer par):**
```
npm test
```
`tests/ml.test.ts` ke 7 tests pass hone chahiye (features, logistic regression, k-means, risk ranking).

**B. App mein manual check:**
1. Sign in → sidebar mein **AI Insights** nazar aana chahiye.
2. AI Insights page par: High/Medium risk cards, **Model accuracy** (~73%, baseline ~64%), risk table, Member groups, "How the model works".
3. Chatbot mein in mein se har sawal poochein aur jawab ko Payments page se match karein:
   - "Is mahine kis kis ne pay nahi kiya?"
   - "Kitna paisa jama hua hai?"
   - "Agle mahine ka winner kaun hai?"
   - "Kaun se members late kar sakte hain?"
   - Ek aisa sawal jiska data app mein nahi: "Slot A ka ghar kahan hai?" → bot ko kehna chahiye ke ye info uske paas nahi.
4. Jawab ke neeche chhota label: **AI · Gemini** (key lagi hai) ya **Offline mode** (key nahi lagi).
5. Prediction badalti hai ya nahi: kisi test committee mein ek member ki payment late date ke saath record karein → AI Insights reload → us member ka risk barhna chahiye.
6. Dashboard par "AI: who may pay late next time" card.

## Step 4 — Sir ko dikhane ke baad AI hide karna

**Settings** → neeche **AI features** card → switch **Off**.
- AI Insights page, dashboard card aur chatbot sab chhup jate hain.
- Koi data delete nahi hota. Wapas dikhana ho to wahi switch **On** kar dein.
- Public page (`/p/...`) par AI kabhi bhi nazar nahi aata.

---

## Privacy

- Chatbot ko sirf **slot letters** (A, B, C…) aur payment status bheje jate hain — asli naam aur phone numbers **kabhi** Google ko nahi jate.
- Chatbot sirf **parh** sakta hai. Payment record karna, winner badalna ya message bhejna uske bas mein nahi.
- Sirf signed-in admin hi chatbot use kar sakta hai.

## Files (agar sir code dekhna chahein)

| File | Kaam |
|---|---|
| `src/lib/ml/logistic.ts` | Logistic Regression — sigmoid, gradient descent, accuracy/precision/recall |
| `src/lib/ml/kmeans.ts` | K-Means clustering (k-means++ start) |
| `src/lib/ml/features.ts` | Payment history → numbers (feature engineering) |
| `src/lib/ml/synthetic.ts` | 600 simulated members ka training data |
| `src/lib/ml/risk.ts` | Model train/cache, har member ka risk, groups |
| `src/lib/ai/context.ts` | Chatbot ke liye "fact sheet" + rules (system prompt) |
| `src/lib/ai/gemini.ts` | Gemini API call |
| `src/lib/ai/offline.ts` | Key na ho to simple bot |
| `src/app/api/ai/chat/route.ts` | Chatbot API (admin-only) |
| `src/app/(admin)/ai/` | AI Insights page + chat UI |
| `tests/ml.test.ts` | ML ke tests |

Viva ke liye aasan zubaan mein explanation: `docs/AI_ML_EXPLAINED.md`
