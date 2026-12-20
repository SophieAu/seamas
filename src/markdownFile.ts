import { parse, stringify } from 'yaml';
import type { Entry } from './types';

const FRONTMATTER_REGEX = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

export const entryFromMarkdown = (markdown: string): Entry => {
  const match = markdown.match(FRONTMATTER_REGEX);
  if (!match) return { values: {}, body: markdown };

  return {
    values: parse(match[1] ?? '') ?? {},
    body: markdown.slice(match[0].length).replace(/^\r?\n/, ''),
  };
};

export const markdownFromEntry = ({ values, body }: Entry) => {
  const frontmatter = `---\n${stringify(values)}---\n`;
  return body ? `${frontmatter}\n${body}` : frontmatter;
};
