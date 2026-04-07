# AI Professor Setup Guide (OpenRouter API)

## 🎓 How to Enable AI-Powered Hints with OpenRouter

Your flashcard app uses **OpenRouter** with the **Minimax-m2.7** model for AI-powered hints and chat!

### Step 1: Get an OpenRouter API Key

1. Go to [openrouter.ai](https://openrouter.ai/)
2. Sign up or log in
3. Navigate to **Keys** section
4. Click **"Create Key"**
5. Copy the key (starts with `sk-or-v1-...`)

### Step 2: Add Your API Key

1. Open the `.env` file in your project root
2. Add your API key and model:
   ```
   VITE_OPENROUTER_API_KEY=sk-or-v1-your-actual-key-here
   VITE_OPENROUTER_MODEL=minimax/minimax-m2.7
   ```
3. Save the file
4. **Restart your dev server** (stop and run `npm run dev` again)

### Step 3: Test It Out!

1. Load some flashcards
2. Click on a **wrong answer** (a, b, c, d, or e)
3. Watch the AI Professor modal appear with a helpful hint!
4. Click **"Ask AI"** button to open chat and ask questions about the flashcard

## 💡 How It Works

- **Smart Hints**: When you select a wrong answer, the AI generates a contextual hint
- **Flashcard Chat**: Ask questions about the specific flashcard you're studying
- **Context-Aware**: The AI has full context of the question, answer, and explanation
- **Model**: Now using `minimax/minimax-m2.7` via OpenRouter.

## 💰 Cost Estimate

Costs vary by model on OpenRouter, but Minimax-m2.7 is highly efficient:
- ~$0.0001-0.0005 per hint
- ~$0.0005-0.001 per chat message
- For 50 flashcards with occasional mistakes: **<$0.05 per study session**

## 🔒 Security Note

- Your API key is stored in `.env` which is **not committed to git**
- The key is used for client-side requests; for production, use a backend proxy.

## ❓ Troubleshooting

**Hints not appearing?**
- Check that your API key is correctly set in `.env`
- Make sure it starts with `sk-or-v1-`
- Restart the dev server after adding the key
- Check browser console for errors

**"AI Professor unavailable" message?**
- Your API key might be invalid or missing
- Check that `.env` file exists and has the correct format

---

Enjoy studying with your AI Professor powered by OpenRouter! 🚀
