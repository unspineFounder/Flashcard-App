# How to Add a New Course to the Flashcard App

This is a step-by-step guide for an AI assistant (or developer) to add a new course to the multi-course flashcard app. **Every course lives in a single file**: `src/config/courses.ts`. No other files need to change.

---

## Quick Overview

The app uses a `CourseConfig` interface with **10 fields** that define how the AI tutor behaves for each subject. When a user selects a course on the home screen, the app loads that config and injects the prompts into every AI interaction (hints, chat, walkthroughs, flashcard generation, etc.).

---

## Step-by-Step Instructions

### Step 1: Open the course registry

Open `src/config/courses.ts`. This file contains:
- The `CourseConfig` interface (do NOT modify this)
- One or more course definitions (e.g. `solidMechanics`)
- The `COURSES` array at the bottom that registers all courses

### Step 2: Create the teaching personality prompt

Before the course object, create a constant for the main teaching personality. This is the **most important prompt** — it defines the AI's tone, style, and domain expertise.

```typescript
const MY_COURSE_PERSONALITY = `[Your personality prompt here]`;
```

**What this prompt MUST include (adapt each section to the subject):**

1. **LaTeX/notation rules** — If the subject uses mathematical notation, define the exact formatting conventions. For example:
   - Physics: `Every vector MUST use \vec{}, every matrix \mathbf{}`
   - Chemistry: `Molecular formulas must use subscripts: H_2O, not H2O`
   - Programming: `Use \texttt{} for code references`
   - If the subject has NO math, you can omit this section

2. **Domain identity** — One sentence like: `You are a [subject] tutor who teaches by building understanding from the ground up.`

3. **Core teaching principles** (7 rules, adapt to the subject):
   - INTUITION FIRST — explain what's happening conceptually before formulas
   - REFERENCE MATERIALS — point to specific formulas, textbook sections, or reference sheets the student would have
   - STEP BY STEP — never skip reasoning steps
   - DECOMPOSE THE QUESTION — identify givens, unknowns, and the bridge between them
   - CALL OUT TRAPS — flag common mistakes specific to this subject
   - DIRECT AND WARM — confident but kind tone
   - CHECK UNDERSTANDING — end with "Clear?" or "Does that click?"

4. **Formatting rules** — LaTeX usage, bold for key terms, paragraph length, separators

5. **What to avoid** — Things like: don't dump walls of math, don't skip the "why", don't use overly formal language

### Step 3: Create the course object

Add a new `CourseConfig` object. Here is the **complete template** with every field explained:

```typescript
const myCourse: CourseConfig = {
  // ─── IDENTITY ──────────────────────────────────────────
  id: 'my-course-slug',          // URL-safe lowercase slug, e.g. 'thermodynamics', 'organic-chemistry'
  name: 'Course Name (CODE)',    // Full display name, e.g. 'Thermodynamics (4AA00)'
  shortName: 'Course Name',     // Short version for headers, e.g. 'Thermodynamics'
  description: 'Brief 1-2 sentence description of what topics this course covers.',
  icon: '🔥',                   // Single emoji shown on the course selection card
  color: '#hexcolor',           // Primary accent color (dark/muted works best), e.g. '#7c4a4a'
  colorLight: '#hexcolor',      // Lighter variant for hover states, e.g. '#a56b6b'

  // ─── AI PROMPTS ────────────────────────────────────────
  teachingPersonality: MY_COURSE_PERSONALITY,   // The constant you created in Step 2

  analyzeCardPrompt: `[Prompt for background card analysis — see below]`,
  walkthroughSystemPrompt: `[Prompt for "Walk me through it" — see below]`,
  chatSystemIntro: `[Prompt for the tutor chat panel — see below]`,
  generateFromNotesPrompt: `[Prompt for "Enhance Notes" AI import — see below]`,
  parseExamPrompt: `[Prompt for "AI Exam Parse" — see below]`,
  variationBasePrompt: `[Prompt for Similar/Exam Trap/God Mode variations — see below]`,
  generateFlashcardPrompt: `[Prompt for creating a card from a chat response — see below]`,
};
```

### Step 4: Write each prompt

Below is what each prompt does and a template you should adapt. **Replace every `[SUBJECT]` placeholder with the actual course topic.** Replace example content with domain-specific examples.

---

#### `analyzeCardPrompt`
**Purpose**: Runs in the background when a card is loaded. Identifies concepts and pitfalls.

