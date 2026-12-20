import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { fieldsFromSchema } from '../../fields';
import { strings } from '../../strings';
import type { EntryValues } from '../../types';
import EditForm from './EditForm.svelte';

const schema = z.object({
  title: z.string(),
  published: z.boolean(),
  category: z.enum(['game', 'film']),
  date: z.coerce.date(),
  heroText: z.string().meta({ widget: 'markdown' }),
  author: z.array(z.string()),
  infoBoxes: z.array(
    z.object({
      img: z.string().meta({ widget: 'image' }),
      imgAlt: z.string(),
      text: z.string().meta({ widget: 'markdown' }),
    }),
  ),
});

const renderForm = (initialValues: EntryValues, errors: Record<string, string> = {}) => {
  const values = $state(initialValues);
  render(EditForm, { fields: fieldsFromSchema(schema), values, errors });
  return values;
};

describe('EditForm', () => {
  it('shows a labelled control for each field, filled with its value', () => {
    renderForm({
      title: 'Hello',
      published: true,
      category: 'film',
      date: '2026-12-01',
      heroText: 'Hi',
      author: ['Ana'],
    });

    expect(screen.getByLabelText('Title')).toHaveProperty('value', 'Hello');
    expect(screen.getByLabelText('Published')).toHaveProperty('checked', true);
    expect(screen.getByLabelText('Category')).toHaveProperty('value', 'film');
    expect(screen.getByLabelText('Date')).toHaveProperty('value', '2026-12-01');
    expect(screen.getByLabelText('Hero text')).toHaveProperty('value', 'Hi');
    expect(screen.getByLabelText(strings.list.item('Author', 1))).toHaveProperty('value', 'Ana');
  });

  it('writes what the editor types into the values', async () => {
    const values = renderForm({ title: '', author: [] });

    await userEvent.type(screen.getByLabelText('Title'), 'Hello');

    expect(values.title).toBe('Hello');
  });

  it('wraps the selected markdown text in bold', async () => {
    const values = renderForm({ heroText: 'Say hi', author: [] });
    const textarea = screen.getByLabelText<HTMLTextAreaElement>('Hero text');
    textarea.setSelectionRange(4, 6);

    await userEvent.click(screen.getByRole('button', { name: strings.toolbar.bold }));

    expect(values.heroText).toBe('Say **hi**');
  });

  it('adds and removes list items', async () => {
    const values = renderForm({ author: ['Ana'] });

    await userEvent.click(screen.getByRole('button', { name: `${strings.list.add}: Author` }));
    await userEvent.type(screen.getByLabelText(strings.list.item('Author', 2)), 'Bo');
    await userEvent.click(
      screen.getByRole('button', {
        name: `${strings.list.remove}: ${strings.list.item('Author', 1)}`,
      }),
    );

    expect(values.author).toEqual(['Bo']);
  });

  it('adds a card with empty fields and writes what is typed into that item', async () => {
    const values = renderForm({ infoBoxes: [] });

    await userEvent.click(screen.getByRole('button', { name: `${strings.list.add}: Info boxes` }));
    await userEvent.type(screen.getByLabelText('Text'), 'Hi');

    expect(values.infoBoxes).toEqual([{ img: '', imgAlt: '', text: 'Hi' }]);
  });

  it('shows a field’s error next to it', () => {
    renderForm({ author: [] }, { title: 'Required' });

    expect(screen.getByLabelText('Title').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Required')).toBeTruthy();
  });
});
