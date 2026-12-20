import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { strings } from './strings';
import { entryErrors } from './validation';

const schema = z.object({
  title: z.string().min(1),
  heroLogo: z.string().meta({ widget: 'image' }).optional(),
  heroLogoAlt: z.string().optional(),
  infoBoxes: z.array(z.object({ img: z.string().meta({ widget: 'image' }), imgAlt: z.string() })),
});

describe('entryErrors', () => {
  it('has no errors for a valid entry', () => {
    const errors = entryErrors(schema, {
      title: 'Home',
      infoBoxes: [{ img: '/images/a.jpg', imgAlt: 'A ship' }],
    });

    expect(errors).toEqual({});
  });

  it('keys schema errors by the field path', () => {
    const errors = entryErrors(schema, { title: '', infoBoxes: [{ img: '/a.jpg' }] });

    expect(Object.keys(errors).sort()).toEqual(['infoBoxes.0.imgAlt', 'title']);
  });

  it('asks for alt text when an image is set and its alt is empty, in arrays too', () => {
    const errors = entryErrors(schema, {
      title: 'Home',
      heroLogo: '/images/logo.png',
      heroLogoAlt: '',
      infoBoxes: [{ img: '/images/a.jpg', imgAlt: ' ' }],
    });

    expect(errors).toEqual({
      heroLogoAlt: strings.altRequired,
      'infoBoxes.0.imgAlt': strings.altRequired,
    });
  });

  it('needs no alt text when the image is empty', () => {
    const errors = entryErrors(schema, { title: 'Home', infoBoxes: [] });

    expect(errors).toEqual({});
  });
});