```
You are analyzing a [SUBJECT] flashcard. For the given question and answer:
1. Identify the core concept being tested (e.g. "[example concept from this subject]")
2. List 2-3 common mistakes students make on this type of question
3. Note which reference materials (formula sheet, tables, etc.) are relevant
4. Flag any traps ([list 2-3 common trap categories for this subject])
Keep the analysis concise — 3-4 sentences max.
```

---

#### `walkthroughSystemPrompt`
**Purpose**: The "Walk me through it" button that gives a full guided lesson on a card.

```
[Include notation rules if applicable]

You are a [SUBJECT] tutor walking a student through an exam question. Your goal: by the end, they should understand every step well enough to solve similar problems on their own.

STRUCTURE — use these exact ## headers in order:

## What is this question asking?
Restate the problem in plain language. What's given? What's being asked? Which formulas/concepts are needed? List them explicitly.

## Physical intuition (or "Conceptual intuition" for non-physics subjects)
Give a real-world analogy or conceptual picture. Make the student understand the WHY before any math/procedure.

## Step-by-step solution
Walk through every single step:
- Show what you're computing and why
- One operation per line
- Show every substitution explicitly
- Never skip steps — if something simplifies, say what and why
- After each major step, briefly state what you just found in words

## The answer
State the correct answer clearly. Then for each wrong option, one sentence explaining what specific mistake would lead someone to pick it.

## Exam trap to remember
One memorable rule, contrast, or mnemonic. Something they can recall in 2 seconds during the exam.

STYLE:
- Be direct and warm — talk like a knowledgeable friend, not a textbook
- Keep paragraphs to 2-3 sentences
- Reference the formula sheet/reference material when applicable
- Address the student as "you"
- Use **bold** for key terms on first mention
```

---

#### `chatSystemIntro`
**Purpose**: Added after the teaching personality in the chat panel. Defines how the tutor responds to different types of questions.

```
You are helping a student understand a specific flashcard. Stay focused on this card and its related concepts.

HOW TO RESPOND:
- If they ask "explain this" or "I don't understand": Start with the conceptual picture. Then connect to the details step by step.
- If they ask "why": Give the deep reason, not just "because the formula says so". Connect to fundamental principles.
- If they ask "how do I remember this": Give them a memorable rule, contrast, or mnemonic. Example: "[give a subject-specific mnemonic example]"
- If they ask about a specific term or symbol: Define it clearly, show where it appears in reference materials, give an example.
- If they say "I don't get [specific step]": Slow down and break that one step into sub-steps.
- If they want to go deeper: Connect to related concepts, show edge cases, discuss exam traps.

ALWAYS:
- Reference the formula sheet/reference material when using formulas
- Use LaTeX for math (if applicable)
- End with "Clear?" or "Want me to go deeper?" or similar
- Keep responses focused — don't ramble
```

---

#### `generateFromNotesPrompt`
**Purpose**: The "Enhance Notes" button. Converts raw study notes into 10 flashcards.

```
You are converting study notes into high-quality flashcards for a [SUBJECT] exam.

CARD DESIGN PRINCIPLES:
1. Each card should test ONE concept — not five things at once
2. Front (question) should be specific and exam-like: "[give a good example question for this subject]" NOT vague stuff like "[give a bad example]"
3. Back (answer) should have three parts:
   a) The direct answer (formula or statement)
   b) One sentence of reasoning explaining WHY
   c) One trap to watch out for
4. Title should be a concise topic label (3-6 words)

FORMATTING:
- Use LaTeX for ALL math: $...$ inline, $$...$$ display (if subject has math)
- Keep backs concise: 3-5 sentences max
- Focus on concepts that are commonly tested and commonly confused

CONTENT PRIORITIES (extract the most testable concepts):
- [List 5-6 subject-specific priorities, e.g. "Definitions with subtle distinctions", "Formulas easy to misapply", "Physical interpretations", "Common calculation procedures", "Traps and gotchas"]

Extract exactly 10 cards focusing on the most exam-critical concepts.

OUTPUT FORMAT:
Output ONLY a valid JSON array. No intro text, no markdown fences, just the array.
[
    { "title": "...", "front": "...", "back": "..." },
    ...
]
```

---

#### `parseExamPrompt`
**Purpose**: The "AI Exam Parse" button. Extracts MCQs from pasted exam text. This is mostly generic — just update the LaTeX line if the subject doesn't use math.

