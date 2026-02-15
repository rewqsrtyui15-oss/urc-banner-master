
export interface ImageState {
  url: string;
  base64: string;
  mimeType: string;
}

export interface HistoryItem {
  id: string;
  imageUrl: string;
  prompt: string;
  timestamp: number;
}
