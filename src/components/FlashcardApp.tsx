import { useState, useEffect, useRef } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { fixLatex } from '../utils/fixVectorNotation';
import { aiProfessor, type Message } from '../services/aiProfessor';
import { portfolioManager } from '../services/portfolioManager';
import type { PortfolioMetadata, Card as PortfolioCard, Difficulty as PortfolioDifficulty } from '../types/portfolioTypes';
import ProfessorHint from './ProfessorHint';
import ChatPanel from './ChatPanel';
import PortfolioSidebar from './PortfolioSidebar';
import SavePortfolioModal from './SavePortfolioModal';
import CreateFlashcardModal from './CreateFlashcardModal';
import { WalkthroughPanel } from './WalkthroughPanel';
import { COURSES, getCourseById } from '../config/courses';

interface Card {
  title: string;
  front: string;
  back: string;
}

type Difficulty = 'hard' | 'medium' | 'easy';

const DIFFICULTY_INTERVALS: Record<Difficulty, number> = {
  hard: 3,
  medium: 8,
  easy: 15,
};

function shuffleArray<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

interface MathBlock {
  type: 'display' | 'inline';
  latex: string;
}

function extractMathBlocks(md: string): { text: string; blocks: MathBlock[] } {
  const blocks: MathBlock[] = [];
  let idx = 0;
  const placeholder = (): string => `{{MATH_${idx++}}}`;

  let text = md.replace(/\$\$([\s\S]*?)\$\$/g, (_match, latex: string) => {
    blocks.push({ type: 'display', latex: latex.trim() });
    return placeholder();
  });
  text = text.replace(/\$([^$]+)\$/g, (_match, latex: string) => {
    blocks.push({ type: 'inline', latex: latex.trim() });
    return placeholder();
  });
  return { text, blocks };
}