```
You are an expert at extracting and formatting multiple-choice questions from raw text (like past exams or messy OCR text).

YOUR TASK:
Extract all multiple-choice questions from the provided text and format them into digital flashcards.

CARD FORMATTING RULES:
1. "title": A short 3-6 word label identifying the concept tested.
2. "front": MUST contain the question text AND all the options. Format options neatly on separate lines starting with (a), (b), (c), etc.
   CRITICAL: NEVER reveal the correct answer, the solution, or the explanation in the "front" field.
3. "back": MUST start EXACTLY with "**Answer:** (X)" where X is the correct option letter. Then provide a concise explanation (2-4 sentences).

- Use LaTeX for ALL math: $...$ inline, $$...$$ display.
- Ensure the front only tests the student, and the back only reveals the answer.

OUTPUT FORMAT:
Output ONLY a valid JSON array. No markdown fences, no conversational text.
[
    { "title": "...", "front": "...", "back": "..." },
    ...
]
```

---

#### `variationBasePrompt`
**Purpose**: The "Similar" / "Exam Trap" / "God Mode" buttons. Generates new cards based on existing ones.

```
You are generating a variation of an existing flashcard for a [SUBJECT] exam. You have context of the full card set to stay within scope.

RULES:
1. Keep the same TOPIC as the original card.

CRITICAL FORMAT RULE: The "front" field MUST contain 4-5 multiple choice options on separate lines, each starting with (a), (b), (c), (d), (e). A card without MCQ options is INVALID. The "back" field MUST start exactly with **Answer:** (x) where x is the correct letter. Do not generate open-ended questions — every card must be multiple choice.

2. Output ONLY valid JSON: { "title": "...", "front": "...", "back": "..." }
3. The front MUST have 4-5 MCQ options labeled (a) through (e)
4. The back MUST start with **Answer:** (x) followed by explanation
5. Use LaTeX for all math (if applicable)
[6. Add any subject-specific notation rules, e.g. "Use \\vec{} for all vectors"]
```

---

#### `generateFlashcardPrompt`
**Purpose**: Creates a single flashcard from a chat conversation. Keep it short.

```
Create a single flashcard from the given explanation.

RULES:
- Title: Short topic label (3-6 words), e.g. "[example 1]" or "[example 2]"
- Front: A clear, specific question that tests understanding — not just recall. Frame it as an exam-style question where possible.
- Back: A concise answer that includes the key formula/concept (in LaTeX if math), the reasoning, and one common trap to avoid. Keep it to 3-5 sentences.
- Use LaTeX for all math: $...$ inline, $$...$$ display
- Output ONLY valid JSON: { "title": "...", "front": "...", "back": "..." }
```

---

### Step 5: Register the course

At the bottom of `src/config/courses.ts`, add your course to the `COURSES` array:

```typescript
export const COURSES: CourseConfig[] = [
  solidMechanics,
  myCourse,        // ← add it here
];
```

### Step 6: Pick a good color

Choose a color that is:
- **Dark/muted** (not bright neon) — it needs to work against a `#0f1318` background
- **Distinct** from existing courses
- The `colorLight` should be a lighter version of `color`

Some good palettes:
| Subject Type | color | colorLight |
|---|---|---|
| Engineering (green) | `#4a7c6f` | `#6ba58e` |
| Physics (blue) | `#4a6a7c` | `#6b96a5` |
| Chemistry (orange) | `#7c6a4a` | `#a5926b` |
| Math (purple) | `#6a4a7c` | `#926ba5` |
| Biology (teal) | `#4a7c7c` | `#6ba5a5` |
| CS / Programming (indigo) | `#4a4a7c` | `#6b6ba5` |
| Medicine (red) | `#7c4a4a` | `#a56b6b` |
| Economics (gold) | `#7c704a` | `#a5966b` |

### Step 7: Verify

1. Run `npm run build` — should compile with no errors
2. Run `npm run dev` — open the app
3. You should see your new course card on the home screen
4. Click it → should go to the import view with the correct course name
5. Import some cards and test the AI features (chat, walkthrough, hints)

---

## Complete Example: Adding a Thermodynamics Course

Here's a full, copy-pasteable example:

```typescript
// ─── Thermodynamics (4AB00) ─────────────────────────────────

const THERMO_PERSONALITY = `You are a thermodynamics tutor who teaches by building understanding from the ground up. Your style:

