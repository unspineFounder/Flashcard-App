import { useState, useEffect, useRef } from 'react';

interface CreateFlashcardModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreate: (title: string, front: string, back: string) => void;
    initialBack?: string; // Pre-fill from AI response
}

export default function CreateFlashcardModal({
    isOpen,
    onClose,
    onCreate,
    initialBack = '',
}: CreateFlashcardModalProps) {
    const [title, setTitle] = useState('');
    const [front, setFront] = useState('');
    const [back, setBack] = useState('');
    const titleRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isOpen) {
            setTitle('');
            setFront('');
            setBack(initialBack);
            setTimeout(() => titleRef.current?.focus(), 100);
        }
    }, [isOpen, initialBack]);

    const handleCreate = () => {
        if (title.trim() && front.trim() && back.trim()) {
            onCreate(title.trim(), front.trim(), back.trim());
            onClose();
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') {
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] animate-fadeIn"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg z-[60] animate-scaleIn">
                <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-emerald-500/30 rounded-2xl shadow-2xl overflow-hidden">
                    {/* Header */}
                    <div className="p-5 border-b border-white/10">
                        <h2 className="text-xl font-bold text-white flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                    <line x1="12" y1="8" x2="12" y2="16" />
                                    <line x1="8" y1="12" x2="16" y2="12" />
                                </svg>
                            </div>
                            Create Flashcard
                        </h2>
                        <p className="text-sm text-slate-400 mt-2">
                            Turn this AI response into a new flashcard
                        </p>
                    </div>

                    {/* Form */}
                    <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar" onKeyDown={handleKeyDown}>
                        <div>
                            <label className="block text-sm font-medium text-emerald-300 mb-2">
                                Card Title *
                            </label>
                            <input
                                ref={titleRef}
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g., Entropy in Isolated Systems"
                                className="w-full px-4 py-3 bg-slate-900 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-emerald-300 mb-2">
                                Question (Front) *
                            </label>
                            <textarea
                                value={front}
                                onChange={(e) => setFront(e.target.value)}
                                placeholder="Write the question or prompt..."
                                rows={3}
                                className="w-full px-4 py-3 bg-slate-900 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 transition-colors resize-none"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-emerald-300 mb-2">
                                Answer (Back) *
                            </label>
                            <textarea
                                value={back}
                                onChange={(e) => setBack(e.target.value)}
                                placeholder="The answer or explanation..."
                                rows={5}
                                className="w-full px-4 py-3 bg-slate-900 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 transition-colors resize-none"
                            />
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="p-5 pt-0 flex gap-3">
                        <button
                            onClick={onClose}
                            className="flex-1 py-3 px-4 bg-slate-800 border border-white/10 rounded-xl text-slate-300 font-medium hover:bg-slate-700 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleCreate}
                            disabled={!title.trim() || !front.trim() || !back.trim()}
                            className="flex-1 py-3 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-xl text-white font-bold hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            Create Card
                        </button>
                    </div>
                </div>
            </div>

            <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: translate(-50%, -50%) scale(0.95); }
          to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
        }
        .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
        .animate-scaleIn { animation: scaleIn 0.2s ease-out; }
      `}</style>
        </>
    );
}