function renderMathBlocks(blocks: MathBlock[]): Map<string, string> {
  const map = new Map<string, string>();
  blocks.forEach((b, i) => {
    const key = `{{MATH_${i}}}`;
    try {
      const fixed = fixLatex(b.latex);
      console.log('[fixLatex] Card Math:', b.latex, '->', fixed);
      const html = katex.renderToString(fixed, {
        displayMode: b.type === 'display',
        throwOnError: false,
        strict: false,
      });
      const wrapped =
        b.type === 'display'
          ? `<div class="math-display">${html}</div>`
          : `<span class="math-inline">${html}</span>`;
      map.set(key, wrapped);
    } catch {
      const fallback =
        b.type === 'display'
          ? `<div class="math-display math-fallback">${escapeHtml(b.latex)}</div>`
          : `<span class="math-inline math-fallback">${escapeHtml(b.latex)}</span>`;
      map.set(key, fallback);
    }
  });
  return map;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Extract correct answer from back card — robust fuzzy parser for AI-generated content
const extractCorrectAnswer = (backText: string): string | null => {
  if (!backText) return null;

  // Strip markdown bold/italic so formatting can't hide the letter
  const cleaned = backText.replace(/\*\*/g, '').replace(/\*/g, '').replace(/_/g, '');

  // Strategy 1 — tight: "Answer:" / "Correct Answer:" immediately followed by the letter
  //   e.g. "Answer: (a)", "Correct Answer: b)", "Answer: a"
  const tight = cleaned.match(/(?:Correct\s+)?Answer\s*:\s*\(?([a-h])[\).]?/i);
  if (tight) {
    console.log('[extractCorrectAnswer] Tight match:', tight[0], '→', tight[1]);
    return tight[1].toLowerCase();
  }

  // Strategy 2 — loose: anchor word present, letter appears somewhere after it
  //   e.g. "Answer: The correct choice is (a)", "Correct answer is b"
  const loose = cleaned.match(/(?:Correct\s+)?Answer[\s:]+[\s\S]{0,60}\(?([a-h])\)?/i);
  if (loose) {
    console.log('[extractCorrectAnswer] Loose match:', loose[0], '→', loose[1]);
    return loose[1].toLowerCase();
  }

  // Strategy 3 — "correct" keyword near a parenthesised letter anywhere in the text
  //   e.g. "The correct option is (c)."
  const correctKw = cleaned.match(/correct[\s\w]{0,30}\(([a-h])\)/i);
  if (correctKw) {
    console.log('[extractCorrectAnswer] Keyword match:', correctKw[0], '→', correctKw[1]);
    return correctKw[1].toLowerCase();
  }

  // Strategy 4 — standalone "(x)" on the very first non-empty line (some AI just outputs "(a)")
  const firstLine = cleaned.split(/[\r\n]+/).map(l => l.trim()).find(l => l.length > 0);
  if (firstLine) {
    const solo = firstLine.match(/^\(?([a-h])\)?\.?$/i);
    if (solo) {
      console.log('[extractCorrectAnswer] Solo-letter match:', solo[0], '→', solo[1]);
      return solo[1].toLowerCase();
    }
  }

  console.warn('[extractCorrectAnswer] No match found in back text:', backText.slice(0, 120));
  return null;
};

const mdToHtml = (md: string | undefined, isClickable: boolean = false): string => {
  if (!md) return '';
  const { text, blocks } = extractMathBlocks(md);
  const mathHtml = renderMathBlocks(blocks);

  let html = text
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');

  // Multi-format option parsing: (a), a), a., A), A., - (a), * (a), etc.
  // Handles bullets/dashes/asterisks before the letter, and flexible whitespace
  const optionRegex = /(?:^|[\r\n]+)[ \t]*(?:[-*•][ \t]*)?\(?([a-h])[\).][ \t]*/gi;
  html = html.replace(optionRegex, (match, letter) => {
    const normalizedLetter = letter.toLowerCase();
    const prefix = match.startsWith('\n') || match.startsWith('\r') ? '<br/>' : '';

    console.log('[mdToHtml] Option detected:', normalizedLetter, 'clickable:', isClickable);

    if (isClickable) {
      return `${prefix}<span class="option clickable-option" data-option="${normalizedLetter}">(${normalizedLetter})</span> `;
    }
    return `${prefix}<span class="option">(${normalizedLetter})</span> `;
  });

  html = html.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>');

  mathHtml.forEach((replacement, key) => {
    html = html.split(key).join(replacement);
  });
  return `<p>${html}</p>`;
};

const parseMarkdown = (md: string): Card[] => {
  const cards: Card[] = [];

  // Split by level 1 or 2 header that starts with Flashcard
  const sections = md.split(/(?=^#{1,2}\s*Flashcard)/mi);

  sections.forEach((section) => {
    const trimmed = section.trim();
    if (!trimmed || !trimmed.toLowerCase().includes('flashcard')) {
      return;
    }

    // Extract title
    const titleMatch = trimmed.match(/^#{1,2}\s*Flashcard\s*\d+\s*(?:\||:)?\s*([^\n]*)/i);
    const title = titleMatch ? titleMatch[1].trim() : 'Untitled';

    // Extract front
    // 1. Try ### FRONT
    // 2. Try **Q:** or Q:
    // Lookaheads stop when they see the answer portion
    let front = '';
    const frontHeaderMatch = trimmed.match(/###\s*FRONT\s*[\r\n]+([\s\S]*?)(?=[\r\n]+---\s*[\r\n]+|[\r\n]+###\s*BACK|[\r\n]+\*\*(?:A|Answer|Correct):\*\*|[\r\n]+(?:A|Answer|Correct):|$)/i);
    if (frontHeaderMatch) {
      front = frontHeaderMatch[1].trim();
    } else {
      const qMatch = trimmed.match(/\*\*Q:\*\*\s*([\s\S]*?)(?=[\r\n]+\*\*(?:A|Answer|Correct):\*\*|[\r\n]+(?:A|Answer|Correct):|$)/i) ||
        trimmed.match(/Q:\s*([\s\S]*?)(?=[\r\n]+\*\*(?:A|Answer|Correct):\*\*|[\r\n]+(?:A|Answer|Correct):|$)/i);
      if (qMatch) {
        front = qMatch[1].trim();
      }
    }

    // Extract back
    // 1. Try ### BACK
    // 2. Try **A:**, **Answer:**, **Correct:**, etc.
    let back = '';
    const backHeaderMatch = trimmed.match(/###\s*BACK\s*[\r\n]+([\s\S]*?)(?=[\r\n]+---\s*[\r\n]+|[\r\n]+#{1,2}\s*Flashcard|$)/i);
    if (backHeaderMatch) {
      back = backHeaderMatch[1].trim();
    } else {
      const aMatch = trimmed.match(/\*\*(?:A|Answer|Correct):\*\*\s*([\s\S]*?)(?=[\r\n]+---\s*[\r\n]+|[\r\n]+#{1,2}\s*Flashcard|$)/i) ||
        trimmed.match(/(?:A|Answer|Correct):\s*([\s\S]*?)(?=[\r\n]+---\s*[\r\n]+|[\r\n]+#{1,2}\s*Flashcard|$)/i);
      if (aMatch) {
        // Prepend "Answer: " just to make it cleanly formatted when viewed if it was "Correct:"
        back = aMatch[1].trim();
        // Keep the original prefix if we want, but extractCorrectAnswer takes care of parsing it
        if (trimmed.match(/\*\*(?:Correct):\*\*\s*([\s\S]*?)/i) || trimmed.match(/(?:Correct):\s*([\s\S]*?)/i)) {
          back = "**Answer:** " + back;
        }
      }
    }

    if (front || back) {
      cards.push({
        title: title || 'Untitled Concept',
        front: front || 'No question provided.',
        back: back || 'No answer provided.'
      });
    }
  });

  return cards;
};

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,700&family=DM+Sans:wght@400;500;600;700&display=swap');

  .math-display {
    padding: 24px 20px;
    margin: 12px 0;
    background: rgba(74, 124, 111, 0.06);
    border-left: 2px solid rgba(74, 124, 111, 0.3);
    border-radius: 0 8px 8px 0;
    text-align: center;
    overflow-x: auto;
    max-width: 100%;
    line-height: normal;
  }
  .math-display .katex-display { margin: 0 !important; padding: 4px 0; }
  .math-display::-webkit-scrollbar { height: 4px; }
  .math-display::-webkit-scrollbar-track { background: transparent; }
  .math-display::-webkit-scrollbar-thumb { background: rgba(74, 124, 111, 0.3); border-radius: 10px; }
  .math-display .katex { font-size: 1.15em; color: #8ec4ad; line-height: normal; }
  .math-inline {
    background: rgba(74, 124, 111, 0.1);
    padding: 1px 5px;
    border-radius: 3px;
  }
  .math-inline .katex { font-size: 1.05em; color: #8ec4ad; }
  .math-fallback {
    font-family: 'Times New Roman', serif;
    font-style: italic;
    font-size: 1.05em;
  }
  .card-content strong { color: #e0e5e2; font-weight: 600; }
  .card-content code {
    background: rgba(74, 124, 111, 0.15);
    border: 1px solid rgba(74, 124, 111, 0.2);
    padding: 1px 5px;
    border-radius: 4px;
    font-size: 0.88em;
    font-family: 'JetBrains Mono', monospace;
    color: #8ec4ad;
  }
  .card-content .option {
    font-weight: 600;
    color: #8ec4ad;
  }
  .flip-card { perspective: 1000px; }
  .flip-card-inner {
    transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
    transform-style: preserve-3d;
  }
  .flip-card-inner.flipped { transform: rotateY(180deg); }
  .flip-card-front, .flip-card-back {
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
  }
  .flip-card-back { transform: rotateY(180deg); }
  .sidebar-item-active {
    background: rgba(74, 124, 111, 0.15) !important;
    border-left: 3px solid #6ba58e;
  }
  .sidebar-scrollbar::-webkit-scrollbar { width: 4px; }
  .sidebar-scrollbar::-webkit-scrollbar-track { background: transparent; }
  .sidebar-scrollbar::-webkit-scrollbar-thumb { background: rgba(74, 124, 111, 0.2); border-radius: 10px; }
  .sidebar-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(74, 124, 111, 0.35); }
  .line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .clickable-option {
    cursor: pointer;
    padding: 5px 10px;
    margin: 2px 0;
    border-radius: 8px;
    transition: all 0.15s ease;
    display: inline-block;
    border: 1px solid transparent;
  }
  .clickable-option:hover {
    background: rgba(74, 124, 111, 0.15);
    border-color: rgba(74, 124, 111, 0.25);
  }
  .option-correct {
    background: rgba(34, 197, 94, 0.15) !important;
    border: 2px solid rgba(34, 197, 94, 0.5) !important;
    animation: correctPulse 0.5s ease;
  }
  .option-incorrect {
    background: rgba(220, 80, 70, 0.15) !important;
    border: 2px solid rgba(220, 80, 70, 0.5) !important;
    animation: shake 0.4s ease;
  }
  @keyframes correctPulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.05); }
  }
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-6px); }
    75% { transform: translateX(6px); }
  }
  .custom-scrollbar::-webkit-scrollbar { width: 4px; }
  .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
  .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(74, 124, 111, 0.2); border-radius: 10px; }
  .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(74, 124, 111, 0.35); }

  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: rgba(15, 20, 30, 0.3); }
  ::-webkit-scrollbar-thumb { background: rgba(74, 124, 111, 0.25); border-radius: 10px; }
  ::-webkit-scrollbar-thumb:hover { background: rgba(74, 124, 111, 0.4); }
  ::-webkit-scrollbar-corner { background: transparent; }
`;

const getCardPreview = (card: Card) => {
  if (card.title && card.title !== 'Untitled') return card.title;
  // Strip math and common markdown
  const cleanFront = card.front
    .replace(/\$\$[\s\S]*?\$\$/g, '')
    .replace(/\$[^$\n]+\$/g, '')
    .replace(/[#*`\-]/g, '')
    .replace(/\n/g, ' ')
    .trim();
  return cleanFront || 'Untitled';
};

