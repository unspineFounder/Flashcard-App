import { type CourseConfig, getCourseById, getDefaultCourse } from '../config/courses';

interface Card {
    title: string;
    front: string;
    back: string;
}

interface HintRequest {
    question: string;
    options: string[];
    correctAnswer: string;
    userAnswer: string;
    explanation: string;
    attemptNumber: number;
}

export interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: number;
}

class AIProfessor {
    private apiKey: string | null = null;
    private model: string = 'minimax/minimax-m2.7';
    private analysisCache: Map<string, string> = new Map();
    private sessionUsage = { promptTokens: 0, completionTokens: 0, totalTokens: 0, callCount: 0 };
    private course: CourseConfig;

    constructor() {
        this.apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;
        const envModel = import.meta.env.VITE_OPENROUTER_MODEL;
        if (envModel) {
            this.model = envModel;
        }
        this.course = getDefaultCourse();
    }

    // ─── Course Management ───────────────────────────────────

    setCourse(courseId: string): boolean {
        const found = getCourseById(courseId);
        if (found) {
            this.course = found;
            this.analysisCache.clear();
            console.log(`[AIProfessor] Course set to: ${found.name}`);
            return true;
        }
        console.warn(`[AIProfessor] Course not found: ${courseId}`);
        return false;
    }

    getCurrentCourse(): CourseConfig {
        return this.course;
    }

    // ─── Core ────────────────────────────────────────────────

    isAvailable(): boolean {
        return this.apiKey !== null && this.apiKey !== '';
    }

