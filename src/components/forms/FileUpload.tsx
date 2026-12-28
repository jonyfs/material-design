import React from 'react';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {IconButton} from '../buttons/IconButton';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {LinearProgress} from '../collections/LinearProgress';
import {outlineStyles} from '../outlineTone.js';

/**
 * A place to attach files, and the list of what has been attached with each one's state.
 *
 * This component does NOT open a file picker, and that is deliberate. React Native has no file input:
 * picking a file means `expo-document-picker`, `react-native-document-picker` or the image picker, and
 * which one an app uses (and with what permissions and MIME filters) is an app decision. So the drop zone
 * calls `onPick`, the app runs its own picker, and hands the results back through `files`. The component
 * owns the part every app gets wrong the same way — showing upload progress, failure and removal per file.
 *
 * Every file carries its own state, because uploads fail individually. A single progress bar for five
 * files hides which one failed and leaves the user re-sending all five.
 *
 * Limits (`accept`, `maxSizeMB`) are SHOWN up front in the drop zone, not only enforced after the fact:
 * a user who learns the 10 MB limit by being rejected has already spent the time picking the 40 MB file.
 */
export interface UploadFile {
  key: string;
  name: string;
  /** Bytes. */
  size?: number;
  status?: 'queued' | 'uploading' | 'done' | 'error';
  /** 0–1, for `uploading`. */
  progress?: number;
  error?: string;
}
/** Overrides for the built-in copy. Functions where a value goes in, because word order differs between languages. */
export interface FileUploadLabels {
  /** The size limit, shown after `accept`; `multiple` says whether it applies to each file. */
  limit?: (maxSizeMB: number, multiple: boolean) => string;
  /** How far an upload is; `percent` is a whole number from 0 to 100. */
  percent?: (percent: number) => string;
  uploaded?: string;
  /** A failed file with no `error` of its own. */
  failed?: string;
  /** Names each file's retry button. */
  retry?: (name: string) => string;
  /** Names each file's remove button. */
  remove?: (name: string) => string;
}
export interface FileUploadProps {
  files?: UploadFile[];
  onPick?: () => void;
  onRemove?: (key: string) => void;
  onRetry?: (key: string) => void;
  label?: string;
  /** Human-readable accepted types, shown in the drop zone — e.g. "PDF, PNG or JPG". */
  accept?: string;
  maxSizeMB?: number;
  multiple?: boolean;
  disabled?: boolean;
  /** The built-in words; each defaults to English. */
  labels?: FileUploadLabels;
  /** A file's size. Default: `formatBytes`, with B, KB or MB and a point for decimals. */
  formatSize?: (bytes: number) => string;
  style?: object;
}

export function formatBytes(n?: number) {
  if (n == null) return '';
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return Math.round(n / 1024) + ' KB';
  return (n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0) + ' MB';
}

const LABELS: Required<FileUploadLabels> = {
  limit: (maxSizeMB, multiple) => 'up to ' + maxSizeMB + ' MB' + (multiple ? ' each' : ''),
  percent: (percent) => percent + '%',
  uploaded: 'Uploaded',
  failed: 'Upload failed',
  retry: (name) => 'Retry ' + name,
  remove: (name) => 'Remove ' + name,
};

const ICON = (name: string) => {
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'heic', 'svg'].includes(ext)) return 'image';
  if (['pdf'].includes(ext)) return 'picture_as_pdf';
  if (['mp4', 'mov', 'webm'].includes(ext)) return 'movie';
  if (['zip', 'rar', '7z'].includes(ext)) return 'folder_zip';
  return 'description';
};

