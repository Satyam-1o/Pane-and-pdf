// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import PromptDialog from './PromptDialog';

afterEach(cleanup);

const base = {
  open: true,
  title: 'Insert hyperlink',
  label: 'Web address',
  onConfirm: vi.fn(),
  onCancel: vi.fn(),
};

describe('PromptDialog', () => {
  it('renders nothing when closed', () => {
    render(<PromptDialog {...base} open={false} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('focuses the field and submits a trimmed value', () => {
    const onConfirm = vi.fn();
    render(<PromptDialog {...base} onConfirm={onConfirm} />);
    const input = screen.getByLabelText('Web address') as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    fireEvent.change(input, { target: { value: '  https://example.com  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Insert' }));
    expect(onConfirm).toHaveBeenCalledWith('https://example.com');
  });

  it('cancels on Escape and on backdrop click', () => {
    const onCancel = vi.fn();
    const { container } = render(<PromptDialog {...base} onCancel={onCancel} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.mouseDown(container.firstElementChild as HTMLElement);
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('disables submit for an empty value', () => {
    render(<PromptDialog {...base} initialValue="" />);
    expect((screen.getByRole('button', { name: 'Insert' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });
});
