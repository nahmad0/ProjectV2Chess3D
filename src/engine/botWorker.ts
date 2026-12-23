import { chooseBestMove } from './search';
import type { BotDifficulty } from '../types/chess';

interface BotRequest {
  requestId: number;
  fen: string;
  sanHistory: string[];
  difficulty: BotDifficulty;
  preferGambits: boolean;
}

self.onmessage = (event: MessageEvent<BotRequest>) => {
  const { requestId, fen, sanHistory, difficulty, preferGambits } = event.data;
  try {
    const result = chooseBestMove(fen, sanHistory, difficulty, preferGambits);
    self.postMessage({ requestId, result, error: null });
  } catch (err) {
    self.postMessage({
      requestId,
      result: null,
      error: err instanceof Error ? err.message : 'Bot calculation failed',
    });
  }
};