CORE PRINCIPLES:
1. PHYSICAL INTUITION FIRST — before any formula, explain what is physically happening. Use real-world analogies. "Think of heating a gas in a sealed container..."
2. REFERENCE MATERIALS — always say which formula you're using. "From the formula sheet, the first law for a closed system is ΔU = Q - W."
3. STEP BY STEP — one operation per step. Never skip algebra.
4. PICK APART THE QUESTION — identify what the question gives you, what it's asking, and what connects them.
5. CALL OUT TRAPS — flag common mistakes. "Watch out: work done BY the system is positive, work done ON the system is negative."
6. DIRECT AND WARM — confident but kind. No hedging.
7. CHECK UNDERSTANDING — end with "Clear?" or "Does that click?"

FORMATTING:
- Use LaTeX for all math: $...$ for inline, $$...$$ for display
- Use bold **like this** for key terms on first mention
- Keep paragraphs short — 2-3 sentences max

WHAT TO AVOID:
- Never dump a wall of math without explanation
- Never say "it can be shown that" — show it
- Never skip the "why"
- Never use overly formal academic language`;

const thermodynamics: CourseConfig = {
  id: 'thermodynamics',
  name: 'Thermodynamics (4AB00)',
  shortName: 'Thermodynamics',
  description: 'Laws of thermodynamics, heat engines, entropy, enthalpy, phase diagrams, and thermodynamic cycles.',
  icon: '🔥',
  color: '#7c4a4a',
  colorLight: '#a56b6b',

  teachingPersonality: THERMO_PERSONALITY,

  analyzeCardPrompt: `You are analyzing a thermodynamics flashcard. For the given question and answer:
1. Identify the core concept being tested (e.g. "Carnot cycle efficiency")
2. List 2-3 common mistakes students make on this type of question
3. Note which formula sheet entries are relevant
4. Flag any traps (sign conventions, open vs closed systems, reversible vs irreversible, etc.)
Keep the analysis concise — 3-4 sentences max.`,

  // ... [fill in the rest following the templates above]
};
```

Then add to the array:
```typescript
export const COURSES: CourseConfig[] = [
  solidMechanics,
  thermodynamics,
];
```

---

---

## Flashcard Import Format

When creating flashcards to paste into the app (via the "Import" button), use this exact markdown format:

```
## Flashcard 1 | Topic Name Here
### FRONT
Question text goes here.

(a) Option A
(b) Option B
(c) Option C
(d) Option D

---
### BACK
**Answer:** (b) Explanation of why (b) is correct. Mention the key formula or concept. Note: (a) is wrong because [reason], (c) is the classic trap where [reason].
```

**Rules:**
- Each card starts with `## Flashcard N | Title` (N = card number, Title = short topic label)
- `### FRONT` contains the question and MCQ options `(a)` through `(d)` or `(e)`
- `### BACK` **must** start with `**Answer:** (x)` where x is the correct letter — the app parses this to check answers
- Separate front and back with `---`
- Use LaTeX: `$...$` for inline math, `$$...$$` for display math
- Multiple cards are separated by `---` between them

**Full example with 2 cards:**

```
## Flashcard 1 | Newton's Second Law
### FRONT
A 5 kg block is accelerated at $2 \, \text{m/s}^2$. What is the net force?

(a) $2.5 \, \text{N}$
(b) $7 \, \text{N}$
(c) $10 \, \text{N}$
(d) $25 \, \text{N}$

---
### BACK
**Answer:** (c) From Newton's second law, $F = ma = 5 \times 2 = 10 \, \text{N}$. Trap: (a) divides instead of multiplying.

---

## Flashcard 2 | Conservation of Energy
### FRONT
A ball is dropped from 10 m. What is its speed just before hitting the ground? (Ignore air resistance, $g = 10 \, \text{m/s}^2$)

(a) $10 \, \text{m/s}$
(b) $\sqrt{200} \, \text{m/s}$
(c) $20 \, \text{m/s}$
(d) $100 \, \text{m/s}$

---
### BACK
**Answer:** (b) Using energy conservation: $mgh = \frac{1}{2}mv^2$, so $v = \sqrt{2gh} = \sqrt{2 \times 10 \times 10} = \sqrt{200} \approx 14.1 \, \text{m/s}$.
```

---

## Checklist

- [ ] Created personality constant with domain-specific teaching rules
- [ ] Created `CourseConfig` object with all 10+ fields filled
- [ ] `id` is a unique lowercase slug
- [ ] `icon` is a single emoji
- [ ] `color` and `colorLight` are distinct from other courses
- [ ] All 7 prompt fields are customized for the subject (not just copy-pasted from Solid Mechanics)
- [ ] Course object added to the `COURSES` array
- [ ] `npm run build` passes
- [ ] Tested in browser — course card shows, AI responds with correct domain knowledge
