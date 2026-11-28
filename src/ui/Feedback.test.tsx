// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Alert, EmptyState, ProgressBar, Spinner } from './Feedback';

afterEach(cleanup);

describe('feedback components', () => {
  it('uses an alert role for danger and status for other tones', () => {
    const { rerender } = render(<Alert>Failed</Alert>);
    expect(screen.getByRole('alert').textContent).toContain('Failed');
    rerender(<Alert tone="ok">Saved</Alert>);
    expect(screen.getByRole('status').textContent).toContain('Saved');
  });

  it('reports progress with accessible values', () => {
    render(<ProgressBar value={0.42} label="Rendering" />);
    const bar = screen.getByRole('progressbar', { name: 'Rendering' });
    expect(bar.getAttribute('aria-valuenow')).toBe('42');
  });

  it('renders an empty state and a decorative spinner', () => {
    render(
      <>
        <EmptyState title="No documents">Add one above.</EmptyState>
        <Spinner />
      </>,
    );
    expect(screen.getByText('No documents')).toBeTruthy();
    expect(screen.getByText('Add one above.')).toBeTruthy();
  });
});
