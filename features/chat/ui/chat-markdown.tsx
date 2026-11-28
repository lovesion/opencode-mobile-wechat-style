import { memo, useCallback, useMemo } from 'react';
import { Linking, Platform } from 'react-native';
import { EnrichedMarkdownText, type MarkdownStyle } from 'react-native-enriched-markdown';

import type { CodePalette } from '@/shared/ui/theme/theme';
import { copyHaptic } from '@/shared/platform/haptics';
import { accentTranscriptMarkdown } from '@/features/chat/model/composer-accent';

const allowedLinkProtocols = new Set(['http:', 'https:', 'mailto:', 'tel:']);

function openMarkdownLink(url: string) {
  try {
    if (!allowedLinkProtocols.has(new URL(url).protocol.toLowerCase())) {
      return;
    }
  } catch {
    return;
  }

  void Linking.openURL(url).catch(() => undefined);
}

// The native renderer falls back to the platform's serif CJK face when no
// family is set, which reads as a document rather than a chat transcript.
// Pin the system UI face the rest of the app uses.
const bodyFontFamily = Platform.select({ ios: 'System', android: 'sans-serif', default: undefined });
const monoFontFamily = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

// Deeper-than-body fills so nested inline code, table headers and quotes stay
// legible without the translucent overlays the renderer used to paint on dark.
function surfaces(scheme: 'light' | 'dark') {
  return scheme === 'dark'
    ? {
        inlineCode: 'rgba(255,255,255,0.10)',
        tableHeader: 'rgba(255,255,255,0.06)',
        blockquote: 'rgba(255,255,255,0.04)',
      }
    : {
        inlineCode: 'rgba(0,0,0,0.06)',
        tableHeader: 'rgba(0,0,0,0.04)',
        blockquote: 'rgba(0,0,0,0.03)',
      };
}

type MarkdownTextProps = {
  codePalette: CodePalette;
  color: string;
  fontSize: number;
  mutedColor: string;
  scheme?: 'light' | 'dark';
  streaming?: boolean;
  text: string;
  tokenColor: string;
};

// Callers that do not thread the appearance scheme through can still get the
// right chip fills: light text implies a dark canvas.
function isLightColor(hex: string) {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return false;
  const value = Number.parseInt(match[1], 16);
  const r = (value >> 16) & 0xff;
  const g = (value >> 8) & 0xff;
  const b = value & 0xff;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.5;
}

function MarkdownTextImpl({ text, color, fontSize, mutedColor, codePalette, tokenColor, scheme, streaming = false }: MarkdownTextProps) {
  const scale = fontSize / 16;
  const lineHeight = Math.round(fontSize * 1.72);
  const resolvedScheme = scheme ?? (isLightColor(color) ? 'dark' : 'light');
  const markdown = useMemo(() => accentTranscriptMarkdown(text), [text]);
  const handleCopyPress = useCallback(() => {
    copyHaptic();
  }, []);
  const markdownStyle = useMemo<MarkdownStyle>(() => {
    const fills = surfaces(resolvedScheme);
    return {
      paragraph: { fontFamily: bodyFontFamily, fontSize, color, lineHeight, marginBottom: Math.round(10 * scale) },
      h1: { fontFamily: bodyFontFamily, fontSize: 24 * scale, fontWeight: '700', color, lineHeight: 32 * scale, marginTop: Math.round(18 * scale), marginBottom: Math.round(8 * scale) },
      h2: { fontFamily: bodyFontFamily, fontSize: 19 * scale, fontWeight: '700', color, lineHeight: 26 * scale, marginTop: Math.round(16 * scale), marginBottom: Math.round(6 * scale) },
      h3: { fontFamily: bodyFontFamily, fontSize: 17 * scale, fontWeight: '700', color, lineHeight: 24 * scale, marginTop: Math.round(14 * scale), marginBottom: Math.round(4 * scale) },
      h4: { fontFamily: bodyFontFamily, fontSize: 16 * scale, fontWeight: '700', color, lineHeight: 23 * scale, marginTop: Math.round(12 * scale), marginBottom: Math.round(4 * scale) },
      h5: { fontFamily: bodyFontFamily, fontSize: 15 * scale, fontWeight: '700', color, lineHeight: 22 * scale, marginTop: Math.round(10 * scale), marginBottom: Math.round(4 * scale) },
      h6: { fontFamily: bodyFontFamily, fontSize: 14 * scale, fontWeight: '700', color, lineHeight: 21 * scale, marginTop: Math.round(10 * scale), marginBottom: Math.round(4 * scale) },
      list: { fontFamily: bodyFontFamily, fontSize, color, lineHeight, bulletColor: mutedColor, bulletSize: 5, markerColor: color, gapWidth: 10 },
      link: { color, underline: true },
      linkVariants: {
        '^mention:': { color: tokenColor, underline: false, fontWeight: 'bold' },
        '^command:': { color: tokenColor, underline: false, fontWeight: 'bold' },
      },
      // Inline code keeps body metrics so a chip never shifts the paragraph it
      // sits in; only the fill marks it as code.
      code: { fontFamily: monoFontFamily, fontSize, color, backgroundColor: fills.inlineCode },
      codeBlock: {
        fontFamily: monoFontFamily,
        fontSize: Math.max(13, fontSize - 2),
        lineHeight: Math.round(Math.max(13, fontSize - 2) * 1.5),
        color,
        backgroundColor: codePalette.background,
        borderColor: codePalette.border,
        syntaxColors: codePalette.syntax,
        padding: 14,
        borderRadius: 12,
        marginBottom: Math.round(12 * scale),
      },
      // A filled quote keeps nested code and lists readable without the
      // renderer's light default leaking into the dark theme.
      blockquote: {
        fontFamily: bodyFontFamily,
        color,
        fontSize: 15 * scale,
        lineHeight: Math.round(15 * scale * 1.65),
        borderColor: mutedColor,
        borderWidth: 3,
        borderRadius: 8,
        backgroundColor: fills.blockquote,
        padding: 12,
        marginBottom: Math.round(12 * scale),
      },
      table: {
        fontFamily: bodyFontFamily,
        fontSize: 15 * scale,
        lineHeight: 21 * scale,
        color,
        borderColor: codePalette.border,
        borderWidth: 1,
        borderRadius: 12,
        headerBackgroundColor: fills.tableHeader,
        headerTextColor: color,
        // No zebra striping: rules alone separate rows, as in the desktop client.
        rowEvenBackgroundColor: 'transparent',
        rowOddBackgroundColor: 'transparent',
        cellPaddingHorizontal: 12,
        cellPaddingVertical: 9,
        // Let wide tables bleed to the screen edges and scroll instead of clipping.
        horizontalOverflow: 8,
      },
      thematicBreak: { color: mutedColor, marginTop: Math.round(20 * scale), marginBottom: Math.round(20 * scale) },
    };
  }, [codePalette, color, fontSize, lineHeight, mutedColor, resolvedScheme, scale, tokenColor]);

  return (
    <EnrichedMarkdownText
      markdown={markdown}
      flavor="github"
      selectable
      streamingAnimation={streaming}
      containerStyle={{ alignSelf: 'stretch', minWidth: 0 }}
      markdownStyle={markdownStyle}
      onLinkPress={({ url }) => openMarkdownLink(url)}
      onCopyPress={handleCopyPress}
    />
  );
}

// Keep the transcript boundary memoized; only the active streaming message
// changes text on each server delta.
export const MarkdownText = memo(MarkdownTextImpl);
