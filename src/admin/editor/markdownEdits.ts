import { strings } from '../../strings';
import { thirdPartyConfig } from '../../thirdPartyConfig';

export interface TextEdit {
  text: string;
  selectionStart: number;
  selectionEnd: number;
}

type Edit = (text: string, start: number, end: number) => TextEdit;

const VIDEO_ID_PLACEHOLDER = 'VIDEO_ID';

const wrap =
  (before: string, after: string): Edit =>
  (text, start, end) => ({
    text: `${text.slice(0, start)}${before}${text.slice(start, end)}${after}${text.slice(end)}`,
    selectionStart: start + before.length,
    selectionEnd: end + before.length,
  });

const prefixLine =
  (prefix: string): Edit =>
  (text, start, end) => {
    const lineStart = text.lastIndexOf('\n', start - 1) + 1;
    return {
      text: `${text.slice(0, lineStart)}${prefix}${text.slice(lineStart)}`,
      selectionStart: start + prefix.length,
      selectionEnd: end + prefix.length,
    };
  };

const insertYoutubeEmbed: Edit = (text, start) => {
  const before = `<iframe width="560" height="315" src="${thirdPartyConfig.youtubeEmbedUrl}`;
  const embed = `${before}${VIDEO_ID_PLACEHOLDER}" title="${strings.toolbar.youtube}" allowfullscreen></iframe>`;
  return {
    text: `${text.slice(0, start)}${embed}${text.slice(start)}`,
    selectionStart: start + before.length,
    selectionEnd: start + before.length + VIDEO_ID_PLACEHOLDER.length,
  };
};

export const markdownEdits: { label: string; edit: Edit }[] = [
  { label: strings.toolbar.bold, edit: wrap('**', '**') },
  { label: strings.toolbar.italic, edit: wrap('_', '_') },
  { label: strings.toolbar.heading, edit: prefixLine('## ') },
  { label: strings.toolbar.link, edit: wrap('[', '](https://)') },
  { label: strings.toolbar.list, edit: prefixLine('- ') },
  { label: strings.toolbar.center, edit: wrap('<center>', '</center>') },
  { label: strings.toolbar.youtube, edit: insertYoutubeEmbed },
];
