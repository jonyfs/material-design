export interface UploadFile {
  key: string;
  name: string;
  size?: number;
  status?: 'queued' | 'uploading' | 'done' | 'error';
  /** 0–1. */
  progress?: number;
  error?: string;
}
export interface FileUploadProps {
  files?: UploadFile[];
  /** Run your platform picker here; the component does not open one. */
  onPick?: () => void;
  onRemove?: (key: string) => void;
  onRetry?: (key: string) => void;
  label?: string;
  /** Human-readable accepted types, shown up front. */
  accept?: string;
  maxSizeMB?: number;
  multiple?: boolean;
  disabled?: boolean;
  style?: object;
}
/** Drop zone plus a per-file list of progress, failure and removal. */
export declare function FileUpload(props: FileUploadProps): import('react').JSX.Element;
export declare function formatBytes(bytes?: number): string;
