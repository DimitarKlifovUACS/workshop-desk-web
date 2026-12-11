import { TestBed } from '@angular/core/testing';
import { WorkItem, WorkItemStatus } from '../../../core/models';
import { WorkItemCard } from './work-item-card';

const item = (status: WorkItemStatus): WorkItem => ({
  id: 7,
  description: 'Replace brake pads',
  estimatedHours: 1.5,
  mechanicName: 'Stefan',
  status,
  orderId: 4,
  licensePlate: 'ABC-123',
});

describe('WorkItemCard', () => {
  async function render(status: WorkItemStatus, locked = false) {
    const fixture = TestBed.createComponent(WorkItemCard);
    fixture.componentRef.setInput('item', item(status));
    fixture.componentRef.setInput('locked', locked);
    const moves: WorkItemStatus[] = [];
    fixture.componentInstance.moveTo.subscribe((to) => moves.push(to));
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const button = (label: string) =>
      element.querySelector(`button[aria-label^="${label}"]`) as HTMLButtonElement | null;
    return { element, moves, button };
  }

  it('shows the description, mechanic and hours', async () => {
    const { element } = await render('TODO');
    expect(element.textContent).toContain('Replace brake pads');
    expect(element.textContent).toContain('Stefan');
    expect(element.textContent).toContain('1.5 h');
  });

  it('a TODO item can only move forward, to In progress', async () => {
    const { moves, button } = await render('TODO');
    expect(button('Move Replace brake pads back')).toBeNull();

    button('Move Replace brake pads to In progress')?.click();
    expect(moves).toEqual(['IN_PROGRESS']);
  });

  it('an IN_PROGRESS item can move both ways', async () => {
    const { moves, button } = await render('IN_PROGRESS');
    button('Move Replace brake pads back to To do')?.click();
    button('Move Replace brake pads to Done')?.click();
    expect(moves).toEqual(['TODO', 'DONE']);
  });

  it('a DONE item can only move back', async () => {
    const { button } = await render('DONE');
    expect(button('Move Replace brake pads to')).toBeNull();
    expect(button('Move Replace brake pads back to In progress')).not.toBeNull();
  });

  it('has no buttons when the order is locked', async () => {
    const { element } = await render('DONE', true);
    expect(element.querySelectorAll('button').length).toBe(0);
  });
});
