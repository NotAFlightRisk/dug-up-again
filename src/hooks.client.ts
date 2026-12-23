import type { ClientInit, HandleClientError } from '@sveltejs/kit/hooks';
import { loadPlausible } from '#lib/plausible.ts';
import { catchErrors, report } from '#lib/report.ts';

catchErrors();

export const handleError: HandleClientError = ({ kind, error }) => {
  if (kind === 'unknown') report(error);
};

// before any page mounts, so a 404 on arrival still counts
export const init: ClientInit = () => loadPlausible();
