import { useState, useEffect, useRef } from 'react';
import katex from 'katex';
import { fixLatex } from '../utils/fixVectorNotation';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: number;
}

interface ChatPanelProps {
    isOpen: boolean;
    onClose: () => void;
    onSendMessage: (message: string) => Promise<void>;
    onCreateFlashcard: (content: string) => void;
    messages: Message[];
    isTyping: boolean;
    cardTitle: string;
    width: number;
    onResize: (newWidth: number) => void;
}

export default function ChatPanel({ isOpen, onClose, onSendMessage, onCreateFlashcard, messages, isTyping, cardTitle, width, onResize }: ChatPanelProps) {
    const [input, setInput] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const [showScrollButton, setShowScrollButton] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const isUserAtBottomRef = useRef(true);

    const handleScroll = () => {
        if (!containerRef.current) return;
        const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
        const isBottom = scrollHeight - scrollTop - clientHeight < 50;
        isUserAtBottomRef.current = isBottom;
        setShowScrollButton(!isBottom);
    };

    useEffect(() => {
        if (isUserAtBottomRef.current) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, isTyping]);

    useEffect(() => {
        if (isOpen) inputRef.current?.focus();
    }, [isOpen]);

    const handleSend = async () => {
        if (!input.trim() || isSending) return;
        const message = input.trim();
        setInput('');
        setIsSending(true);
        try { await onSendMessage(message); } finally { setIsSending(false); }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
    };

    const renderContent = (text: string): string => {
        // Handle incomplete LaTeX during streaming:
        // If there's an unclosed $$ at the end, hide it until the closing $$ arrives
        let safeText = text;
        const dollarPairs = (safeText.match(/\$\$/g) || []).length;
        if (dollarPairs % 2 !== 0) {
            // Odd number of $$ means one is unclosed — remove everything after the last $$
            const lastIdx = safeText.lastIndexOf('$$');
            safeText = safeText.substring(0, lastIdx);
        }
        // Same for unclosed single $ (but only if not inside $$)
        const remaining = safeText.replace(/\$\$[^$]*\$\$/g, ''); // strip matched display math
        const singleDollars = (remaining.match(/\$/g) || []).length;
        if (singleDollars % 2 !== 0) {
            const lastIdx = safeText.lastIndexOf('$');
            safeText = safeText.substring(0, lastIdx);
        }

        // Display math: $$...$$
        let result = safeText.replace(/\$\$([^$]+)\$\$/g, (_, math) => {
            try {
                const fixed = fixLatex(math.trim());
                console.log('[fixLatex] CP Display:', math.trim(), '->', fixed);
                return `<div class="cp-math-block">${katex.renderToString(fixed, { displayMode: true, throwOnError: false })}</div>`;
            } catch { return `$$${math}$$`; }
        });

        // Inline math: $...$
        result = result.replace(/\$([^$]+)\$/g, (_, math) => {
            try { 
                const fixed = fixLatex(math.trim());
                console.log('[fixLatex] CP Inline:', math.trim(), '->', fixed);
                return katex.renderToString(fixed, { displayMode: false, throwOnError: false }); 
            }
            catch { return `$${math}$`; }
        });

        // Bold
        result = result.replace(/\*\*([^\*]+)\*\*/g, '<strong class="cp-bold">$1</strong>');

        // Italic
        result = result.replace(/\*([^\*\n]+)\*/g, '<em>$1</em>');

        // Code blocks
        result = result.replace(/```([^`]+)```/g, '<pre class="cp-code-block">$1</pre>');

        // Inline code
        result = result.replace(/`([^`]+)`/g, '<code class="cp-inline-code">$1</code>');

        // Headings (order matters: ### before ## before #)
        result = result.replace(/^### (.+)$/gm, '<h3 class="cp-h3">$1</h3>');
        result = result.replace(/^## (.+)$/gm, '<h2 class="cp-h2">$1</h2>');
        result = result.replace(/^# (.+)$/gm, '<h1 class="cp-h1">$1</h1>');

        // Horizontal rules
        result = result.replace(/^---$/gm, '<hr class="cp-divider">');

        // Bullet lists
        result = result.replace(/^[•\-\*] (.+)$/gm, '<li class="cp-li">$1</li>');
        result = result.replace(/((?:<li class="cp-li">.*?<\/li>\s*)+)/g, '<ul class="cp-ul">$1</ul>');

        // Newlines
        result = result.replace(/\n/g, '<br>');

        return result;
    };

    // Resize
    const handleMouseDown = (e: React.MouseEvent) => { setIsResizing(true); e.preventDefault(); };

    useEffect(() => {
        if (!isResizing) return;
        const handleMouseMove = (e: MouseEvent) => {
            const w = window.innerWidth - e.clientX;
            if (w >= 300 && w <= 800) onResize(w);
        };
        const handleMouseUp = () => setIsResizing(false);
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
        return () => { document.removeEventListener('mousemove', handleMouseMove); document.removeEventListener('mouseup', handleMouseUp); };
    }, [isResizing, onResize]);

    if (!isOpen) return null;

    return (
        <>
            {/* Mobile backdrop */}
            <div className="cp-backdrop md:hidden" onClick={onClose} />

            {/* Panel */}
            <div
                className={`cp-panel ${isOpen ? 'cp-panel-open' : 'cp-panel-closed'}`}
                style={{ width: window.innerWidth >= 768 ? `${width}px` : '100%' }}
            >
                {/* Resize handle */}
                <div
                    onMouseDown={handleMouseDown}
                    className={`cp-resize-handle ${isResizing ? 'cp-resize-active' : ''}`}
                />

                {/* Header */}
                <div className="cp-header">
                    <div className="cp-header-left">
                        <div className="cp-avatar">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="cp-title">Tutor</h3>
                            <p className="cp-subtitle">{cardTitle}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="cp-close-btn">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="6 9 12 15 18 9" />
                        </svg>
                    </button>
                </div>

                {/* Messages */}
                <div ref={containerRef} onScroll={handleScroll} className="cp-messages">
                    {showScrollButton && (
                        <button
                            onClick={() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); isUserAtBottomRef.current = true; setShowScrollButton(false); }}
                            className="cp-scroll-btn"
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="6 9 12 15 18 9" />
                            </svg>
                        </button>
                    )}

                    {messages.length === 0 && (
                        <div className="cp-empty">
                            <div className="cp-empty-icon">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                                    <line x1="12" y1="17" x2="12.01" y2="17" />
                                </svg>
                            </div>
                            <p className="cp-empty-title">Ask about this card</p>
                            <p className="cp-empty-sub">I'll break it down step by step.</p>
                        </div>
                    )}

                    {messages.map((msg, index) => (
                        <div key={msg.id} className={`cp-msg-row ${msg.role === 'user' ? 'cp-msg-row-user' : 'cp-msg-row-tutor'}`}>
                            <div className={`cp-bubble ${msg.role === 'user' ? 'cp-bubble-user' : 'cp-bubble-tutor'}`}>
                                {msg.role === 'user' ? (
                                    <p className="cp-user-text">{msg.content}</p>
                                ) : (
                                    <div className="cp-tutor-text" dangerouslySetInnerHTML={{ __html: renderContent(msg.content) }} />
                                )}
                                <span className="cp-timestamp">
                                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>

                            {/* Action buttons — last assistant message only */}
                            {msg.role === 'assistant' && msg.content && index === messages.length - 1 && (
                                <div className="cp-actions">
                                    <button onClick={() => onCreateFlashcard(msg.content)} className="cp-action-btn cp-action-save">
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                            <line x1="12" y1="8" x2="12" y2="16" />
                                            <line x1="8" y1="12" x2="16" y2="12" />
                                        </svg>
                                        Save as Card
                                    </button>
                                    <button onClick={() => onSendMessage("Slow down — explain that last part step by step.")} className="cp-action-btn cp-action-detail">
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <circle cx="11" cy="11" r="8" />
                                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                                            <line x1="11" y1="8" x2="11" y2="14" />
                                            <line x1="8" y1="11" x2="14" y2="11" />
                                        </svg>
                                        Go Deeper
                                    </button>
                                    <button onClick={() => onSendMessage("Can you give me the physical intuition for this?")} className="cp-action-btn cp-action-simplify">
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <circle cx="12" cy="12" r="10" />
                                            <line x1="12" y1="16" x2="12" y2="12" />
                                            <line x1="12" y1="8" x2="12.01" y2="8" />
                                        </svg>
                                        Intuition
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}

                    {isTyping && (
                        <div className="cp-msg-row cp-msg-row-tutor">
                            <div className="cp-bubble cp-bubble-tutor">
                                <div className="cp-typing">
                                    <span /><span /><span />
                                </div>
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="cp-input-area">
                    <div className="cp-input-row">
                        <input
                            ref={inputRef}
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Ask a question..."
                            disabled={isSending}
                            className="cp-input"
                        />
                        <button
                            onClick={handleSend}
                            disabled={!input.trim() || isSending}
                            className="cp-send-btn"
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="22" y1="2" x2="11" y2="13" />
                                <polygon points="22 2 15 22 11 13 2 9 22 2" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&family=DM+Sans:ital,wght@0,400;0,500;0,600;1,400&display=swap');

                /* ── Layout ── */
                .cp-backdrop {
                    position: fixed; inset: 0;
                    background: rgba(10, 14, 20, 0.6);
                    backdrop-filter: blur(6px);
                    z-index: 40;
                    animation: cpFadeIn 0.2s ease-out;
                }

                .cp-panel {
                    position: fixed; right: 0; top: 0; height: 100%;
                    background: #151a24;
                    border-left: 1px solid rgba(100, 120, 140, 0.12);
                    z-index: 50;
                    display: flex; flex-direction: column;
                    transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                    font-family: 'DM Sans', system-ui, sans-serif;
                    box-shadow: -8px 0 32px rgba(0, 0, 0, 0.3);
                }
                .cp-panel-open { transform: translateX(0); }
                .cp-panel-closed { transform: translateX(100%); }

                .cp-resize-handle {
                    position: absolute; left: 0; top: 0; bottom: 0; width: 3px;
                    cursor: ew-resize;
                    transition: background 0.15s;
                }
                .cp-resize-handle:hover, .cp-resize-active { background: rgba(74, 124, 111, 0.5); }

                /* ── Header ── */
                .cp-header {
                    display: flex; align-items: center; justify-content: space-between;
                    padding: 14px 16px;
                    border-bottom: 1px solid rgba(100, 120, 140, 0.1);
                    background: rgba(18, 22, 30, 0.6);
                }

                .cp-header-left {
                    display: flex; align-items: center; gap: 12px;
                }

                .cp-avatar {
                    width: 36px; height: 36px;
                    background: rgba(74, 124, 111, 0.12);
                    border: 1px solid rgba(74, 124, 111, 0.25);
                    border-radius: 10px;
                    display: flex; align-items: center; justify-content: center;
                    color: #6ba58e;
                    flex-shrink: 0;
                }

                .cp-title {
                    font-family: 'Source Serif 4', Georgia, serif;
                    font-size: 1rem; font-weight: 600;
                    color: #e0e5e2; margin: 0;
                    letter-spacing: -0.01em;
                }

                .cp-subtitle {
                    font-size: 0.7rem;
                    color: rgba(160, 175, 170, 0.5);
                    margin: 1px 0 0; font-weight: 400;
                    text-transform: uppercase;
                    letter-spacing: 0.04em;
                    max-width: 220px;
                    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
                }

                .cp-close-btn {
                    width: 32px; height: 32px;
                    display: flex; align-items: center; justify-content: center;
                    border-radius: 8px; border: none; background: none;
                    color: rgba(160, 175, 170, 0.5); cursor: pointer;
                    transition: all 0.15s;
                }
                .cp-close-btn:hover { background: rgba(100, 120, 140, 0.12); color: #c0ccc6; }

                /* ── Messages ── */
                .cp-messages {
                    flex: 1; overflow-y: auto;
                    padding: 16px;
                    display: flex; flex-direction: column; gap: 14px;
                    position: relative;
                    scrollbar-width: thin;
                    scrollbar-color: rgba(74, 124, 111, 0.2) transparent;
                }

                .cp-scroll-btn {
                    position: sticky; bottom: 8px; left: 50%;
                    transform: translateX(-50%);
                    width: 32px; height: 32px;
                    background: #4a7c6f; color: #e8f0ec;
                    border: none; border-radius: 50%; cursor: pointer;
                    display: flex; align-items: center; justify-content: center;
                    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
                    z-index: 5;
                    transition: all 0.15s;
                }
                .cp-scroll-btn:hover { background: #5a8e80; }

                /* ── Empty state ── */
                .cp-empty {
                    text-align: center; margin-top: 48px;
                }
                .cp-empty-icon {
                    width: 48px; height: 48px; margin: 0 auto 14px;
                    background: rgba(74, 124, 111, 0.08);
                    border: 1px solid rgba(74, 124, 111, 0.15);
                    border-radius: 12px;
                    display: flex; align-items: center; justify-content: center;
                    color: #6ba58e;
                }
                .cp-empty-title {
                    font-family: 'Source Serif 4', Georgia, serif;
                    font-size: 0.95rem; font-weight: 600;
                    color: #b0bdb6; margin: 0;
                }
                .cp-empty-sub {
                    font-size: 0.78rem; color: rgba(160, 175, 170, 0.4);
                    margin: 4px 0 0;
                }

                /* ── Message rows ── */
                .cp-msg-row { display: flex; flex-direction: column; }
                .cp-msg-row-user { align-items: flex-end; }
                .cp-msg-row-tutor { align-items: flex-start; }

                .cp-bubble {
                    max-width: 88%;
                    padding: 10px 14px;
                    border-radius: 14px;
                    position: relative;
                }

                .cp-bubble-user {
                    background: #3d6b5e;
                    border: 1px solid rgba(74, 124, 111, 0.3);
                    border-bottom-right-radius: 4px;
                }

                .cp-bubble-tutor {
                    background: rgba(30, 36, 48, 0.8);
                    border: 1px solid rgba(100, 120, 140, 0.1);
                    border-bottom-left-radius: 4px;
                }

                .cp-user-text {
                    font-size: 0.88rem; line-height: 1.55;
                    color: #e8f0ec; margin: 0;
                    white-space: pre-wrap;
                }

                .cp-tutor-text {
                    font-size: 0.88rem; line-height: 1.7;
                    color: #c0ccc6;
                }

                .cp-timestamp {
                    display: block;
                    font-size: 0.62rem;
                    color: rgba(160, 175, 170, 0.3);
                    margin-top: 4px;
                }

                /* ── Tutor text formatting ── */
                .cp-bold {
                    font-weight: 600;
                    color: #e0e5e2;
                }

                .cp-h1 {
                    font-family: 'Source Serif 4', Georgia, serif;
                    font-size: 1.05rem; font-weight: 600;
                    color: #8ec4ad;
                    margin: 14px 0 6px;
                }

                .cp-h2 {
                    font-family: 'Source Serif 4', Georgia, serif;
                    font-size: 0.98rem; font-weight: 600;
                    color: #8ec4ad;
                    margin: 12px 0 4px;
                }

                .cp-h3 {
                    font-size: 0.9rem; font-weight: 600;
                    color: #8ec4ad;
                    margin: 10px 0 4px;
                }

                .cp-divider {
                    border: none;
                    border-top: 1px solid rgba(100, 120, 140, 0.12);
                    margin: 10px 0;
                }

                .cp-math-block {
                    display: block;
                    margin: 10px 0;
                    padding: 10px 14px;
                    background: rgba(74, 124, 111, 0.06);
                    border-left: 2px solid rgba(74, 124, 111, 0.3);
                    border-radius: 0 6px 6px 0;
                    overflow-x: auto;
                }

                .cp-tutor-text .katex { color: #8ec4ad; }

                .cp-ul {
                    margin: 6px 0; padding-left: 18px;
                    list-style: none;
                }
                .cp-li {
                    position: relative; padding-left: 2px;
                    margin: 3px 0; line-height: 1.55;
                }
                .cp-li::before {
                    content: "·"; position: absolute; left: -12px;
                    color: #6ba58e; font-weight: bold; font-size: 1.2em;
                }

                .cp-code-block {
                    display: block;
                    background: rgba(20, 26, 36, 0.8);
                    border: 1px solid rgba(100, 120, 140, 0.12);
                    border-radius: 8px;
                    padding: 8px 12px; margin: 8px 0;
                    font-family: 'JetBrains Mono', 'Fira Code', monospace;
                    font-size: 0.8rem; line-height: 1.5;
                    white-space: pre-wrap;
                    color: #a0b0a8;
                }

                .cp-inline-code {
                    background: rgba(74, 124, 111, 0.1);
                    border: 1px solid rgba(74, 124, 111, 0.15);
                    border-radius: 4px;
                    padding: 0 4px;
                    font-family: 'JetBrains Mono', monospace;
                    font-size: 0.85em;
                    color: #8ec4ad;
                }

                /* ── Action buttons ── */
                .cp-actions {
                    display: flex; gap: 6px;
                    margin-top: 8px; margin-left: 2px;
                    animation: cpFadeIn 0.3s ease-out;
                }

                .cp-action-btn {
                    display: flex; align-items: center; gap: 5px;
                    padding: 5px 10px;
                    font-family: 'DM Sans', system-ui, sans-serif;
                    font-size: 0.7rem; font-weight: 500;
                    border-radius: 8px; border: 1px solid;
                    cursor: pointer;
                    transition: all 0.15s;
                    background: transparent;
                }
                .cp-action-btn:hover { transform: translateY(-1px); }

                .cp-action-save {
                    color: #6ba58e;
                    border-color: rgba(74, 124, 111, 0.2);
                }
                .cp-action-save:hover { background: rgba(74, 124, 111, 0.08); }

                .cp-action-detail {
                    color: #7a9cb8;
                    border-color: rgba(100, 140, 170, 0.2);
                }
                .cp-action-detail:hover { background: rgba(100, 140, 170, 0.08); }

                .cp-action-simplify {
                    color: #b8a07a;
                    border-color: rgba(170, 140, 100, 0.2);
                }
                .cp-action-simplify:hover { background: rgba(170, 140, 100, 0.08); }

                /* ── Typing indicator ── */
                .cp-typing {
                    display: flex; gap: 4px;
                    padding: 4px 0;
                }
                .cp-typing span {
                    width: 5px; height: 5px;
                    background: #4a7c6f; border-radius: 50%;
                    opacity: 0.4;
                    animation: cpTypingDot 1.2s ease-in-out infinite;
                }
                .cp-typing span:nth-child(2) { animation-delay: 0.15s; }
                .cp-typing span:nth-child(3) { animation-delay: 0.3s; }

                /* ── Input area ── */
                .cp-input-area {
                    padding: 12px 16px;
                    border-top: 1px solid rgba(100, 120, 140, 0.1);
                    background: rgba(18, 22, 30, 0.5);
                }

                .cp-input-row {
                    display: flex; gap: 8px;
                }

                .cp-input {
                    flex: 1;
                    background: rgba(30, 36, 48, 0.6);
                    border: 1px solid rgba(100, 120, 140, 0.12);
                    border-radius: 10px;
                    padding: 10px 14px;
                    font-family: 'DM Sans', system-ui, sans-serif;
                    font-size: 0.88rem;
                    color: #d0dcd6;
                    outline: none;
                    transition: border-color 0.15s;
                }
                .cp-input::placeholder { color: rgba(160, 175, 170, 0.3); }
                .cp-input:focus { border-color: rgba(74, 124, 111, 0.4); }
                .cp-input:disabled { opacity: 0.5; }

                .cp-send-btn {
                    width: 42px; height: 42px; flex-shrink: 0;
                    background: #4a7c6f;
                    border: none; border-radius: 10px;
                    color: #e8f0ec; cursor: pointer;
                    display: flex; align-items: center; justify-content: center;
                    transition: all 0.15s;
                    box-shadow: 0 2px 6px rgba(74, 124, 111, 0.2);
                }
                .cp-send-btn:hover { background: #5a8e80; }
                .cp-send-btn:active { transform: scale(0.95); }
                .cp-send-btn:disabled { opacity: 0.4; cursor: default; transform: none; }

                /* ── Animations ── */
                @keyframes cpFadeIn {
                    from { opacity: 0; } to { opacity: 1; }
                }
                @keyframes cpTypingDot {
                    0%, 80%, 100% { opacity: 0.3; transform: translateY(0); }
                    40% { opacity: 0.8; transform: translateY(-3px); }
                }
            `}</style>
        </>
    );
}