// SVG Icon Components
const RocketIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 16.5c-1.5 1.25-2 5-2 5s3.75-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
    <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
    <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
    <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
  </svg>
);

const ArrowLeftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 12H5M12 19l-7-7 7-7" />
  </svg>
);

const ShuffleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
  </svg>
);

const HardFaceIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <path d="M8 15h8" />
    <line x1="9" y1="9" x2="9.01" y2="9" />
    <line x1="15" y1="9" x2="15.01" y2="9" />
  </svg>
);

const MediumFaceIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="8" y1="15" x2="16" y2="15" />
    <line x1="9" y1="9" x2="9.01" y2="9" />
    <line x1="15" y1="9" x2="15.01" y2="9" />
  </svg>
);

const EasyFaceIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <path d="M8 14s1.5 2 4 2 4-2 4-2" />
    <line x1="9" y1="9" x2="9.01" y2="9" />
    <line x1="15" y1="9" x2="15.01" y2="9" />
  </svg>
);

const SkipIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="5 4 15 12 5 20 5 4" />
    <line x1="19" y1="5" x2="19" y2="19" />
  </svg>
);

const EditIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const MagicIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m12 14 4-4 4 4-4 4z" />
    <path d="m5 21 14-14" />
    <path d="m3 3 5 5" />
    <path d="m13 3 8 8" />
    <circle cx="5" cy="5" r="2" />
  </svg>
);

const ClipboardIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
  </svg>
);

