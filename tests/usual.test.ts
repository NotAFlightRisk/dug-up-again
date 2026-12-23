import { expect, test } from 'vitest';
import { compare } from '../src/street/usual.ts';

const steps = Array.from({ length: 99 }, (_, i) => i + 1);
const quiet = steps.map((step) => Math.max(step - 60, 1));

test('a busy street is busy everywhere', () => {
  expect(compare({ here: steps, england: steps }, 98, 'Hackney')).toBe(
    'busier than 97% of streets in Hackney, and 97% in England.'
  );
});

test('says when a council and the country disagree', () => {
  expect(compare({ here: steps, england: quiet }, 30, 'Hackney')).toBe(
    'quieter than 69% of streets in Hackney, but busier than 89% of streets in England.'
  );
});

test("the same as most streets isn't quieter than all of them", () => {
  expect(compare({ here: quiet, england: quiet }, 1, 'Kent')).toBe(
    'about normal for Kent, and the rest of England.'
  );
});

test("National Highways runs streets, as it isn't somewhere they can be in", () => {
  expect(compare({ here: steps, england: steps }, 98, 'National Highways')).toBe(
    'busier than 97% of streets run by National Highways, and 97% in England.'
  );
});
