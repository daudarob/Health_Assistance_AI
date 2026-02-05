
export type Role = 'user' | 'model';

export interface GroundingLink {
  uri: string;
  title: string;
}

export interface Message {
  role: Role;
  text: string;
  timestamp: number;
  isLive?: boolean;
  isStreaming?: boolean;
  groundingLinks?: GroundingLink[];
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  isLiveActive: boolean;
  error: string | null;
}
