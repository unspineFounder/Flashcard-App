import { useState } from 'react';
import type { PortfolioMetadata } from '../types/portfolioTypes';

interface PortfolioSidebarProps {
    portfolios: PortfolioMetadata[];
    currentPortfolioId: string | null;
    onLoad: (id: string) => void;
    onSaveNew: () => void;
    onCreateNew: () => void;
    onRename: (id: string, newName: string) => void;
    onDelete: (id: string) => void;
    isCollapsed: boolean;
    onToggleCollapse: () => void;
}

const FolderIcon = () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
);

const PlusIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="5" x2="12" y2="19" />
        <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
);

const MoreIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="1" />
        <circle cx="19" cy="12" r="1" />
        <circle cx="5" cy="12" r="1" />
    </svg>
);

const ImportIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
);

const ChevronIcon = ({ direction }: { direction: 'left' | 'right' }) => (
    <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transform: direction === 'left' ? 'rotate(180deg)' : 'none' }}
    >
        <polyline points="9 18 15 12 9 6" />
    </svg>
);

export default function PortfolioSidebar({
    portfolios,
    currentPortfolioId,
    onLoad,
    onSaveNew,
    onCreateNew,
    onRename,
    onDelete,
    isCollapsed,
    onToggleCollapse,
}: PortfolioSidebarProps) {
    const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editName, setEditName] = useState('');

    const handleStartRename = (portfolio: PortfolioMetadata) => {
        setEditingId(portfolio.id);
        setEditName(portfolio.name);
        setMenuOpenId(null);
    };

    const handleConfirmRename = () => {
        if (editingId && editName.trim()) {
            onRename(editingId, editName.trim());
        }
        setEditingId(null);
        setEditName('');
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleConfirmRename();
        } else if (e.key === 'Escape') {
            setEditingId(null);
            setEditName('');
        }
    };

    const formatDate = (timestamp: number) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays}d ago`;
        return date.toLocaleDateString();
    };

    if (isCollapsed) {
        return (
            <div className="ps-collapsed">
                <button onClick={onToggleCollapse} className="ps-icon-btn" title="Expand portfolios">
                    <ChevronIcon direction="right" />
                </button>
                <button onClick={onSaveNew} className="ps-icon-btn ps-icon-accent" title="Save to portfolio">
                    <PlusIcon />
                </button>
                <button onClick={onCreateNew} className="ps-icon-btn" title="New portfolio">
                    <ImportIcon />
                </button>
                <div className="ps-collapsed-list">
                    {portfolios.slice(0, 8).map((p) => (
                        <button
                            key={p.id}
                            onClick={() => onLoad(p.id)}
                            className={`ps-collapsed-item ${currentPortfolioId === p.id ? 'ps-collapsed-active' : ''}`}
                            title={p.name}
                        >
                            {p.name.charAt(0).toUpperCase()}
                        </button>
                    ))}
                </div>

                <style>{collapsedStyles}</style>
            </div>
        );
    }

    return (
        <aside className="ps-sidebar">
            {/* Header */}
            <div className="ps-header">
                <div className="ps-header-left">
                    <FolderIcon />
                    <span className="ps-header-title">Portfolios</span>
                </div>
                <button onClick={onToggleCollapse} className="ps-collapse-btn" title="Collapse">
                    <ChevronIcon direction="left" />
                </button>
            </div>

            {/* Actions */}
            <div className="ps-actions">
                <button onClick={onSaveNew} className="ps-save-btn">
                    <PlusIcon />
                    Save Current
                </button>
                <button onClick={onCreateNew} className="ps-new-btn">
                    <ImportIcon />
                    New
                </button>
            </div>

            {/* Portfolio List */}
            <div className="ps-list">
                {portfolios.length === 0 ? (
                    <div className="ps-empty">
                        <p>No portfolios yet.</p>
                        <p>Import cards, then save them here.</p>
                    </div>
                ) : (
                    portfolios.map((portfolio) => (
                        <div
                            key={portfolio.id}
                            className={`ps-item ${currentPortfolioId === portfolio.id ? 'ps-item-active' : ''}`}
                        >
                            {editingId === portfolio.id ? (
                                <div className="ps-rename">
                                    <input
                                        type="text"
                                        value={editName}
                                        onChange={(e) => setEditName(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        onBlur={handleConfirmRename}
                                        autoFocus
                                        className="ps-rename-input"
                                    />
                                </div>
                            ) : (
                                <button onClick={() => onLoad(portfolio.id)} className="ps-item-btn">
                                    <div className={`ps-item-avatar ${currentPortfolioId === portfolio.id ? 'ps-item-avatar-active' : ''}`}>
                                        {portfolio.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="ps-item-info">
                                        <p className="ps-item-name">{portfolio.name}</p>
                                        <p className="ps-item-meta">
                                            {portfolio.cardCount} cards · {formatDate(portfolio.updatedAt)}
                                        </p>
                                    </div>
                                </button>
                            )}

                            {/* More menu button */}
                            {editingId !== portfolio.id && (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setMenuOpenId(menuOpenId === portfolio.id ? null : portfolio.id);
                                    }}
                                    className="ps-more-btn"
                                >
                                    <MoreIcon />
                                </button>
                            )}

                            {/* Context menu */}
                            {menuOpenId === portfolio.id && (
                                <div className="ps-context-menu">
                                    <button onClick={() => handleStartRename(portfolio)} className="ps-menu-item">
                                        Rename
                                    </button>
                                    <button
                                        onClick={() => {
                                            if (confirm(`Delete "${portfolio.name}"?`)) {
                                                onDelete(portfolio.id);
                                            }
                                            setMenuOpenId(null);
                                        }}
                                        className="ps-menu-item ps-menu-danger"
                                    >
                                        Delete
                                    </button>
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>

            <style>{expandedStyles}</style>
        </aside>
    );
}

/* ── Collapsed styles ── */
const collapsedStyles = `
    .ps-collapsed {
        width: 44px;
        border-right: 1px solid rgba(100, 120, 140, 0.08);
        background: #111620;
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        font-family: 'DM Sans', system-ui, sans-serif;
    }

    .ps-icon-btn {
        padding: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #5a6862;
        background: none;
        border: none;
        cursor: pointer;
        transition: all 0.15s;
    }
    .ps-icon-btn:hover {
        color: #8ec4ad;
        background: rgba(74, 124, 111, 0.06);
    }
    .ps-icon-accent { color: #6ba58e; }

    .ps-collapsed-list {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        padding-top: 8px;
        gap: 4px;
        overflow: hidden;
    }

    .ps-collapsed-item {
        width: 30px;
        height: 30px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 600;
        background: #1a2028;
        color: #5a6862;
        border: none;
        cursor: pointer;
        transition: all 0.15s;
    }
    .ps-collapsed-item:hover {
        background: #1e2630;
        color: #8ec4ad;
    }
    .ps-collapsed-active {
        background: #4a7c6f !important;
        color: #e8f0ec !important;
    }
`;

/* ── Expanded styles ── */
const expandedStyles = `
    .ps-sidebar {
        width: 220px;
        border-right: 1px solid rgba(100, 120, 140, 0.08);
        background: #111620;
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        font-family: 'DM Sans', system-ui, sans-serif;
    }

    .ps-header {
        padding: 12px 14px;
        border-bottom: 1px solid rgba(100, 120, 140, 0.06);
        display: flex;
        align-items: center;
        justify-content: space-between;
    }

    .ps-header-left {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #6ba58e;
    }

    .ps-header-title {
        font-size: 0.72rem;
        font-weight: 600;
        color: #7a8882;
        text-transform: uppercase;
        letter-spacing: 0.05em;
    }

    .ps-collapse-btn {
        padding: 4px;
        border-radius: 6px;
        border: none;
        background: none;
        color: #5a6862;
        cursor: pointer;
        transition: all 0.15s;
    }
    .ps-collapse-btn:hover {
        background: rgba(100, 120, 140, 0.08);
        color: #8ec4ad;
    }

    .ps-actions {
        padding: 10px 10px;
        border-bottom: 1px solid rgba(100, 120, 140, 0.06);
        display: flex;
        gap: 6px;
    }

    .ps-save-btn {
        flex: 1;
        padding: 7px 10px;
        background: #4a7c6f;
        border: none;
        border-radius: 8px;
        color: #e8f0ec;
        font-family: 'DM Sans', system-ui, sans-serif;
        font-size: 0.72rem;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        transition: all 0.15s;
    }
    .ps-save-btn:hover { background: #5a8e80; }
    .ps-save-btn:active { transform: scale(0.97); }

    .ps-new-btn {
        padding: 7px 10px;
        background: #1a2028;
        border: 1px solid rgba(100, 120, 140, 0.08);
        border-radius: 8px;
        color: #7a8882;
        font-family: 'DM Sans', system-ui, sans-serif;
        font-size: 0.72rem;
        font-weight: 500;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        transition: all 0.15s;
    }
    .ps-new-btn:hover { background: #1e2630; color: #b0bdb6; }
    .ps-new-btn:active { transform: scale(0.97); }

    .ps-list {
        flex: 1;
        overflow-y: auto;
        padding: 6px;
        scrollbar-width: thin;
        scrollbar-color: rgba(74, 124, 111, 0.15) transparent;
    }

    .ps-empty {
        text-align: center;
        color: #3a4440;
        font-size: 0.72rem;
        padding: 24px 12px;
        line-height: 1.6;
    }

    .ps-item {
        position: relative;
        margin-bottom: 2px;
        border-radius: 8px;
        border: 1px solid transparent;
        transition: all 0.15s;
    }
    .ps-item:hover { background: rgba(100, 120, 140, 0.04); }
    .ps-item-active {
        background: rgba(74, 124, 111, 0.08) !important;
        border-color: rgba(74, 124, 111, 0.15) !important;
    }

    .ps-item-btn {
        width: 100%;
        text-align: left;
        padding: 8px 10px;
        display: flex;
        align-items: center;
        gap: 10px;
        background: none;
        border: none;
        cursor: pointer;
    }

    .ps-item-avatar {
        width: 28px;
        height: 28px;
        border-radius: 7px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 600;
        background: #1a2028;
        color: #6ba58e;
        flex-shrink: 0;
    }
    .ps-item-avatar-active {
        background: #4a7c6f;
        color: #e8f0ec;
    }

    .ps-item-info {
        flex: 1;
        min-width: 0;
    }

    .ps-item-name {
        font-size: 0.8rem;
        font-weight: 500;
        color: #c0ccc6;
        margin: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .ps-item-meta {
        font-size: 0.62rem;
        color: #4a5650;
        margin: 2px 0 0;
    }

    .ps-more-btn {
        position: absolute;
        right: 6px;
        top: 50%;
        transform: translateY(-50%);
        padding: 4px;
        border-radius: 6px;
        border: none;
        background: none;
        color: #5a6862;
        cursor: pointer;
        opacity: 0;
        transition: all 0.15s;
    }
    .ps-item:hover .ps-more-btn { opacity: 1; }
    .ps-more-btn:hover {
        background: rgba(100, 120, 140, 0.1);
        color: #8ec4ad;
    }

    .ps-context-menu {
        position: absolute;
        right: 6px;
        top: 100%;
        margin-top: 2px;
        background: #1a2028;
        border: 1px solid rgba(100, 120, 140, 0.1);
        border-radius: 8px;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
        z-index: 50;
        padding: 4px;
        min-width: 100px;
    }

    .ps-menu-item {
        width: 100%;
        text-align: left;
        padding: 6px 10px;
        font-family: 'DM Sans', system-ui, sans-serif;
        font-size: 0.78rem;
        color: #b0bdb6;
        background: none;
        border: none;
        border-radius: 5px;
        cursor: pointer;
        transition: all 0.1s;
    }
    .ps-menu-item:hover {
        background: rgba(100, 120, 140, 0.08);
        color: #e0e5e2;
    }
    .ps-menu-danger { color: #c07070; }
    .ps-menu-danger:hover {
        background: rgba(200, 80, 80, 0.08) !important;
        color: #e08080 !important;
    }

    .ps-rename {
        padding: 6px;
    }

    .ps-rename-input {
        width: 100%;
        padding: 5px 8px;
        background: #151a24;
        border: 1px solid rgba(74, 124, 111, 0.3);
        border-radius: 6px;
        font-family: 'DM Sans', system-ui, sans-serif;
        font-size: 0.8rem;
        color: #e0e5e2;
        outline: none;
    }
    .ps-rename-input:focus {
        border-color: rgba(74, 124, 111, 0.5);
    }
`;