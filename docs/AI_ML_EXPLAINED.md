# AI & ML — aasan zubaan mein (viva ke liye)

## 1. Problem kya hai?
Committee mein sab se bara masla **late payments** hai. Agar pehle se pata ho ke kaun late kar sakta hai, to admin usay reminder jaldi bhej sakta hai. Yehi kaam Machine Learning karti hai: **purani history dekh kar agla andaza lagana.**

## 2. Features (model ko kya dikhaya jata hai)
Har member ki payment history se 4 numbers banate hain:

| Feature | Matlab | Example |
|---|---|---|
| `lateRate` | Kitne % mahine late pay kiya | 2 mein se 1 late → 0.5 |
| `avgDaysLate` | Average kitne din late (÷30) | 15 din → 0.5 |
| `partialRate` | Kitne % mahine sirf kuch hissa diya | 0.25 |
| `hasWon` | Committee jeet chuka hai? | haan = 1, nahi = 0 |

`hasWon` kyun? Asal zindagi mein jo member paisa le chuka hota hai, wo aksar baad mein dheela ho jata hai. Model ne bhi ye seekha (weight positive hai).

Sirf wo mahine use hote hain jinki **due date guzar chuki** — model future ko "dekh" nahi sakta.

## 3. Logistic Regression (Supervised Learning)
1. Har feature ka ek **weight** hota hai: `score = b + w1·x1 + w2·x2 + w3·x3 + w4·x4`
2. **Sigmoid** function score ko 0 se 1 ke beech probability bana deta hai: `p = 1 / (1 + e^(-score))`
3. **Training (Gradient Descent):** shuru mein sab weights 0. Har round mein model apni ghalti dekhta hai (`p − asli jawab`) aur har weight ko thora sa us taraf hilata hai jis se ghalti kam ho. 1500 rounds.
4. **Feature scaling:** har feature ko `(x − mean) / std` se same scale par laate hain taake koi ek feature sirf bare number ki wajah se haavi na ho.
5. Result: `p ≥ 60%` → High, `30–60%` → Medium, `< 30%` → Low.
6. **Explainability:** har member ke liye dikhate hain ke kaun sa feature risk sab se zyada barha raha hai (weight × feature value).

## 4. Training data — honest baat
Hamari committee mein sirf 17 members aur 2 mahine ka data hai — model train karne ke liye bohat kam. Is liye **600 simulated (synthetic) members** banaye (reliable / average / risky habits + jeetne ke baad late hone ka pattern).
- **80%** (480) se training, **20%** (120) par testing — jo model ne kabhi nahi dekhe.
- Jab asli data kaafi ho jaye, wahi code asli data par train ho sakta hai.

## 5. Model kitna acha hai?
| Metric | Value | Matlab |
|---|---|---|
| Accuracy | ~73% | 100 mein se 73 andaze sahi |
| Baseline | ~64% | Agar hamesha "on time" guess karein |
| Precision | ~66% | Jinhe "late" kaha, un mein se kitne waqai late |
| Recall | ~53% | Jo waqai late huay, un mein se kitne pakre |

Model baseline se behtar hai. 100% nahi ho sakta kyunke insaan ka behaviour random bhi hota hai — is liye app mein likha hai "ye sirf andaza hai".

## 6. K-Means Clustering (Unsupervised Learning)
Yahan koi "sahi jawab" nahi diya jata. Algorithm khud milte julte members ko group karta hai:
1. 3 starting centres chuno (k-means++: ek doosre se door)
2. Har member ko sab se qareebi centre ke group mein daalo
3. Har centre ko apne group ke average par le jao
4. Jab tak groups badalna band na ho, 2–3 repeat karo

Groups ka naam unke average late rate se: **On-time payers / Sometimes late / Often late**.

## 7. Chatbot (AI — Large Language Model)
- Google **Gemini** (LLM) use hota hai, server se API ke zariye.
- Har sawal ke saath app khud ek **"fact sheet"** banati hai (is mahine kis ne pay kiya, winners, collection, ML risk). Bot ko hukm hai ke **sirf in facts se** jawab de — is technique ko **grounding** kehte hain (AI apni taraf se baatein na banaye).
- **Privacy:** sirf slot letters jaate hain, naam/phone nahi.
- **Safety:** bot sirf parh sakta hai; payments ya winners change nahi kar sakta.
- **Fallback:** key na ho ya internet masla ho to simple keyword bot jawab deta hai — app kabhi nahi tootti.

## 8. Tawk.to kyun nahi?
Tawk.to ek live-chat widget hai: us ka bot hamare database ka data nahi parh sakta aur us ka AI paid hai. Hamara chatbot app ke andar bana hai aur live committee data se jawab deta hai.

## 9. Mumkin sawal
- **"Library kyun use nahi ki?"** → Seekhne ke liye algorithms khud likhe; har line samjha sakta hoon.
- **"Accuracy 100% kyun nahi?"** → Labels mein randomness hai; overfitting se bachna zaroori hai; isi liye test set alag rakha.
- **"Model ghalat ho to?"** → Sirf reminder jaldi bhejne ke liye use hota hai; koi faisla (winner, paisa) model nahi karta.

## 10. Committee Assistant ka "offline brain" (v3.1) — rule-based NLP
Gemini key ke bagair bhi bot kaafi sawalon ke jawab deta hai (`src/lib/ai/faq-bot.ts`):
1. **Normalisation:** sawal ko lower case karna, punctuation hatana.
2. **Intent detection:** keywords se pehchanna ke sawal kis baare mein hai — agli BC, BC kab milti hai, payment due date, kisi slot ka status, kisi mahine ka winner, kaun jeet chuka / kaun baqi, rules, reserve, risk.
3. **Entity extraction:** sawal mein se cheezein nikalna — slot letter ("Slot E", "E ka"), mahina ("January", "month 5").
4. **Answer generation:** committee ke data se jawab banana.

**Do audiences, ek engine:**
- **Admin:** sab kuch — kis ne pay kiya, collection, ML risk, pehle se nikle hue future winners.
- **Public page:** sirf wohi jo public page par pehle se hai. Kis ne pay kiya nahi batata (sirf "17 / 17"), risk nahi batata, aur jo winner pehle draw ho chuka ho us ka naam us mahine ki 1 tareekh se pehle **nahi** batata. Public bot browser mein hi chalta hai — koi server call nahi, is liye koi data leak ya API kharcha nahi.

Tests: `tests/faq-bot.test.ts` (privacy rules bhi test hoti hain).
