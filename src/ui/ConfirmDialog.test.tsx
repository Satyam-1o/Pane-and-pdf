// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ConfirmDialog from './ConfirmDialog';

afterEach(cleanup);

const base = {
  title: 'Delete document?',
  message: 'This cannot be undone.',
  confirmLabel: 'Delete',
};

describe('ConfirmDialog', () => {
  it('renders nothing when closed', () => {
    render(
      <ConfirmDialog
        open={false}
        {...base}
        onConfirm={() => undefined}
        onCancel={() => undefined}
      />,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('labels the dialog and focuses Cancel on open', () => {
    render(<ConfirmDialog open {...base} onConfirm={() => undefined} onCancel={() => undefined} />);
    const dialog = screen.getByRole('dialog', { name: base.title });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(screen.getByText(base.message)).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
  });

  it('cancels via the button, Escape, and backdrop', () => {
    const onCancel = vi.fn();
    const { container } = render(
      <ConfirmDialog open {...base} onConfirm={() => undefined} onCancel={onCancel} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.mouseDown(container.firstElementChild as HTMLElement);
    expect(onCancel).toHaveBeenCalledTimes(3);
  });

  it('traps Tab focus between the two buttons', () => {
    render(<ConfirmDialog open {...base} onConfirm={() => undefined} onCancel={() => undefined} />);
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    const confirm = screen.getByRole('button', { name: 'Delete' });
    confirm.focus();
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(document.activeElement).toBe(cancel);
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(confirm);
  });

  it('confirms with the action button and disables controls while busy', async () => {
    const onConfirm = vi.fn();
    const { rerender } = render(
      <ConfirmDialog open {...base} onConfirm={onConfirm} onCancel={() => undefined} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledOnce();

    rerender(
      <ConfirmDialog open busy {...base} onConfirm={onConfirm} onCancel={() => undefined} />,
    );
    expect((screen.getByRole('button', { name: 'Cancel' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect((screen.getByRole('button', { name: 'Delete' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it('restores focus to the opener when closed', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const { unmount } = render(
      <ConfirmDialog open {...base} onConfirm={() => undefined} onCancel={() => undefined} />,
    );
    expect(document.activeElement).not.toBe(opener);
    unmount();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });
});