    private async callOpenRouter(messages: any[], maxTokens?: number, stream?: boolean) {
        if (!this.apiKey) return null;

        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.apiKey}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': window.location.origin,
                'X-Title': `${this.course.shortName} Study App`
            },
            body: JSON.stringify({
                model: this.model,
                messages,
                max_tokens: maxTokens,
                stream: stream || false,
                stream_options: stream ? { include_usage: true } : undefined
            })
        });

        if (!response.ok) {
            const error = await response.text();
            console.error('OpenRouter Error:', error);
            throw new Error(`OpenRouter API error: ${response.status} ${error}`);
        }

        return response;
    }

    private trackUsage(data: any) {
        if (data.usage) {
            this.sessionUsage.promptTokens += data.usage.prompt_tokens || 0;
            this.sessionUsage.completionTokens += data.usage.completion_tokens || 0;
            this.sessionUsage.totalTokens += data.usage.total_tokens || 0;
            this.sessionUsage.callCount += 1;
            console.log(`[Tokens] Call #${this.sessionUsage.callCount}: ${data.usage.total_tokens} tokens | Session total: ${this.sessionUsage.totalTokens}`);
        }
    }

    // ─── Card Analysis ───────────────────────────────────────

    async analyzeCard(card: Card): Promise<string | null> {
        if (!this.isAvailable()) return null;

        const cacheKey = `${card.title}-${card.front.substring(0, 50)}`;
        if (this.analysisCache.has(cacheKey)) {
            return this.analysisCache.get(cacheKey)!;
        }

        try {
            const messages = [
                {
                    role: 'system',
                    content: this.course.analyzeCardPrompt
                },
                {
                    role: 'user',
                    content: `Question: ${card.front}\n\nAnswer: ${card.back}\n\nAnalyze the key concepts and common pitfalls.`
                }
            ];

            const response = await this.callOpenRouter(messages, 200);
            if (!response) return null;

            const data = await response.json();
            this.trackUsage(data);
            const content = data.choices[0].message.content || '';
            this.analysisCache.set(cacheKey, content);
            return content;
        } catch (error) {
            console.error('Error analyzing card:', error);
            return null;
        }
    }

    // ─── Hint Generation ─────────────────────────────────────

    private getHintStyle(attemptNumber: number): { description: string; maxTokens: number; instructions: string } {
        if (attemptNumber === 1) {
            return {
                description: 'gentle redirect — point them in the right direction',
                maxTokens: 150,
                instructions: `FIRST ATTEMPT — The "Nudge":
- Don't reveal the answer
- Point out what's wrong with their thinking in one sentence
- Give a concrete hint about what to focus on: which formula, which concept, which physical picture
- Keep it to 2-3 sentences
- Tone: supportive but direct`
            };
        } else if (attemptNumber === 2) {
            return {
                description: 'targeted help — explain the specific mistake',
                maxTokens: 250,
                instructions: `SECOND ATTEMPT — The "Here's Your Mistake":
- Identify their specific error and explain why it's wrong
- Walk them through the correct reasoning step by step
- Still don't give the final answer directly — but get them 90% there
- Use 3-5 sentences
- Tone: patient teacher who's zeroing in on the confusion`
            };
        } else {
            return {
                description: 'full walkthrough — teach the concept completely',
                maxTokens: 400,
                instructions: `THIRD+ ATTEMPT — The "Let Me Walk You Through It":
- Give the complete solution with full reasoning
- Start from the physical picture, then formulas, then calculation
- Show each step explicitly
- Give the correct answer
- End with the key takeaway they should remember
- Tone: "OK let's build this from scratch together"`
            };
        }
    }

    async generateHint(request: HintRequest): Promise<string> {
        if (!this.isAvailable()) {
            return this.getFallbackHint(request);
        }

        const hintStyle = this.getHintStyle(request.attemptNumber);

        try {
            const messages = [
                {
                    role: 'system',
                    content: `${this.course.teachingPersonality}

You are giving a hint to a student who picked the wrong answer on a multiple choice question. This is attempt #${request.attemptNumber}.

${hintStyle.instructions}

IMPORTANT: Your hint must be technically perfect. Reference the formula sheet where relevant. Use LaTeX for all math.`
                },
                {
                    role: 'user',
                    content: `Question: ${request.question}\n\nAvailable options:\n${request.options.map((opt, i) => `(${String.fromCharCode(97 + i)}) ${opt}`).join('\n')}\n\nStudent selected: ${request.userAnswer}\nCorrect answer: ${request.correctAnswer}\nFull explanation: ${request.explanation}\n\nThis is attempt #${request.attemptNumber}. Provide a ${hintStyle.description}.`
                }
            ];

            const response = await this.callOpenRouter(messages, hintStyle.maxTokens);
            if (!response) return this.getFallbackHint(request);

            const data = await response.json();
            this.trackUsage(data);
            return data.choices[0].message.content || this.getFallbackHint(request);
        } catch (error) {
            console.error('Error generating hint:', error);
            return this.getFallbackHint(request);
        }
    }

    // ─── Chat (Streaming) ────────────────────────────────────

    async chatStream(
        userMessage: string,
        card: Card,
        conversationHistory: Message[],
        onChunk: (text: string) => void
    ): Promise<string> {
        if (!this.isAvailable()) {
            const msg = "The AI chat feature requires an OpenRouter API key to be configured.";
            onChunk(msg);
            return msg;
        }

        try {
            const messages = [
                {
                    role: 'system',
                    content: `${this.course.teachingPersonality}

${this.course.chatSystemIntro}

CURRENT FLASHCARD:
Title: ${card.title}
Question: ${card.front}
Answer: ${card.back}`
                }
            ];

            // Add conversation history
            const recentHistory = conversationHistory.slice(-5);
            recentHistory.forEach(msg => {
                messages.push({
                    role: msg.role === 'user' ? 'user' : 'assistant',
                    content: msg.content
                });
            });

            messages.push({
                role: 'user',
                content: userMessage
            });

            const response = await this.callOpenRouter(messages, 800, true);
            if (!response || !response.body) return "Error connecting to AI service.";

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let fullText = '';
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    const trimmed = line.trim();
                    if (trimmed.startsWith('data: ')) {
                        const dataStr = trimmed.replace('data: ', '');
                        if (dataStr === '[DONE]') continue;

                        try {
                            const data = JSON.parse(dataStr);
                            this.trackUsage(data);

                            if (data.error) {
                                console.error('Stream error:', data.error);
                                const errMsg = "API Error: " + (data.error.message || "Unknown error");
                                fullText += (fullText ? '\n\n' : '') + errMsg;
                                onChunk(fullText);
                                break;
                            }
                            
                            const content = data.choices?.[0]?.delta?.content || '';
                            fullText += content;
                            onChunk(fullText);
                        } catch (e) {
                            console.error('JSON parse or extraction error:', e);
                            continue;
                        }
                    }
                }
            }

            return fullText || "I couldn't generate a response.";
        } catch (error) {
            console.error('Error in chat:', error);
            const errorMsg = "Error processing your question.";
            onChunk(errorMsg);
            return errorMsg;
        }
    }

    // ─── Walkthrough (Streaming) ─────────────────────────────

    async walkthroughStream(
        card: Card,
        onChunk: (text: string) => void
    ): Promise<string> {
        if (!this.isAvailable()) {
            const msg = "The Walkthrough feature requires an OpenRouter API key to be configured.";
            onChunk(msg);
            return msg;
        }

        try {
            const messages = [
                {
                    role: 'system',
                    content: this.course.walkthroughSystemPrompt
                },
                {
                    role: 'user',
                    content: `Please walk me through this flashcard:

Title: ${card.title}
Question: ${card.front}
Answer: ${card.back}`
                }
            ];

            const response = await this.callOpenRouter(messages, 5000, true);
            if (!response || !response.body) return "Error connecting to AI service.";

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let fullText = '';
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    const trimmed = line.trim();
                    if (trimmed.startsWith('data: ')) {
                        const dataStr = trimmed.replace('data: ', '');
                        if (dataStr === '[DONE]') continue;

                        try {
                            const data = JSON.parse(dataStr);
                            this.trackUsage(data);

                            if (data.error) {
                                console.error('Stream error:', data.error);
                                const errMsg = "API Error: " + (data.error.message || "Unknown error");
                                fullText += (fullText ? '\n\n' : '') + errMsg;
                                onChunk(fullText);
                                break;
                            }

                            const content = data.choices?.[0]?.delta?.content || '';
                            fullText += content;
                            onChunk(fullText);
                        } catch (e) {
                            console.error('JSON parse or extraction error:', e);
                            continue;
                        }
                    }
                }
            }

            return fullText || "I couldn't generate a walkthrough.";
        } catch (error) {
            console.error('Error in walkthrough:', error);
            const errorMsg = "Error processing your request.";
            onChunk(errorMsg);
            return errorMsg;
        }
    }

    // ─── Fallback Hints ──────────────────────────────────────

    private getFallbackHint(request: HintRequest): string {
        const attemptNumber = request.attemptNumber || 1;

        if (attemptNumber === 1) {
            return `Not quite. Re-read the question carefully — what exactly is it asking for? Check which formula from the formula sheet applies here.`;
        } else if (attemptNumber === 2) {
            return `Still not right. Your answer was "${request.userAnswer}" but think about why that doesn't work. The correct approach uses a different concept. Look at the explanation on the back of this card for guidance.`;
        } else {
            return `The correct answer is: ${request.correctAnswer}\n\nExplanation: ${request.explanation}\n\nMake sure you understand each step before moving on.`;
        }
    }

    // ─── Flashcard Generation ────────────────────────────────

    async generateFlashcard(content: string): Promise<{ title: string; front: string; back: string } | null> {
        if (!this.isAvailable()) return null;

        try {
            const messages = [
                {
                    role: 'system',
                    content: this.course.generateFlashcardPrompt
                },
                {
                    role: 'user',
                    content: `Create a flashcard from this explanation:\n\n${content}`
                }
            ];

            const response = await this.callOpenRouter(messages, 400);
            if (!response) return null;

            const data = await response.json();
            this.trackUsage(data);
            const textContent = data.choices[0].message.content || '';
            const jsonMatch = textContent.match(/\{[\s\S]*\}/);
            if (jsonMatch) return JSON.parse(jsonMatch[0]);

            return null;
        } catch (error) {
            console.error('Error generating flashcard:', error);
            return null;
        }
    }

    // ─── Generate from Notes ─────────────────────────────────

    async generateFlashcardsFromMD(markdown: string): Promise<{ title: string; front: string; back: string }[] | null> {
        if (!this.isAvailable()) return null;

        try {
            const messages = [
                {
                    role: 'system',
                    content: this.course.generateFromNotesPrompt
                },
                {
                    role: 'user',
                    content: `Convert these notes into 10 high-quality flashcards:\n\n${markdown}`
                }
            ];

            const response = await this.callOpenRouter(messages, 4000);
            if (!response) return null;

            const data = await response.json();
            this.trackUsage(data);
            const rawText = data.choices[0].message.content || '';
            console.log('[AIProfessor] Raw response length:', rawText.length);

            const startIdx = rawText.indexOf('[');
            if (startIdx === -1) {
                console.error('[AIProfessor] No JSON start found.');
                return null;
            }

            const draftText = rawText.substring(startIdx);

            // Collect all potential object closures for recovery
            const closures: number[] = [];
            let pos = draftText.indexOf('}');
            while (pos !== -1) {
                closures.push(pos);
                pos = draftText.indexOf('}', pos + 1);
            }

            // Try parsing the full response first
            try {
                return JSON.parse(draftText);
            } catch (e) {
                // Fall back to recovery: find the last valid JSON state
                for (let i = closures.length - 1; i >= 0; i--) {
                    const potentialJson = draftText.substring(0, closures[i] + 1) + ']';
                    try {
                        const parsed = JSON.parse(potentialJson);
                        console.log(`[AIProfessor] Recovered ${parsed.length} cards from state ${i}`);
                        return parsed;
                    } catch (e2) {
                        const commaCleaned = draftText.substring(0, closures[i] + 1).replace(/,\s*$/, '') + ']';
                        try {
                            const parsed = JSON.parse(commaCleaned);
                            console.log(`[AIProfessor] Recovered ${parsed.length} cards with comma cleanup`);
                            return parsed;
                        } catch (e3) { }
                    }
                }
            }

            console.error('[AIProfessor] Failed to parse or repair JSON.');
            return null;
        } catch (error) {
            console.error('Error in generateFlashcardsFromMD:', error);
            return null;
        }
    }

    // ─── Exam Parsing ────────────────────────────────────────

    async parseExamIntoCards(markdown: string): Promise<{ title: string; front: string; back: string }[] | null> {
        if (!this.isAvailable()) return null;

        try {
            const messages = [
                {
                    role: 'system',
                    content: this.course.parseExamPrompt
                },
                {
                    role: 'user',
                    content: `Parse the following text into multiple-choice flashcards:\n\n${markdown}`
                }
            ];

            const response = await this.callOpenRouter(messages, 4000);
            if (!response) return null;

            const data = await response.json();
            this.trackUsage(data);
            const rawText = data.choices[0].message.content || '';
            console.log('[AIProfessor] parseExam Raw response length:', rawText.length);

            const startIdx = rawText.indexOf('[');
            if (startIdx === -1) {
                console.error('[AIProfessor] No JSON start found in parseExam.');
                return null;
            }

            const draftText = rawText.substring(startIdx);

            const closures: number[] = [];
            let pos = draftText.indexOf('}');
            while (pos !== -1) {
                closures.push(pos);
                pos = draftText.indexOf('}', pos + 1);
            }

            try {
                return JSON.parse(draftText);
            } catch (e) {
                for (let i = closures.length - 1; i >= 0; i--) {
                    const potentialJson = draftText.substring(0, closures[i] + 1) + ']';
                    try {
                        const parsed = JSON.parse(potentialJson);
                        console.log(`[AIProfessor] Recovered ${parsed.length} exam cards from state ${i}`);
                        return parsed;
                    } catch (e2) {
                        const commaCleaned = draftText.substring(0, closures[i] + 1).replace(/,\s*$/, '') + ']';
                        try {
                            const parsed = JSON.parse(commaCleaned);
                            return parsed;
                        } catch (e3) { }
                    }
                }
            }

            console.error('[AIProfessor] Failed to parse or repair JSON in parseExam.');
            return null;
        } catch (error) {
            console.error('Error in parseExamIntoCards:', error);
            return null;
        }
    }

    // ─── Variation Generation ────────────────────────────────

    async generateVariation(card: Card, allCards: Card[], mode: 'similar' | 'examtrap' | 'godmode' = 'similar'): Promise<{ title: string; front: string; back: string } | null> {
        if (!this.isAvailable()) return null;

        const modeInstructions: Record<string, string> = {
            similar: `Generate a variation at the SAME difficulty level. Change the numbers, angle, or geometry but keep the same concept and complexity. The student should feel "I know how to do this type" — it's practice, not escalation.`,

            examtrap: `Generate a variation designed to TRICK the student with a common exam mistake. The correct answer should be the one students typically DON'T pick. Include at least one option that represents the classic trap for this topic. Make the trap option look very tempting — it should be the "obvious" wrong answer.`,

            godmode: `Generate a SIGNIFICANTLY harder version that combines 2-3 concepts from the deck. The question should require multiple steps and take 3-5 minutes to solve. Include numerical values that require actual calculation.`
        };

        const maxTokensByMode: Record<string, number> = { similar: 600, examtrap: 700, godmode: 800 };

        try {
            const messages = [
                {
                    role: 'system',
                    content: `${this.course.variationBasePrompt}

MODE INSTRUCTIONS:
${modeInstructions[mode]}`
                },
                {
                    role: 'user',
                    content: `Current card:
Title: ${card.title}
Question: ${card.front}
Answer: ${card.back}

All topics in this deck: ${allCards.map(c => c.title).join(', ')}

Generate a variation that stays within the scope of this deck.`
                }
            ];

            const response = await this.callOpenRouter(messages, maxTokensByMode[mode] || 600);
            if (!response) return null;

            const data = await response.json();
            this.trackUsage(data);
            const textContent = data.choices[0].message.content || '';
            const jsonMatch = textContent.match(/\{[\s\S]*\}/);
            if (jsonMatch) return JSON.parse(jsonMatch[0]);

            return null;
        } catch (error) {
            console.error('Error generating variation:', error);
            return null;
        }
    }

    // ─── Usage Stats ─────────────────────────────────────────

    getSessionUsage() {
        return { ...this.sessionUsage };
    }

    clearCache(): void {
        this.analysisCache.clear();
    }
}

export const aiProfessor = new AIProfessor();