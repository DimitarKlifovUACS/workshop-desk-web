import { TestBed } from '@angular/core/testing';
import { StatusBadge } from './status-badge';

describe('StatusBadge', () => {
  async function render(status: string) {
    const fixture = TestBed.createComponent(StatusBadge);
    fixture.componentRef.setInput('status', status);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it.each([
    ['OPEN', 'Open', 'tone-accent'],
    ['COMPLETED', 'Completed', 'tone-success'],
    ['TODO', 'To do', 'tone-todo'],
    ['IN_PROGRESS', 'In progress', 'tone-warning'],
    ['DONE', 'Done', 'tone-success'],
  ])('shows %s as the label "%s" with its colour', async (status, label, toneClass) => {
    const element = await render(status);
    expect(element.textContent?.trim()).toBe(label);
    expect(element.classList).toContain(toneClass);
  });
});
