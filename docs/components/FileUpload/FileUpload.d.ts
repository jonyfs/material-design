export interface UploadFile {
  key: string;
  name: string;
  size?: number;
  status?: 'queued' | 'uploading' | 'done' | 'error';
  /** 0–1. */
  progress?: number;
  error?: string;
}
export interface FileUploadLabels {
  /** The size limit, shown after `accept`. */
  limit?: (maxSizeMB: number, multiple: boolean) => string;
  /** How far an upload is, from 0 to 100. */
  percent?: (percent: number) => string;
  uploaded?: string;
  /** A failed file with no `error` of its own. */
  failed?: string;
  retry?: (name: string) => string;
  remove?: (name: string) => string;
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
  /** The built-in words; each defaults to English. */
  labels?: FileUploadLabels;
  /** A file's size. Default: `formatBytes`. */
  formatSize?: (bytes: number) => string;
  style?: object;
}
/** Drop zone plus a per-file list of progress, failure and removal. */
export declare function FileUpload(props: FileUploadProps): import('react').JSX.Element;
export declare function formatBytes(bytes?: number): string;
