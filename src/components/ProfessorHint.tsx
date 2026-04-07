import { useEffect, useState } from 'react';
import katex from 'katex';
import { fixLatex } from '../utils/fixVectorNotation';

interface ProfessorHintProps {
    hint: string;
    onTryAgain: () => void;
    onShowAnswer: () => void;
    isVisible: boolean;
}

export default function ProfessorHint({ hint, onTryAgain, onShowAnswer, isVisible }: ProfessorHintProps) {
    const [displayedText, setDisplayedText] = useState('');
    const [isTyping, setIsTyping] = useState(true);

    // Typewriter effect
    useEffect(() => {
        if (!isVisible || !hint) {
            setDisplayedText('');
            setIsTyping(true);
            return;
        }

        let currentIndex = 0;
        setDisplayedText('');
        setIsTyping(true);

        const interval = setInterval(() => {
            if (currentIndex < hint.length) {
                setDisplayedText(hint.substring(0, currentIndex + 1));
                currentIndex++;
            } else {
                setIsTyping(false);
                clearInterval(interval);
            }
        }, 15);

        return () => clearInterval(interval);
    }, [hint, isVisible]);

    // Render LaTeX math expressions
    const renderMath = (text: string): string => {
        let safeText = text;
        
        // Handle incomplete LaTeX during typewriter: hide unclosed $$ blocks
        const dollarPairs = (safeText.match(/\$\$/g) || []).length;
        if (dollarPairs % 2 !== 0) {
            const lastIdx = safeText.lastIndexOf('$$');
            safeText = safeText.substring(0, lastIdx);
        }
        const remaining = safeText.replace(/\$\$[^$]*\$\$/g, '');
        const singleDollars = (remaining.match(/\$/g) || []).length;
        if (singleDollars % 2 !== 0) {
            const lastIdx = safeText.lastIndexOf('$');
            safeText = safeText.substring(0, lastIdx);
        }

        // Display math: $$...$$
        let result = safeText.replace(/\$\$([^$]+)\$\$/g, (_, math) => {
            try {
                const fixed = fixLatex(math.trim());
                console.log('[fixLatex] Hint Display:', math.trim(), '->', fixed);
                return `<span class="hint-math-display">${katex.renderToString(fixed, { displayMode: true, throwOnError: false })}</span>`;
            } catch {
                return `$$${math}$$`;
            }
        });
        // Inline math: $...$
        result = result.replace(/\$([^$]+)\$/g, (_, math) => {
            try {
                const fixed = fixLatex(math.trim());
                console.log('[fixLatex] Hint Inline:', math.trim(), '->', fixed);
                return katex.renderToString(fixed, { displayMode: false, throwOnError: false });
            } catch {
                return `$${math}$`;
            }
        });
        // Bold: **...**
        result = result.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        return result;
    };

    if (!isVisible) return null;

    return (
        <>
            {/* Backdrop */}
            <div className="prof-hint-backdrop" />

            {/* Modal */}
            <div className="prof-hint-overlay">
                <div className="prof-hint-card">
                    {/* Subtle top accent line */}
                    <div className="prof-hint-accent" />

                    {/* Header */}
                    <div className="prof-hint-header">
                        <div className="prof-hint-icon">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10" />
                                <path d="M12 16v-4" />
                                <path d="M12 8h.01" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="prof-hint-title">Hint</h3>
                            <p className="prof-hint-subtitle">Let's think about this differently.</p>
                        </div>
                    </div>

                    {/* Divider */}
                    <div className="prof-hint-divider" />

                    {/* Hint Text */}
                    <div className="prof-hint-body">
                        <div
                            className="prof-hint-text"
                            dangerouslySetInnerHTML={{ __html: renderMath(displayedText) }}
                        />
                        {isTyping && <span className="prof-hint-cursor" />}
                    </div>

                    {/* Action Buttons */}
                    {!isTyping && (
                        <div className="prof-hint-actions">
                            <button
                                onClick={onTryAgain}
                                className="prof-hint-btn prof-hint-btn-primary"
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="1 4 1 10 7 10" />
                                    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                                </svg>
                                Try Again
                            </button>
                            <button
                                onClick={onShowAnswer}
                                className="prof-hint-btn prof-hint-btn-secondary"
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                                    <circle cx="12" cy="12" r="3" />
                                </svg>
                                Show Answer
                            </button>
                        </div>
                    )}

                    {/* Typing indicator */}
                    {isTyping && (
                        <div className="prof-hint-typing">
                            <span /><span /><span />
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&family=DM+Sans:wght@400;500;600&display=swap');

                .prof-hint-backdrop {
                    position: fixed;
                    inset: 0;
                    background: rgba(15, 20, 30, 0.7);
                    backdrop-filter: blur(8px);
                    z-index: 40;
                    animation: hintFadeIn 0.25s ease-out;
                }

                .prof-hint-overlay {
                    position: fixed;
                    inset: 0;
                    z-index: 50;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 1.5rem;
                    animation: hintSlideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1);
                }

                .prof-hint-card {
                    background: #1a1f2e;
                    border: 1px solid rgba(120, 140, 170, 0.15);
                    border-radius: 16px;
                    max-width: 520px;
                    width: 100%;
                    padding: 0;
                    position: relative;
                    overflow: hidden;
                    box-shadow:
                        0 4px 24px rgba(0, 0, 0, 0.4),
                        0 0 0 1px rgba(255, 255, 255, 0.03) inset;
                }

                .prof-hint-accent {
                    height: 3px;
                    background: linear-gradient(90deg, #4a7c6f, #6ba58e, #4a7c6f);
                    opacity: 0.8;
                }

                .prof-hint-header {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    padding: 20px 24px 0;
                }

                .prof-hint-icon {
                    width: 42px;
                    height: 42px;
                    background: rgba(74, 124, 111, 0.12);
                    border: 1px solid rgba(74, 124, 111, 0.25);
                    border-radius: 10px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #6ba58e;
                    flex-shrink: 0;
                }

                .prof-hint-title {
                    font-family: 'Source Serif 4', Georgia, serif;
                    font-size: 1.25rem;
                    font-weight: 600;
                    color: #e8ece9;
                    margin: 0;
                    letter-spacing: -0.01em;
                }

                .prof-hint-subtitle {
                    font-family: 'DM Sans', system-ui, sans-serif;
                    font-size: 0.82rem;
                    color: rgba(180, 195, 190, 0.6);
                    margin: 2px 0 0;
                    font-weight: 400;
                }

                .prof-hint-divider {
                    height: 1px;
                    background: rgba(120, 140, 170, 0.1);
                    margin: 16px 24px 0;
                }

                .prof-hint-body {
                    padding: 20px 24px 24px;
                    min-height: 100px;
                }

                .prof-hint-text {
                    font-family: 'DM Sans', system-ui, sans-serif;
                    font-size: 0.95rem;
                    line-height: 1.7;
                    color: #c8d0cc;
                    letter-spacing: 0.005em;
                }

                .prof-hint-text strong {
                    color: #e8ece9;
                    font-weight: 600;
                }

                .prof-hint-text .katex {
                    color: #8ec4ad;
                }

                .prof-hint-text .hint-math-display {
                    display: block;
                    margin: 14px 0;
                    padding: 12px 16px;
                    background: rgba(74, 124, 111, 0.06);
                    border-left: 2px solid rgba(74, 124, 111, 0.3);
                    border-radius: 0 8px 8px 0;
                }

                .prof-hint-cursor {
                    display: inline-block;
                    width: 2px;
                    height: 1em;
                    background: #6ba58e;
                    margin-left: 2px;
                    vertical-align: text-bottom;
                    animation: cursorBlink 0.8s ease-in-out infinite;
                }

                .prof-hint-actions {
                    display: flex;
                    gap: 10px;
                    padding: 0 24px 24px;
                    animation: hintFadeIn 0.3s ease-out;
                }

                .prof-hint-btn {
                    flex: 1;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    padding: 11px 16px;
                    border-radius: 10px;
                    font-family: 'DM Sans', system-ui, sans-serif;
                    font-size: 0.88rem;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.15s ease;
                    border: none;
                    letter-spacing: 0.01em;
                }

                .prof-hint-btn:active {
                    transform: scale(0.97);
                }

                .prof-hint-btn-primary {
                    background: #4a7c6f;
                    color: #e8f0ec;
                    box-shadow: 0 2px 8px rgba(74, 124, 111, 0.25);
                }

                .prof-hint-btn-primary:hover {
                    background: #5a8e80;
                }

                .prof-hint-btn-secondary {
                    background: rgba(120, 140, 160, 0.1);
                    border: 1px solid rgba(120, 140, 160, 0.15);
                    color: #9aa8a2;
                }

                .prof-hint-btn-secondary:hover {
                    background: rgba(120, 140, 160, 0.18);
                    color: #c0ccc6;
                }

                .prof-hint-typing {
                    display: flex;
                    gap: 5px;
                    justify-content: center;
                    padding: 0 0 20px;
                }

                .prof-hint-typing span {
                    width: 5px;
                    height: 5px;
                    background: #4a7c6f;
                    border-radius: 50%;
                    opacity: 0.4;
                    animation: typingDot 1.2s ease-in-out infinite;
                }

                .prof-hint-typing span:nth-child(2) {
                    animation-delay: 0.15s;
                }

                .prof-hint-typing span:nth-child(3) {
                    animation-delay: 0.3s;
                }

                @keyframes hintFadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }

                @keyframes hintSlideUp {
                    from {
                        opacity: 0;
                        transform: translateY(12px) scale(0.98);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                @keyframes cursorBlink {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0; }
                }

                @keyframes typingDot {
                    0%, 80%, 100% { opacity: 0.3; transform: translateY(0); }
                    40% { opacity: 0.8; transform: translateY(-4px); }
                }
            `}</style>
        </>
    );
}