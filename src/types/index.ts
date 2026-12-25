export type ActiveTab = 'simulator' | 'architecture' | 'code' | 'env' | 'docs';

export interface SimulatedMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
  thumbnailUrl?: string;
  buttons?: Array<{ label: string; actionId: string; style?: 'primary' | 'secondary' | 'danger' }>;
  isProgress?: boolean;
  progressPercent?: number;
  progressStats?: {
    sizeText?: string;
    speedText?: string;
    etaText?: string;
    phase?: string;
  };
  filePill?: {
    filename: string;
    size: string;
    sourceType: 'direct' | 'r2';
    storageAction: string;
  };
}

export interface PresetScenario {
  id: string;
  title: string;
  url: string;
  fileSizeMb: number;
  formatLabel: string;
  formatId: string;
  description: string;
  expectedRoute: '<= 50MB (مستقیم)' | '> 50MB (از طریق R2)';
  simulateFailure?: boolean;
}
