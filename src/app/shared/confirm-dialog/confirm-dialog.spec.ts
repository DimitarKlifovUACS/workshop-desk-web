import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { confirmAction } from './confirm-dialog';

describe('ConfirmDialog', () => {
  async function openAndClick(buttonText: string): Promise<boolean> {
    const dialog = TestBed.inject(MatDialog);
    const result = firstValueFrom(
      confirmAction(dialog, { title: 'Delete vehicle?', message: 'ABC-123 will be removed.' }),
    );
    await new Promise((resolve) => setTimeout(resolve)); // let the dialog render

    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('mat-dialog-actions button'));
    expect(document.querySelector('h2')?.textContent).toContain('Delete vehicle?');
    buttons.find((button) => button.textContent?.includes(buttonText))?.click();
    return result;
  }

  it('returns true when the user confirms', async () => {
    expect(await openAndClick('Delete')).toBe(true);
  });

  it('returns false when the user cancels', async () => {
    expect(await openAndClick('Cancel')).toBe(false);
  });
});
