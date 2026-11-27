export interface KeyboardShortcut {
  key: string;
  meta?: boolean;
  shift?: boolean;
  handler: () => void;
}
