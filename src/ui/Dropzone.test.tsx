// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Dropzone from './Dropzone';

afterEach(cleanup);

describe('Dropzone', () => {
  it('passes selected files through, limiting to one when multiple is false', () => {
    const onFiles = vi.fn();
    render(<Dropzone title="Drop PDFs" onFiles={onFiles} multiple={false} />);
    const input = screen.getByLabelText('Drop PDFs') as HTMLInputElement;
    const files = [
      new File(['a'], 'a.pdf', { type: 'application/pdf' }),
      new File(['b'], 'b.pdf', { type: 'application/pdf' }),
    ];
    Object.defineProperty(input, 'files', { value: files, configurable: true });
    fireEvent.change(input);
    expect(onFiles).toHaveBeenCalledWith([files[0]]);
  });

  it('disables the picker while busy', () => {
    render(<Dropzone title="Drop PDFs" onFiles={() => undefined} disabled />);
    expect(
      (screen.getByRole('button', { name: /Choose files/ }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });
});