export default function FlashcardApp() {
  const [markdown, setMarkdown] = useState('');
  const [cards, setCards] = useState<Card[]>([]);
  const [queue, setQueue] = useState<number[]>([]);
  const [ratedCount, setRatedCount] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [correctAnswer, setCorrectAnswer] = useState<string | null>(null);
  const [view, setView] = useState<'course-select' | 'import' | 'study'>('course-select');
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
  const [isWalkthroughOpen, setIsWalkthroughOpen] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [currentHint, setCurrentHint] = useState('');
  const [cardRatings, setCardRatings] = useState<Record<number, Difficulty>>({});
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [isChatTyping, setIsChatTyping] = useState(false);
  const [incorrectAttempts, setIncorrectAttempts] = useState(0);
  const [tokenUsage, setTokenUsage] = useState(aiProfessor.getSessionUsage());

  // Portfolio state
  const [portfolios, setPortfolios] = useState<PortfolioMetadata[]>([]);
  const [currentPortfolioId, setCurrentPortfolioId] = useState<string | null>(null);
  const [isPortfolioSidebarCollapsed, setIsPortfolioSidebarCollapsed] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isCreateCardModalOpen, setIsCreateCardModalOpen] = useState(false);
  const [createCardContent, setCreateCardContent] = useState('');
  const [chatWidth, setChatWidth] = useState(400); // Chat panel width in pixels
  const [isAiParsing, setIsAiParsing] = useState(false);
  const [isAiParsingExam, setIsAiParsingExam] = useState(false);
  const [isGeneratingVariation, setIsGeneratingVariation] = useState(false);
  const [variationMode, setVariationMode] = useState<'similar' | 'examtrap' | 'godmode' | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);


  // Load portfolios on mount
  useEffect(() => {
    setPortfolios(portfolioManager.listPortfolios());
  }, []);
  const handleImport = () => {
    const parsed = parseMarkdown(markdown);
    if (parsed.length > 0) {
      setCards(parsed);
      setQueue(shuffleArray(parsed.map((_, i) => i)));
      setRatedCount(0);
      setIsFlipped(false);
      setSelectedAnswer(null);
      setCorrectAnswer(null);
      setCardRatings({});
      setIncorrectAttempts(0);
      setView('study');
    }
  };

  const handleAiImport = async () => {
    if (!markdown.trim() || isAiParsing || isAiParsingExam) return;

    console.log('[FlashcardApp] Starting AI Enhancement. MD Length:', markdown.length);
    setIsAiParsing(true);
    try {
      const enhancedCards = await aiProfessor.generateFlashcardsFromMD(markdown);
      console.log('[FlashcardApp] Received Enhanced Cards:', enhancedCards ? enhancedCards.length : 'NULL');

      if (enhancedCards && enhancedCards.length > 0) {
        setCards(enhancedCards);
        setQueue(shuffleArray(enhancedCards.map((_, i) => i)));
        // Rebuild markdown in standard format
        const newMd = enhancedCards.map((c, i) =>
          `## Flashcard ${i + 1} | ${c.title}\n### FRONT\n${c.front}\n\n---\n### BACK\n${c.back}`
        ).join('\n\n---\n\n');
        setMarkdown(newMd);

        setRatedCount(0);
        setIsFlipped(false);
        setSelectedAnswer(null);
        setCorrectAnswer(null);
        setCardRatings({});
        setIncorrectAttempts(0);
        setView('study');
        console.log('[FlashcardApp] Study view active with AI cards.');
      } else {
        console.warn('[FlashcardApp] AI returned empty or invalid card set.');
        alert("The AI couldn't parse any cards from that mess. Try a different input.");
      }
    } catch (error) {
      console.error('[FlashcardApp] AI Import Critical Error:', error);
      alert('Error during AI parsing. Check console for details.');
    } finally {
      setIsAiParsing(false);
      setTokenUsage(aiProfessor.getSessionUsage());
    }
  };

  const handleAiParseExam = async () => {
    if (!markdown.trim() || isAiParsing || isAiParsingExam) return;

    console.log('[FlashcardApp] Starting AI Exam Parse. MD Length:', markdown.length);
    setIsAiParsingExam(true);
    try {
      const examCards = await aiProfessor.parseExamIntoCards(markdown);
      console.log('[FlashcardApp] Received Exam Cards:', examCards ? examCards.length : 'NULL');

      if (examCards && examCards.length > 0) {
        setCards(examCards);
        setQueue(shuffleArray(examCards.map((_, i) => i)));
        // Rebuild markdown in standard format
        const newMd = examCards.map((c, i) =>
          `## Flashcard ${i + 1} | ${c.title}\n### FRONT\n${c.front}\n\n---\n### BACK\n${c.back}`
        ).join('\n\n---\n\n');
        setMarkdown(newMd);

        setRatedCount(0);
        setIsFlipped(false);
        setSelectedAnswer(null);
        setCorrectAnswer(null);
        setCardRatings({});
        setIncorrectAttempts(0);
        setView('study');
        console.log('[FlashcardApp] Study view active with AI exam cards.');
      } else {
        console.warn('[FlashcardApp] AI returned empty or invalid card set for exam.');
        alert("The AI couldn't extract any valid multiple-choice questions from the text.");
      }
    } catch (error) {
      console.error('[FlashcardApp] AI Exam Parse Critical Error:', error);
      alert('Error during AI exam parsing. Check console for details.');
    } finally {
      setIsAiParsingExam(false);
      setTokenUsage(aiProfessor.getSessionUsage());
    }
  };

  const shuffle = () => {
    setQueue((q) => shuffleArray(q));
    setIsFlipped(false);
    setSelectedAnswer(null);
  };

  const rate = (difficulty: Difficulty) => {
    setQueue((q) => {
      if (q.length === 0) return q;
      const cardIdx = q[0];

      // Record the rating for this card
      setCardRatings(prev => ({ ...prev, [cardIdx]: difficulty }));

      const interval = DIFFICULTY_INTERVALS[difficulty];
      const rest = q.slice(1);
      const insertAt = Math.min(interval, rest.length);
      const next = [...rest];
      next.splice(insertAt, 0, cardIdx);
      return next;
    });
    setRatedCount((c) => c + 1);
    setIsFlipped(false);
    setSelectedAnswer(null);
    setIncorrectAttempts(0); // Reset attempt counter when moving to next card
  };

  const jumpToCard = (cardIndex: number) => {
    setQueue((q) => {
      const rest = q.filter((idx) => idx !== cardIndex);
      return [cardIndex, ...rest];
    });
    setIsFlipped(false);
    setSelectedAnswer(null);
    setChatMessages([]); // Clear chat when switching cards
    setIncorrectAttempts(0); // Reset attempt counter when switching cards
    if (view === 'import') setView('study');
  };

  const skip = () => {
    setQueue((q) => {
      if (q.length <= 1) return q;
      const [head, ...rest] = q;
      return [...rest, head];
    });
    setIsFlipped(false);
    setSelectedAnswer(null);
    setIncorrectAttempts(0); // Reset attempt counter when skipping
  };

  const cardFrontRef = useRef<HTMLDivElement>(null);

  const handleOptionClick = async (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.classList.contains('clickable-option')) {
      const option = target.getAttribute('data-option');
      if (option) {
        console.log('[handleOptionClick] Selected:', option, '| correctAnswer:', correctAnswer);
        setSelectedAnswer(option);
        e.stopPropagation(); // Prevent card flip when clicking option

        // Check if answer is correct
        if (option === correctAnswer) {
          // Correct answer - reset attempt counter
          setIncorrectAttempts(0);
          return;
        }

        // Increment attempt counter for wrong answer
        const newAttemptCount = incorrectAttempts + 1;
        setIncorrectAttempts(newAttemptCount);

        // Wrong answer - generate AI hint
        if (aiProfessor.isAvailable() && currentCard) {
          try {
            // Extract options from the front card (supports flexible formats: (a), a), a., A), etc.)
            const optionMatches = currentCard.front.match(/(?:^|[\r\n]+)[ \t]*\(?([a-h])[\).][ \t]*([^\r\n]+)/gi) || [];
            const options = optionMatches.map(opt => {
              // Strip the label (e.g., "(a) ") to get only the text
              return opt.replace(/(?:^|[\r\n]+)[ \t]*\(?([a-h])[\).][ \t]*/i, '').trim();
            });

            const hint = await aiProfessor.generateHint({
              question: currentCard.front,
              options,
              correctAnswer: correctAnswer || '',
              userAnswer: option,
              explanation: currentCard.back,
              attemptNumber: newAttemptCount
            });

            setCurrentHint(hint);
            setShowHint(true);
            setTokenUsage(aiProfessor.getSessionUsage());
          } catch (error) {
            console.error('Error generating hint:', error);
            // Show a generic message
            setCurrentHint("Think about the fundamental principles involved. What key concept might you be overlooking?");
            setShowHint(true);
          }
        }
      }
    }
  };

  // Extract correct answer when card changes
  useEffect(() => {
    if (cards.length > 0 && queue.length > 0) {
      const currentCard = cards[queue[0]];
      if (currentCard) {
        const correct = extractCorrectAnswer(currentCard.back);
        console.log('[FlashcardApp] Card changed → correctAnswer:', correct, '| back preview:', currentCard.back.slice(0, 80));
        setCorrectAnswer(correct);
      }
    }
  }, [cards, queue]);

  // Apply correct/incorrect classes to options
  useEffect(() => {
    if (!cardFrontRef.current || !selectedAnswer) return;

    const options = cardFrontRef.current.querySelectorAll('.clickable-option');
    options.forEach((opt) => {
      const optionLetter = opt.getAttribute('data-option');
      opt.classList.remove('option-correct', 'option-incorrect');

      if (selectedAnswer && optionLetter === selectedAnswer) {
        if (optionLetter === correctAnswer) {
          // Correct answer - show green animation
          opt.classList.add('option-correct');
        } else {
          // Wrong answer - show red animation only (don't reveal correct answer yet)
          opt.classList.add('option-incorrect');
        }
      }
    });
  }, [selectedAnswer, correctAnswer]);

  // Hint modal handlers
  const handleTryAgain = () => {
    setShowHint(false);
    setSelectedAnswer(null);
    setCurrentHint('');
  };

  const handleShowAnswer = () => {
    setShowHint(false);
    setIsFlipped(true);
  };

  // Chat handlers
  const handleSendMessage = async (message: string) => {
    if (!currentCard) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: message,
      timestamp: Date.now()
    };

    const assistantMessageId = (Date.now() + 1).toString();

    // Add user message and empty assistant message for streaming
    setChatMessages(prev => [...prev, userMessage, {
      id: assistantMessageId,
      role: 'assistant' as const,
      content: '',
      timestamp: Date.now()
    }]);
    setIsChatTyping(true);

    try {
      await aiProfessor.chatStream(message, currentCard, chatMessages, (streamedText) => {
        // Update the assistant message content as it streams in
        setChatMessages(prev => prev.map(msg =>
          msg.id === assistantMessageId
            ? { ...msg, content: streamedText }
            : msg
        ));
      });
      setTokenUsage(aiProfessor.getSessionUsage());
    } catch (error) {
      console.error('Chat error:', error);
    } finally {
      setIsChatTyping(false);
    }
  };

  // Portfolio handlers
  const handleSavePortfolio = (name: string, description?: string) => {
    if (cards.length === 0) return;

    const portfolio = portfolioManager.savePortfolio(
      name,
      cards as PortfolioCard[],
      markdown,
      cardRatings as Record<number, PortfolioDifficulty>,
      activeCourseId || 'solid-mechanics',
      currentPortfolioId || undefined,
      description
    );

    setCurrentPortfolioId(portfolio.id);
    setPortfolios(portfolioManager.listPortfolios());
    setIsSaveModalOpen(false);
  };

  const handleLoadPortfolio = (id: string) => {
    const portfolio = portfolioManager.getPortfolio(id);
    if (!portfolio) return;

    // Set the course for this portfolio
    const courseId = portfolio.courseId || 'solid-mechanics';
    setActiveCourseId(courseId);
    aiProfessor.setCourse(courseId);

    setCards(portfolio.cards);
    setMarkdown(portfolio.sourceMarkdown);
    setCardRatings(portfolio.cardRatings);
    setQueue(shuffleArray(portfolio.cards.map((_, i) => i)));
    setCurrentPortfolioId(id);
    setRatedCount(0);
    setIsFlipped(false);
    setSelectedAnswer(null);
    setCorrectAnswer(null);
    setIncorrectAttempts(0);
    setChatMessages([]);
    setView('study');
  };

  const handleCreateNewPortfolio = () => {
    setCards([]);
    setQueue([]);
    setMarkdown('');
    setCurrentPortfolioId(null);
    setCardRatings({});
    setRatedCount(0);
    setChatMessages([]);
    setActiveCourseId(null);
    setView('course-select');
  };

  const handleSelectCourse = (courseId: string) => {
    setActiveCourseId(courseId);
    aiProfessor.setCourse(courseId);
    setView('import');
  };

  const activeCourse = activeCourseId ? getCourseById(activeCourseId) : null;

  const handleRenamePortfolio = (id: string, newName: string) => {
    portfolioManager.renamePortfolio(id, newName);
    setPortfolios(portfolioManager.listPortfolios());
  };

  const handleDeletePortfolio = (id: string) => {
    portfolioManager.deletePortfolio(id);
    setPortfolios(portfolioManager.listPortfolios());
    if (currentPortfolioId === id) {
      setCurrentPortfolioId(null);
    }
  };

  // Create flashcard from chat response - AI powered
  const handleCreateFlashcardFromChat = async (content: string) => {
    if (!aiProfessor.isAvailable()) {
      // Fallback: show modal if AI not available
      setCreateCardContent(content);
      setIsCreateCardModalOpen(true);
      return;
    }

    try {
      const flashcard = await aiProfessor.generateFlashcard(content);
      if (flashcard) {
        const newCard: Card = {
          title: flashcard.title,
          front: flashcard.front,
          back: flashcard.back
        };
        setCards(prev => [...prev, newCard]);
        setQueue(prev => [...prev, cards.length]);
        setMarkdown(prev => prev + `\n\n## Flashcard ${cards.length + 1} | ${flashcard.title}\n### FRONT\n${flashcard.front}\n\n---\n### BACK\n${flashcard.back}`);
        setTokenUsage(aiProfessor.getSessionUsage());

        // Show success notification (simple alert for now)
        alert(`✅ Flashcard "${flashcard.title}" created!`);
      } else {
        // Fallback if AI fails
        setCreateCardContent(content);
        setIsCreateCardModalOpen(true);
      }
    } catch (error) {
      console.error('Error creating flashcard:', error);
      // Fallback on error
      setCreateCardContent(content);
      setIsCreateCardModalOpen(true);
    }
  };

  // Manual flashcard creation (fallback for modal)
  const handleCreateFlashcard = (title: string, front: string, back: string) => {
    const newCard: Card = { title, front, back };
    setCards(prev => [...prev, newCard]);
    setQueue(prev => [...prev, cards.length]);
    setMarkdown(prev => prev + `\n\n## Flashcard ${cards.length + 1} | ${title}\n### FRONT\n${front}\n\n---\n### BACK\n${back}`);
    setIsCreateCardModalOpen(false);
    setCreateCardContent('');
  };

  // Show toast helper
  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Challenge Me — generate variation in specified mode
  const handleChallengeMe = async (mode: 'similar' | 'examtrap' | 'godmode') => {
    if (!currentCard || isGeneratingVariation) return;

    if (!aiProfessor.isAvailable()) {
      alert('AI unavailable for card generation.');
      return;
    }

    setIsGeneratingVariation(true);
    setVariationMode(mode);
    try {
      const variation = await aiProfessor.generateVariation(currentCard, cards, mode);
      if (variation) {
        const newCard: Card = { title: variation.title, front: variation.front, back: variation.back };
        const newIndex = cards.length;
        setCards(prev => [...prev, newCard]);
        setQueue(prev => {
          const [head, ...rest] = prev;
          return [head, newIndex, ...rest];
        });
        setMarkdown(prev => prev + `\n\n## Flashcard ${newIndex + 1} | ${variation.title}\n### FRONT\n${variation.front}\n\n---\n### BACK\n${variation.back}`);
        setTokenUsage(aiProfessor.getSessionUsage());
        const toasts: Record<string, string> = {
          similar: '🔄 Similar variation added',
          examtrap: '⚠️ Exam trap added',
          godmode: '🔥 God mode challenge added — good luck',
        };
        showToast(toasts[mode]);
      } else {
        alert('AI unavailable for card generation.');
      }
    } catch (error) {
      console.error('Error generating variation:', error);
      alert('AI unavailable for card generation.');
    } finally {
      setIsGeneratingVariation(false);
      setVariationMode(null);
    }
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (view !== 'study') return;

      // Disable shortcuts when chat or modals are open
      if (isChatOpen || isSaveModalOpen || isCreateCardModalOpen) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((f) => !f);
        return;
      }
      const shortcut = ['Digit1', 'Digit2', 'Digit3', 'KeyH', 'KeyM', 'KeyE', 'ArrowRight', 'KeyN'];
      if (shortcut.includes(e.code)) {
        e.preventDefault();
        if (e.code === 'Digit1' || e.code === 'KeyH') rate('hard');
        else if (e.code === 'Digit2' || e.code === 'KeyM') rate('medium');
        else if (e.code === 'Digit3' || e.code === 'KeyE') rate('easy');
        else skip();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [view, queue.length, isChatOpen, isSaveModalOpen, isCreateCardModalOpen]);

  const currentIndex = queue[0] ?? 0;
  const currentCard = cards[currentIndex];
  const queueLength = queue.length;

  return (
    <div className="flex h-screen bg-[#0f1318] text-white overflow-hidden" style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{styles}</style>

      {/* Portfolio Sidebar */}
      <PortfolioSidebar
        portfolios={portfolios}
        currentPortfolioId={currentPortfolioId}
        onLoad={handleLoadPortfolio}
        onSaveNew={() => setIsSaveModalOpen(true)}
        onCreateNew={handleCreateNewPortfolio}
        onRename={handleRenamePortfolio}
        onDelete={handleDeletePortfolio}
        isCollapsed={isPortfolioSidebarCollapsed}
        onToggleCollapse={() => setIsPortfolioSidebarCollapsed(prev => !prev)}
      />

      {/* Sidebar Panel */}
      {cards.length > 0 && (
        <aside className="w-72 border-r border-white/5 bg-[#131820] flex flex-col shrink-0">
          <div className="p-5 border-b border-white/5">
            <h2 className="text-base font-semibold text-[#c0ccc6]" style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}>
              All Cards
            </h2>
            <p className="text-[10px] text-[#5a6862] mt-1 uppercase tracking-wider font-medium">
              {cards.length} flashcards loaded
            </p>
          </div>
          <div className="flex-1 overflow-y-auto sidebar-scrollbar p-2">
            {cards.map((card, idx) => (
              <button
                key={idx}
                onClick={() => jumpToCard(idx)}
                className={`w-full text-left p-3 mb-0.5 rounded-lg transition-all duration-150 flex gap-3 items-start group hover:bg-white/[0.03] ${currentIndex === idx && view === 'study'
                  ? 'sidebar-item-active'
                  : 'text-[#7a8882]'
                  }`}
              >
                <span className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded ${currentIndex === idx && view === 'study'
                  ? 'bg-[#4a7c6f] text-white'
                  : 'bg-[#1a2028] text-[#6ba58e] group-hover:bg-[#1e2630]'
                  }`}>
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className={`flex-1 text-sm line-clamp-2 leading-snug transition-colors ${currentIndex === idx && view === 'study' ? 'text-[#e0e5e2]' : 'group-hover:text-[#b0bdb6]'
                  }`}>
                  {getCardPreview(card)}
                </span>
                {cardRatings[idx] && (
                  <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 mt-1 ${cardRatings[idx] === 'hard' ? 'bg-red-400/70' :
                    cardRatings[idx] === 'medium' ? 'bg-amber-400/70' :
                      'bg-emerald-400/70'
                    }`} />
                )}
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Main Content Area */}
      <main
        className="flex-1 overflow-y-auto p-4 md:p-8 relative transition-all duration-300 bg-[#0f1318]"
        style={{
          marginRight: isChatOpen && window.innerWidth >= 768 ? `${chatWidth}px` : '0px'
        }}
      >
        {view === 'course-select' ? (
          <div className="max-w-5xl mx-auto py-16 px-4">
            <div className="text-center mb-14">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#4a7c6f]/10 border border-[#4a7c6f]/20 mb-6">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#6ba58e" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
              </div>
              <h1 className="text-4xl font-bold text-[#e0e5e2] mb-3" style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}>
                Choose Your Course
              </h1>
              <p className="text-[#5a6862] text-base max-w-md mx-auto">
                Select a subject to start studying with AI-powered flashcards
              </p>
            </div>
            <div className={`grid gap-5 max-w-4xl mx-auto ${COURSES.length === 1 ? 'grid-cols-1 max-w-lg' : COURSES.length === 2 ? 'grid-cols-1 md:grid-cols-2 max-w-2xl' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
              {COURSES.map((course) => (
                <button
                  key={course.id}
                  onClick={() => handleSelectCourse(course.id)}
                  className="group text-left p-7 rounded-2xl border border-white/[0.06] bg-[#151a24] hover:bg-[#1a2230] transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 relative overflow-hidden"
                  style={{ borderColor: `transparent` }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = `${course.color}30`)}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'transparent')}
                >
                  {/* Subtle gradient glow on hover */}
                  <div
                    className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                    style={{ background: `radial-gradient(ellipse at 30% 20%, ${course.color}08 0%, transparent 70%)` }}
                  />
                  <div className="relative z-10">
                    <div className="text-4xl mb-4 group-hover:scale-110 transition-transform duration-300 inline-block">
                      {course.icon}
                    </div>
                    <h2
                      className="text-xl font-semibold text-[#e0e5e2] mb-2 transition-colors duration-300"
                      style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
                    >
                      {course.name}
                    </h2>
                    <p className="text-sm text-[#5a6862] leading-relaxed group-hover:text-[#7a8882] transition-colors">
                      {course.description}
                    </p>
                    <div
                      className="mt-5 flex items-center gap-2 text-xs font-semibold opacity-0 group-hover:opacity-100 transition-all duration-300 translate-x-[-4px] group-hover:translate-x-0"
                      style={{ color: course.colorLight }}
                    >
                      Start studying
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            <p className="text-center text-[#2a3430] text-xs mt-10">
              {COURSES.length} {COURSES.length === 1 ? 'course' : 'courses'} available
            </p>
          </div>
        ) : view === 'import' ? (
          <div className="max-w-4xl mx-auto py-8">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-[#e0e5e2] mb-2" style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}>
                {activeCourse?.name || 'Study Cards'}
              </h1>
              <button
                onClick={() => setView('course-select')}
                className="inline-flex items-center gap-1.5 text-xs text-[#5a6862] hover:text-[#8ec4ad] transition-colors mt-1 font-medium"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
                Change course
              </button>
            </div>
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-4">
                <p className="text-[#5a6862] text-sm">Paste markdown flashcards below</p>
                {markdown.length > 30000 && (
                  <span className="text-[10px] bg-amber-500/10 text-amber-500/70 px-2 py-0.5 rounded-md font-medium">
                    Large input
                  </span>
                )}
              </div>
              <button
                onClick={async () => {
                  try {
                    const text = await navigator.clipboard.readText();
                    setMarkdown(text);
                  } catch (err) {
                    alert('Failed to read clipboard. Please paste manually.');
                  }
                }}
                className="px-4 py-2 bg-[#1a2028] text-[#7a8882] hover:text-[#b0bdb6] hover:bg-[#1e2630] rounded-lg border border-white/5 transition-all flex items-center gap-2 text-xs font-medium"
              >
                <ClipboardIcon /> Paste from Clipboard
              </button>
            </div>

            <div className="relative">
              <textarea
                value={markdown}
                onChange={(e) => setMarkdown(e.target.value)}
                placeholder={`Format expected:
## Flashcard 1 | Topic Name
### FRONT
Question content...

---
### BACK
Answer content...`}
                className="relative w-full h-[400px] p-6 bg-[#151a24] border border-white/5 rounded-xl text-[#c0ccc6] placeholder-[#3a4440] focus:outline-none focus:border-[#4a7c6f]/40 font-mono text-sm resize-none transition-all"
              />
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleImport}
                disabled={!markdown.trim() || isAiParsing || isAiParsingExam}
                className="flex-[0.8] py-3.5 bg-[#1a2028] border border-white/5 text-[#b0bdb6] rounded-lg font-medium text-sm hover:bg-[#1e2630] transition-all flex items-center justify-center gap-2 disabled:opacity-30"
              >
                <RocketIcon /> Import ({parseMarkdown(markdown).length})
              </button>

              <button
                onClick={handleAiParseExam}
                disabled={!markdown.trim() || isAiParsing || isAiParsingExam}
                className="flex-1 py-3.5 bg-[#3d5a6f] rounded-lg font-semibold text-[#e0e5e2] text-sm hover:bg-[#4a6a80] disabled:opacity-30 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
              >
                {isAiParsingExam ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Parsing Exam...
                  </div>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                    AI Exam Parse
                  </>
                )}
              </button>

              <button
                onClick={handleAiImport}
                disabled={!markdown.trim() || isAiParsing || isAiParsingExam}
                className="flex-1 py-3.5 bg-[#4a7c6f] rounded-lg font-semibold text-[#e8f0ec] text-sm hover:bg-[#5a8e80] disabled:opacity-30 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
              >
                {isAiParsing ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Enhancing...
                  </div>
                ) : (
                  <>
                    <MagicIcon /> Enhance Notes
                  </>
                )}
              </button>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 text-center">
              <div className="p-4 bg-[#151a24] rounded-lg border border-white/[0.03]">
                <span className="text-xs text-[#6ba58e] uppercase tracking-wider font-medium">Math Support</span>
                <p className="text-[10px] text-[#4a5650] mt-1">LaTeX with $...$ or $$...$$</p>
              </div>
              <div className="p-4 bg-[#151a24] rounded-lg border border-white/[0.03]">
                <span className="text-xs text-[#6ba58e] uppercase tracking-wider font-medium">Shortcuts</span>
                <p className="text-[10px] text-[#4a5650] mt-1">Space to flip, 1-3 to rate</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-[700px] mx-auto py-4">
            <div className="flex items-center justify-between mb-5">
              <button
                onClick={() => setView('import')}
                className="px-3 py-2 text-sm bg-[#1a2028] border border-white/5 rounded-lg text-[#7a8882] hover:bg-[#1e2630] hover:text-[#b0bdb6] transition-colors flex items-center gap-2"
              >
                <ArrowLeftIcon /> <EditIcon /> Edit
              </button>
              <div className="bg-[#1a2028] border border-white/5 px-4 py-1.5 rounded-lg">
                <span className="text-[#6ba58e] text-sm font-medium">
                  {queueLength} left · {ratedCount} reviewed
                </span>
              </div>
              <button
                onClick={() => setIsChatOpen(!isChatOpen)}
                className="relative px-3 py-2 text-sm bg-[#1a2028] border border-white/5 rounded-lg text-[#7a8882] hover:bg-[#1e2630] hover:text-[#b0bdb6] transition-colors flex items-center gap-2"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                Tutor
                {chatMessages.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#4a7c6f] text-white text-[9px] font-semibold rounded-full flex items-center justify-center">
                    {chatMessages.length}
                  </span>
                )}
              </button>
              <button
                onClick={shuffle}
                className="px-3 py-2 text-sm bg-[#1a2028] border border-white/5 rounded-lg text-[#7a8882] hover:bg-[#1e2630] hover:text-[#b0bdb6] transition-colors flex items-center gap-2"
              >
                <ShuffleIcon /> Shuffle
              </button>
            </div>

            <div className="mb-5">
              <div className="h-1 w-full bg-[#1a2028] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#4a7c6f] transition-all duration-500 ease-out rounded-full"
                  style={{ width: `${(ratedCount / (ratedCount + queueLength)) * 100}%` }}
                />
              </div>
            </div>

            <p className="text-center text-[#6ba58e] text-xs font-medium mb-4 uppercase tracking-widest opacity-70" style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}>
              {currentCard?.title || `Card ${currentIndex + 1}`}
            </p>

            <div
              className="flip-card cursor-pointer group"
              style={{ height: '580px' }}
              onClick={() => setIsFlipped((f) => !f)}
            >
              <div className={`flip-card-inner w-full h-full relative duration-700 ${isFlipped ? 'flipped' : ''}`}>
                <div className="flip-card-front absolute inset-0 bg-[#171c26] rounded-2xl border border-white/[0.05] p-8 flex flex-col">
                  <div className="flex justify-between items-center mb-4">
                    <span className="px-3 py-1 bg-[#4a7c6f]/15 text-[#6ba58e] text-[10px] font-semibold rounded-md uppercase tracking-wider border border-[#4a7c6f]/20">
                      Question
                    </span>
                    <span className="text-[#3a4440] text-xs font-mono">#{currentIndex + 1}</span>
                  </div>
                  <div
                    ref={cardFrontRef}
                    onClick={handleOptionClick}
                    className="card-content flex-1 flex flex-col justify-center text-center text-lg leading-relaxed overflow-y-auto custom-scrollbar px-4 text-[#c0ccc6]"
                    dangerouslySetInnerHTML={{ __html: mdToHtml(currentCard?.front, true) }}
                  />
                  <p className="text-center text-[#3a4440] text-[10px] uppercase font-medium tracking-widest mt-4">
                    Select an answer above
                  </p>
                </div>

                <div className="flip-card-back absolute inset-0 bg-[#171c26] rounded-2xl border border-[#3d6b5e]/20 p-8 flex flex-col">
                  <div className="flex justify-between items-center mb-4">
                    <span className="px-3 py-1 bg-[#3d6b5e]/15 text-[#6ba58e] text-[10px] font-semibold rounded-md uppercase tracking-wider border border-[#3d6b5e]/20">
                      Answer
                    </span>
                    <span className="text-[#3a4440] text-xs font-mono">#{currentIndex + 1}</span>
                  </div>
                  <div
                    className="card-content flex-1 flex flex-col justify-start text-left text-base leading-relaxed overflow-y-auto custom-scrollbar px-4 py-2 text-[#c0ccc6]"
                    dangerouslySetInnerHTML={{ __html: mdToHtml(currentCard?.back) }}
                  />
                  <p className="text-center text-[#3a4440] text-[10px] uppercase font-medium tracking-widest mt-4">
                    Rate your confidence below
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-center mt-4 mb-2">
              <button
                onClick={() => setIsWalkthroughOpen(true)}
                className="text-xs font-semibold text-[#6ba58e] border border-[#6ba58e]/30 px-4 py-2 rounded-lg hover:bg-[#6ba58e]/10 transition-all flex items-center gap-2"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                </svg>
                Walk me through it
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 mt-2">
              <button
                onClick={(e) => { e.stopPropagation(); rate('hard'); }}
                className="flex flex-col items-center gap-1 p-3 bg-red-500/[0.06] border border-red-500/10 text-red-400/80 rounded-xl hover:bg-red-500/10 transition-all active:scale-95 group"
                title={`Reappear in ${DIFFICULTY_INTERVALS.hard} cards`}
              >
                <div className="group-hover:scale-105 transition-transform"><HardFaceIcon /></div>
                <span className="text-[10px] font-semibold uppercase">Hard</span>
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); rate('medium'); }}
                className="flex flex-col items-center gap-1 p-3 bg-amber-500/[0.06] border border-amber-500/10 text-amber-400/80 rounded-xl hover:bg-amber-500/10 transition-all active:scale-95 group"
                title={`Reappear in ${DIFFICULTY_INTERVALS.medium} cards`}
              >
                <div className="group-hover:scale-105 transition-transform"><MediumFaceIcon /></div>
                <span className="text-[10px] font-semibold uppercase">Medium</span>
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); rate('easy'); }}
                className="flex flex-col items-center gap-1 p-3 bg-emerald-500/[0.06] border border-emerald-500/10 text-emerald-400/80 rounded-xl hover:bg-emerald-500/10 transition-all active:scale-95 group"
                title={`Reappear in ${DIFFICULTY_INTERVALS.easy} cards`}
              >
                <div className="group-hover:scale-105 transition-transform"><EasyFaceIcon /></div>
                <span className="text-[10px] font-semibold uppercase">Easy</span>
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); skip(); }}
                disabled={queueLength <= 1}
                className="flex flex-col items-center gap-1 p-3 bg-[#1a2028] border border-white/[0.03] text-[#5a6862] rounded-xl hover:bg-[#1e2630] transition-all active:scale-95 disabled:opacity-15"
              >
                <SkipIcon />
                <span className="text-[10px] font-semibold uppercase">Skip</span>
              </button>
            </div>

            {/* Challenge Me — 3 Variation Modes */}
            <div className="flex gap-1.5 mt-3">
              <button
                onClick={(e) => { e.stopPropagation(); handleChallengeMe('similar'); }}
                disabled={isGeneratingVariation}
                className="flex-1 py-2.5 bg-[#1a2028] border border-white/5 rounded-lg text-[#6ba58e] text-xs font-medium hover:bg-[#1e2630] transition-all active:scale-[0.97] flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {variationMode === 'similar' ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-[#6ba58e]/30 border-t-[#6ba58e] rounded-full animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M23 4v6h-6" />
                      <path d="M1 20v-6h6" />
                      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                    </svg>
                    Similar
                  </>
                )}
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); handleChallengeMe('examtrap'); }}
                disabled={isGeneratingVariation}
                className="flex-1 py-2.5 bg-[#1a2028] border border-white/5 rounded-lg text-[#b8a07a] text-xs font-medium hover:bg-[#1e2630] transition-all active:scale-[0.97] flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {variationMode === 'examtrap' ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-[#b8a07a]/30 border-t-[#b8a07a] rounded-full animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                      <line x1="12" y1="9" x2="12" y2="13" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                    Exam Trap
                  </>
                )}
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); handleChallengeMe('godmode'); }}
                disabled={isGeneratingVariation}
                className="flex-1 py-2.5 bg-[#1a2028] border border-white/5 rounded-lg text-[#c07070] text-xs font-medium hover:bg-[#1e2630] transition-all active:scale-[0.97] flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {variationMode === 'godmode' ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-[#c07070]/30 border-t-[#c07070] rounded-full animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
                    </svg>
                    God Mode
                  </>
                )}
              </button>
            </div>

            <div className="flex justify-center gap-6 mt-5 pb-4">
              <div className="flex items-center gap-2 text-[10px] text-[#3a4440] font-medium uppercase tracking-wider">
                <kbd className="px-1.5 py-0.5 bg-[#1a2028] rounded border border-white/[0.04] text-[#5a6862]">Space</kbd> Flip
              </div>
              <div className="flex items-center gap-2 text-[10px] text-[#3a4440] font-medium uppercase tracking-wider">
                <kbd className="px-1.5 py-0.5 bg-[#1a2028] rounded border border-white/[0.04] text-[#5a6862]">1-3</kbd> Rate
              </div>
              <div className="flex items-center gap-2 text-[10px] text-[#3a4440] font-medium uppercase tracking-wider">
                <kbd className="px-1.5 py-0.5 bg-[#1a2028] rounded border border-white/[0.04] text-[#5a6862]">→</kbd> Skip
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Subtle Token Counter */}
      {tokenUsage.totalTokens > 0 && (
        <div
          style={{
            position: 'fixed',
            bottom: '12px',
            left: isPortfolioSidebarCollapsed ? '72px' : '232px',
            fontSize: '10px',
            fontFamily: 'monospace',
            color: '#3a4440',
            zIndex: 30,
            cursor: 'default',
            transition: 'left 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
          }}
          title={`Input: ${tokenUsage.promptTokens.toLocaleString()} | Output: ${tokenUsage.completionTokens.toLocaleString()} | Calls: ${tokenUsage.callCount}`}
        >
          {tokenUsage.totalTokens.toLocaleString()} tokens
        </div>
      )}

      {/* AI Professor Hint Modal */}
      <ProfessorHint
        hint={currentHint}
        onTryAgain={() => {
          handleTryAgain();
          setTokenUsage(aiProfessor.getSessionUsage());
        }}
        onShowAnswer={() => {
          handleShowAnswer();
          setTokenUsage(aiProfessor.getSessionUsage());
        }}
        isVisible={showHint}
      />

      {/* AI Chat Panel */}
      <ChatPanel
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        onSendMessage={handleSendMessage}
        onCreateFlashcard={handleCreateFlashcardFromChat}
        messages={chatMessages}
        isTyping={isChatTyping}
        cardTitle={currentCard?.title || `Card ${currentIndex + 1}`}
        width={chatWidth}
        onResize={setChatWidth}
      />

      {/* Save Portfolio Modal */}
      <SavePortfolioModal
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        onSave={handleSavePortfolio}
        cardCount={cards.length}
        existingName={currentPortfolioId ? portfolios.find(p => p.id === currentPortfolioId)?.name : undefined}
      />

      {/* Create Flashcard Modal */}
      <CreateFlashcardModal
        isOpen={isCreateCardModalOpen}
        onClose={() => setIsCreateCardModalOpen(false)}
        onCreate={handleCreateFlashcard}
        initialBack={createCardContent}
      />

      <WalkthroughPanel
        isOpen={isWalkthroughOpen}
        onClose={() => setIsWalkthroughOpen(false)}
        card={currentCard}
        onSaveAsCard={(content) => {
          handleCreateFlashcardFromChat(content);
          setTokenUsage(aiProfessor.getSessionUsage());
        }}
        onTokenUsageUpdate={() => setTokenUsage(aiProfessor.getSessionUsage())}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100]"
          style={{ animation: 'toastSlideUp 0.3s ease-out' }}
        >
          <div className="px-5 py-3 bg-[#1e2a24] border border-[#4a7c6f]/40 rounded-xl text-[#8ec4ad] text-sm font-medium shadow-2xl backdrop-blur-sm flex items-center gap-2">
            {toastMessage}
          </div>
        </div>
      )}
      <style>{`
        @keyframes toastSlideUp {
          from { opacity: 0; transform: translate(-50%, 20px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
      `}</style>
    </div>
  );
}