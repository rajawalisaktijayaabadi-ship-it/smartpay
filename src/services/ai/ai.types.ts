export interface AiAssistantQuery {
  prompt: string;
  context?: {
    userId?: string;
    role?: string;
    recentTransactionsCount?: number;
    walletBalance?: number;
  };
}

export interface AiAssistantResponse {
  answer: string;
  suggestedActions?: Array<{ label: string; route: string; icon?: string }>;
  confidence: number;
}
