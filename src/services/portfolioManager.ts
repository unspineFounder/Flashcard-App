import type { Portfolio, PortfolioMetadata, Card, Difficulty } from '../types/portfolioTypes';

const STORAGE_KEY = 'flashcard_portfolios';
const METADATA_KEY = 'flashcard_portfolios_meta';

class PortfolioManager {
    /**
     * Get all portfolio metadata (lightweight list for sidebar)
     */
    listPortfolios(): PortfolioMetadata[] {
        try {
            const data = localStorage.getItem(METADATA_KEY);
            if (!data) return [];
            return JSON.parse(data) as PortfolioMetadata[];
        } catch (error) {
            console.error('Error loading portfolio list:', error);
            return [];
        }
    }

    /**
     * Load a full portfolio by ID
     */
    getPortfolio(id: string): Portfolio | null {
        try {
            const data = localStorage.getItem(`${STORAGE_KEY}_${id}`);
            if (!data) return null;
            const portfolio = JSON.parse(data) as Portfolio;
            // Backwards compat: old portfolios won't have courseId
            if (!portfolio.courseId) {
                portfolio.courseId = 'solid-mechanics';
            }
            return portfolio;
        } catch (error) {
            console.error('Error loading portfolio:', error);
            return null;
        }
    }

    /**
     * Save or update a portfolio
     */
    savePortfolio(
        name: string,
        cards: Card[],
        sourceMarkdown: string,
        cardRatings: Record<number, Difficulty>,
        courseId: string = 'solid-mechanics',
        existingId?: string,
        description?: string
    ): Portfolio {
        const id = existingId || crypto.randomUUID();
        const now = Date.now();

        const portfolio: Portfolio = {
            id,
            name,
            description,
            courseId,
            createdAt: existingId ? (this.getPortfolio(id)?.createdAt || now) : now,
            updatedAt: now,
            cards,
            sourceMarkdown,
            cardRatings,
        };

        // Save the full portfolio
        localStorage.setItem(`${STORAGE_KEY}_${id}`, JSON.stringify(portfolio));

        // Update metadata list
        const metadata = this.listPortfolios();
        const existingIndex = metadata.findIndex(m => m.id === id);
        const newMeta: PortfolioMetadata = {
            id,
            name,
            courseId,
            cardCount: cards.length,
            updatedAt: now,
        };

        if (existingIndex >= 0) {
            metadata[existingIndex] = newMeta;
        } else {
            metadata.unshift(newMeta); // Add new portfolios at the top
        }

        localStorage.setItem(METADATA_KEY, JSON.stringify(metadata));

        return portfolio;
    }

    /**
     * Delete a portfolio
     */
    deletePortfolio(id: string): boolean {
        try {
            localStorage.removeItem(`${STORAGE_KEY}_${id}`);

            const metadata = this.listPortfolios().filter(m => m.id !== id);
            localStorage.setItem(METADATA_KEY, JSON.stringify(metadata));

            return true;
        } catch (error) {
            console.error('Error deleting portfolio:', error);
            return false;
        }
    }

    /**
     * Rename a portfolio
     */
    renamePortfolio(id: string, newName: string): boolean {
        const portfolio = this.getPortfolio(id);
        if (!portfolio) return false;

        portfolio.name = newName;
        portfolio.updatedAt = Date.now();

        localStorage.setItem(`${STORAGE_KEY}_${id}`, JSON.stringify(portfolio));

        // Update metadata
        const metadata = this.listPortfolios();
        const meta = metadata.find(m => m.id === id);
        if (meta) {
            meta.name = newName;
            meta.updatedAt = portfolio.updatedAt;
            localStorage.setItem(METADATA_KEY, JSON.stringify(metadata));
        }

        return true;
    }

    /**
     * Add a single card to an existing portfolio
     */
    addCardToPortfolio(id: string, card: Card): boolean {
        const portfolio = this.getPortfolio(id);
        if (!portfolio) return false;

        portfolio.cards.push(card);
        portfolio.updatedAt = Date.now();

        // Update markdown source with new card
        const cardNumber = portfolio.cards.length;
        const newCardMarkdown = `\n\n## Flashcard ${cardNumber} | ${card.title}\n### FRONT\n${card.front}\n\n---\n### BACK\n${card.back}`;
        portfolio.sourceMarkdown += newCardMarkdown;

        localStorage.setItem(`${STORAGE_KEY}_${id}`, JSON.stringify(portfolio));

        // Update metadata
        const metadata = this.listPortfolios();
        const meta = metadata.find(m => m.id === id);
        if (meta) {
            meta.cardCount = portfolio.cards.length;
            meta.updatedAt = portfolio.updatedAt;
            localStorage.setItem(METADATA_KEY, JSON.stringify(metadata));
        }

        return true;
    }
}

// Export singleton instance
export const portfolioManager = new PortfolioManager();
