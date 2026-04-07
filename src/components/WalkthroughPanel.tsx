import { useState, useEffect, useRef } from 'react';
import { aiProfessor } from '../services/aiProfessor';
import katex from 'katex';
import { fixLatex } from '../utils/fixVectorNotation';

interface Card {
    title: string;
    front: string;
    back: string;
}

interface WalkthroughPanelProps {
    isOpen: boolean;
    onClose: () => void;
    card: Card | null;
    onSaveAsCard: (content: string) => void;
    onTokenUsageUpdate?: () => void;
}

export function WalkthroughPanel({ isOpen, onClose, card, onSaveAsCard, onTokenUsageUpdate }: WalkthroughPanelProps) {
    const [content, setContent] = useState('');
    const [isStreaming, setIsStreaming] = useState(false);
    const [hasFinished, setHasFinished] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const [lastCardId, setLastCardId] = useState<string | null>(null);

    // Keep a stable reference to the latest callback to avoid infinite loops from unmemoized parent props
    const onTokenUsageUpdateRef = useRef(onTokenUsageUpdate);
    useEffect(() => {
        onTokenUsageUpdateRef.current = onTokenUsageUpdate;
    }, [onTokenUsageUpdate]);

    // Trigger the stream setup when opening for a new card
    useEffect(() => {
        if (isOpen && card && lastCardId !== card.front) {
            setLastCardId(card.front);
        }
    }, [isOpen, card, lastCardId]);

    // Handle the actual stream separately from visibility
    useEffect(() => {
        if (!card || lastCardId !== card.front) {
            return;
        }

        let isMounted = true;
        const startStream = async () => {
            setContent('');
            setHasFinished(false);
            setIsStreaming(true);

            const finalResult = await aiProfessor.walkthroughStream(card, (chunk: string) => {
                if (isMounted) {
                    setContent(chunk);
                    // Light scroll to bottom effect during stream
                    if (scrollRef.current) {
                        const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
                        // Determine if user is mostly near bottom tracking the stream
                        if (scrollHeight - scrollTop - clientHeight < 100) {
                            scrollRef.current.scrollTo({ top: scrollHeight, behavior: 'smooth' });
                        }
                    }
                }
            });

            if (isMounted) {
                if (finalResult) {
                    setContent(prev => prev || finalResult);
                }
                setIsStreaming(false);
                setHasFinished(true);
                if (onTokenUsageUpdateRef.current) onTokenUsageUpdateRef.current();
            }
        };

        startStream();

        return () => {
            isMounted = false;
        };
    }, [lastCardId, card]);

    const renderContent = (text: string): string => {
        let result = text;

        // 1. Handle display math: $$...$$
        // We handle closed pairs first
        result = result.replace(/\$\$([\s\S]+?)\$\$/g, (_, math) => {
            try {
                const fixed = fixLatex(math.trim());
                console.log('[fixLatex] WP Display:', math.trim(), '->', fixed);
                return `<div class="wp-math-block">${katex.renderToString(fixed, { displayMode: true, throwOnError: false })}</div>`;
            } catch { return `$$${math}$$`; }
        });

        // Handle partial display math at the end (if string ends with unclosed $$)
        const displayParts = result.split('$$');
        if (displayParts.length > 1 && displayParts.length % 2 === 0) {
            const math = displayParts.pop() || '';
            try {
                const fixed = fixLatex(math.trim());
                console.log('[fixLatex] WP Display Part:', math.trim(), '->', fixed);
                const rendered = `<div class="wp-math-block">${katex.renderToString(fixed, { displayMode: true, throwOnError: false })}</div>`;
                result = displayParts.join('$$') + rendered;
            } catch {
                result = displayParts.join('$$') + '$$' + math;
            }
        }

        // 2. Inline math: $...$
        result = result.replace(/\$([^$]+?)\$/g, (_, math) => {
            try { 
                const fixed = fixLatex(math.trim());
                console.log('[fixLatex] WP Inline:', math.trim(), '->', fixed);
                return katex.renderToString(fixed, { displayMode: false, throwOnError: false }); 
            }
            catch { return `$${math}$`; }
        });

        // Handle partial inline math at the end
        const inlineParts = result.split('$');
        if (inlineParts.length > 1 && inlineParts.length % 2 === 0) {
            const math = inlineParts.pop() || '';
            // Only attempt if it's reasonable length and no newlines
            if (math.length < 100 && !math.includes('\n')) {
                try {
                    const fixed = fixLatex(math.trim());
                    console.log('[fixLatex] WP Inline Part:', math.trim(), '->', fixed);
                    const rendered = katex.renderToString(fixed, { displayMode: false, throwOnError: false });
                    result = inlineParts.join('$') + rendered;
                } catch {
                    result = inlineParts.join('$') + '$' + math;
                }
            } else {
                result = inlineParts.join('$') + '$' + math;
            }
        }

        // 3. Bold
        result = result.replace(/\*\*([^\*]+)\*\*/g, '<strong class="wp-bold">$1</strong>');

        // 4. Italic
        result = result.replace(/\*([^\*\n]+)\*/g, '<em>$1</em>');

        // 5. Code blocks
        result = result.replace(/```([^`]+)```/g, '<pre class="wp-code-block">$1</pre>');

        // 6. Inline code
        result = result.replace(/`([^`]+)`/g, '<code class="wp-inline-code">$1</code>');

        // 7. Headings
        result = result.replace(/^## (.+)$/gm, '<h2 class="wp-h2">$1</h2>');

        // 8. Horizontal rules
        result = result.replace(/^---$/gm, '<hr class="wp-divider">');

        // 9. Bullet lists
        result = result.replace(/^[•\-\*] (.+)$/gm, '<li class="wp-li">$1</li>');
        result = result.replace(/((?:<li class="wp-li">.*?<\/li>\s*)+)/g, '<ul class="wp-ul">$1</ul>');

        // 10. Newlines
        result = result.replace(/\n/g, '<br>');

        return result;
    };

    if (!isOpen || !card) return null;

    return (
        <div className="wp-overlay">
            <div className="wp-container">
                {/* Header */}
                <div className="wp-header">
                    <button onClick={onClose} className="wp-back-btn">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="19" y1="12" x2="5" y2="12" />
                            <polyline points="12 19 5 12 12 5" />
                        </svg>
                        Back to card
                    </button>
                    <h1 className="wp-title">{card.title}</h1>
                    <div className="w-[100px]" /> {/* Spacer for centering */}
                </div>

                {/* Content Stream */}
                <div className="wp-content-area" ref={scrollRef}>
                    <div className="wp-content" dangerouslySetInnerHTML={{ __html: renderContent(content) }} />

                    {isStreaming && (
                        <div className="wp-typing">
                            <span /><span /><span />
                        </div>
                    )}

                    {hasFinished && (
                        <div className="wp-actions">
                            <button onClick={onClose} className="wp-btn-gotit">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                    <polyline points="22 4 12 14.01 9 11.01" />
                                </svg>
                                Got it — back to card
                            </button>
                            <button
                                onClick={() => onSaveAsCard(content)}
                                className="wp-btn-save"
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                                    <polyline points="17 21 17 13 7 13 7 21" />
                                    <polyline points="7 3 7 8 15 8" />
                                </svg>
                                Save key points as card
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,700&family=DM+Sans:wght@400;500;600;700&display=swap');

                .wp-overlay {
                    position: fixed;
                    top: 0;
                    right: 0;
                    bottom: 0;
                    left: 0;
                    background: #0f1318;
                    z-index: 99;
                    display: flex;
                    flex-direction: column;
                    animation: wpFadeIn 0.3s ease-out;
                }

                .wp-container {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    width: 100%;
                    max-width: 680px;
                    margin: 0 auto;
                    height: 100%;
                }

                .wp-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 24px 16px;
                    border-bottom: 1px solid rgba(100, 120, 140, 0.08);
                }

                .wp-back-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    background: none;
                    border: 1px solid rgba(100, 120, 140, 0.2);
                    padding: 6px 12px;
                    border-radius: 8px;
                    color: #7a8882;
                    font-family: 'DM Sans', system-ui, sans-serif;
                    font-size: 0.85rem;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.15s;
                    width: max-content;
                }
                .wp-back-btn:hover {
                    background: rgba(100, 120, 140, 0.08);
                    color: #b0bdb6;
                }

                .wp-title {
                    font-family: 'Source Serif 4', Georgia, serif;
                    font-size: 1.1rem;
                    font-weight: 600;
                    color: #c0ccc6;
                    margin: 0;
                    text-align: center;
                    flex: 1;
                }

                .wp-content-area {
                    flex: 1;
                    overflow-y: auto;
                    padding: 32px 16px 80px;
                    scrollbar-width: thin;
                    scrollbar-color: rgba(74, 124, 111, 0.15) transparent;
                }

                .wp-content {
                    font-family: 'DM Sans', system-ui, sans-serif;
                    font-size: 0.92rem;
                    color: #c0ccc6;
                    line-height: 1.75;
                }

                .wp-h2 {
                    font-family: 'Source Serif 4', Georgia, serif;
                    font-size: 1.25rem;
                    font-weight: 600;
                    color: #8ec4ad;
                    margin: 32px 0 16px;
                    border-bottom: 1px solid rgba(74, 124, 111, 0.15);
                    padding-bottom: 8px;
                }

                .wp-h2:first-child {
                    margin-top: 0;
                }

                .wp-bold {
                    font-weight: 600;
                    color: #e0e5e2;
                }

                .wp-divider {
                    border: none;
                    border-top: 1px dashed rgba(100, 120, 140, 0.2);
                    margin: 32px 0;
                }

                .wp-math-block {
                    display: block;
                    margin: 20px 0;
                    padding: 24px 20px;
                    background: rgba(74, 124, 111, 0.05);
                    border-left: 2px solid rgba(74, 124, 111, 0.3);
                    border-radius: 0 8px 8px 0;
                    overflow-x: auto;
                    line-height: normal;
                }
                
                .wp-math-block .katex-display {
                    margin: 0 !important;
                    padding: 4px 0;
                }

                .wp-content .katex { color: #8ec4ad; line-height: normal; }

                .wp-ul {
                    margin: 16px 0;
                    padding-left: 24px;
                    list-style: none;
                }

                .wp-li {
                    position: relative;
                    margin: 8px 0;
                    line-height: 1.6;
                }
                .wp-li::before {
                    content: "•";
                    position: absolute;
                    left: -18px;
                    color: #6ba58e;
                    font-weight: bold;
                    font-size: 1.2em;
                }

                .wp-code-block {
                    display: block;
                    background: rgba(20, 26, 36, 0.8);
                    border: 1px solid rgba(100, 120, 140, 0.12);
                    border-radius: 8px;
                    padding: 12px 16px;
                    margin: 16px 0;
                    font-family: 'JetBrains Mono', monospace;
                    font-size: 0.85rem;
                    line-height: 1.6;
                    white-space: pre-wrap;
                    color: #a0b0a8;
                }

                .wp-inline-code {
                    background: rgba(74, 124, 111, 0.1);
                    border: 1px solid rgba(74, 124, 111, 0.15);
                    border-radius: 4px;
                    padding: 2px 6px;
                    font-family: 'JetBrains Mono', monospace;
                    font-size: 0.85em;
                    color: #8ec4ad;
                }

                .wp-typing {
                    display: flex;
                    gap: 6px;
                    padding: 16px 0;
                    margin-top: 16px;
                }
                .wp-typing span {
                    width: 6px;
                    height: 6px;
                    background: #6ba58e;
                    border-radius: 50%;
                    opacity: 0.4;
                    animation: wpTypingDot 1.2s ease-in-out infinite;
                }
                .wp-typing span:nth-child(2) { animation-delay: 0.15s; }
                .wp-typing span:nth-child(3) { animation-delay: 0.3s; }

                .wp-actions {
                    display: flex;
                    gap: 16px;
                    margin-top: 48px;
                    animation: wpFadeIn 0.5s ease-out;
                    justify-content: center;
                }

                .wp-btn-gotit {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    background: #4a7c6f;
                    color: #e8f0ec;
                    border: none;
                    border-radius: 10px;
                    padding: 12px 24px;
                    font-family: 'DM Sans', system-ui, sans-serif;
                    font-size: 0.9rem;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                    box-shadow: 0 4px 12px rgba(74, 124, 111, 0.2);
                }
                .wp-btn-gotit:hover {
                    background: #5a8e80;
                    transform: translateY(-2px);
                }

                .wp-btn-save {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    background: transparent;
                    color: #b0bdb6;
                    border: 1px solid rgba(100, 120, 140, 0.3);
                    border-radius: 10px;
                    padding: 12px 24px;
                    font-family: 'DM Sans', system-ui, sans-serif;
                    font-size: 0.9rem;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                }
                .wp-btn-save:hover {
                    background: rgba(100, 120, 140, 0.08);
                    color: #e0e5e2;
                }

                @keyframes wpFadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                @keyframes wpTypingDot {
                    0%, 80%, 100% { opacity: 0.3; transform: translateY(0); }
                    40% { opacity: 0.8; transform: translateY(-4px); }
                }
            `}</style>
        </div>
    );
}
