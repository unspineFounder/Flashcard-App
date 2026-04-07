export interface Card {
    title: string;
    front: string;
    back: string;
}

export type Difficulty = 'hard' | 'medium' | 'easy';

export interface Portfolio {
    id: string;
    name: string;
    description?: string;
    courseId: string;
    createdAt: number;
    updatedAt: number;
    cards: Card[];
    sourceMarkdown: string;
    cardRatings: Record<number, Difficulty>;
}

export interface PortfolioMetadata {
    id: string;
    name: string;
    courseId: string;
    cardCount: number;
    updatedAt: number;
}