export function FileUpload({
  files = [], onPick, onRemove, onRetry, label = 'Attach files', accept, maxSizeMB, multiple = true, disabled, labels, formatSize = formatBytes, style,
}: FileUploadProps) {
  const {colors, typescale, shape, state} = useTheme();
  const L: Required<FileUploadLabels> = {
    limit: labels?.limit ?? LABELS.limit,
    percent: labels?.percent ?? LABELS.percent,
    uploaded: labels?.uploaded ?? LABELS.uploaded,
    failed: labels?.failed ?? LABELS.failed,
    retry: labels?.retry ?? LABELS.retry,
    remove: labels?.remove ?? LABELS.remove,
  };
  const limits = [accept, maxSizeMB ? L.limit(maxSizeMB, multiple) : null].filter(Boolean).join(', ');
  /* Disabled is the M3 tone, not a faded zone (#210): the dashed outline is on-surface at 12% on a sibling layer
     (as an outlined Button) and the icon, label and limits are on-surface at 38%, each faded once. */
  const outline = outlineStyles({disabled: !!disabled, border: colors.outline, radius: shape.medium, onSurface: colors.onSurface, disabledContainer: state.disabledContainer});
  const fade = disabled ? {opacity: state.disabledContent} : null;
  return (
    <View style={[styles.root, style]}>
      <Pressable
        onPress={onPick}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label + (limits ? '. ' + limits : '')}
        style={[styles.zone, outline.root, {borderRadius: shape.medium, backgroundColor: disabled ? 'transparent' : colors.surfaceContainerLow}]}>
        {({pressed, hovered, focused}: PressState) => (<>
          {disabled ? null : <StateLayer color={colors.onSurface} radius={shape.medium} pressed={pressed} hovered={hovered} focused={focused} />}
          {outline.layer ? <View pointerEvents="none" style={[outline.layer, {borderStyle: 'dashed'}]} /> : null}
          <View style={fade}><Icon name="upload_file" size={32} color={disabled ? colors.onSurface : colors.primary} /></View>
          <Text style={[typescale.titleSmall, {color: colors.onSurface}, fade]}>{label}</Text>
          {/* An empty absolute Text keeps a space between the two lines, so the visible text reads "Attach files PDF" and the
              accessible name contains it (WCAG 2.5.3), as NavigationBar does. */}
          {limits ? <Text style={styles.wordGap}>{' '}</Text> : null}
          {limits ? <Text style={[typescale.bodySmall, {color: disabled ? colors.onSurface : colors.onSurfaceVariant, textAlign: 'center'}, fade]}>{limits}</Text> : null}
        </>)}
      </Pressable>

      {files.length ? (
        <View accessibilityRole="list" style={styles.list}>
          {files.map((f) => {
            const err = f.status === 'error';
            const size = f.size == null ? '' : formatSize(f.size);
            const meta = err ? f.error || L.failed
              : f.status === 'uploading' ? L.percent(Math.round((f.progress || 0) * 100)) + ' · ' + size
              : f.status === 'done' ? size + ' · ' + L.uploaded
              : size;
            return (
              <View
                key={f.key}
                accessibilityRole="listitem"
                accessibilityLabel={f.name + ', ' + meta}
                style={[styles.file, {borderRadius: shape.small, backgroundColor: err ? colors.errorContainer : colors.surfaceContainer}]}>
                <Icon name={err ? 'error' : f.status === 'done' ? 'check_circle' : ICON(f.name)} size={24}
                  color={err ? colors.onErrorContainer : f.status === 'done' ? colors.primary : colors.onSurfaceVariant} />
                <View style={styles.fileText}>
                  {/* The one clamp in this component, and it belongs here: the name sits in a `flex: 1,
                      minWidth: 0` box that genuinely compresses beside the action buttons, so a long
                      filename truncating is the intent, not a rounding error. */}
                  <Text numberOfLines={1} style={[typescale.bodyMedium, {color: err ? colors.onErrorContainer : colors.onSurface}]}>{f.name}</Text>
                  <Text style={[typescale.bodySmall, {color: err ? colors.onErrorContainer : colors.onSurfaceVariant}]}>{meta}</Text>
                  {f.status === 'uploading' ? <LinearProgress value={f.progress || 0} accessibilityLabel={f.name} style={{marginTop: 6}} /> : null}
                </View>
                {err && onRetry ? <IconButton variant="standard" disabled={!!disabled} icon={<Icon name="refresh" />} accessibilityLabel={L.retry(f.name)} onPress={() => onRetry(f.key)} /> : null}
                {onRemove ? <IconButton variant="standard" disabled={!!disabled} icon={<Icon name="close" />} accessibilityLabel={L.remove(f.name)} onPress={() => onRemove(f.key)} /> : null}
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {gap: 12, alignSelf: 'stretch'},
  zone: {borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 24, paddingHorizontal: 16, minHeight: 120},
  wordGap: {position: 'absolute'},
  list: {gap: 8},
  file: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingStart: 12, paddingEnd: 4, paddingVertical: 8, minHeight: 56},
  fileText: {flex: 1, minWidth: 0},
});
