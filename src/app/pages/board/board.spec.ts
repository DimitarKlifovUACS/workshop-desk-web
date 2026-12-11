import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { WorkshopApi } from '../../core/api/workshop-api';
import { WorkItem, WorkItemStatus } from '../../core/models';
import { Board } from './board';

const item = (id: number, description: string, status: WorkItemStatus): WorkItem => ({
  id,
  description,
  estimatedHours: 1,
  mechanicName: 'Stefan',
  status,
  orderId: 4,
  licensePlate: 'ABC-123',
});

describe('Board page', () => {
  let changeWorkItemStatus: ReturnType<typeof vi.fn>;

  async function render(items: WorkItem[]) {
    changeWorkItemStatus = vi.fn((id: number, to: WorkItemStatus) =>
      of({ ...items.find((i) => i.id === id)!, status: to }),
    );
    TestBed.configureTestingModule({
      imports: [Board],
      providers: [
        provideRouter([]),
        {
          provide: WorkshopApi,
          useValue: { getBoardWorkItems: () => of(items), changeWorkItemStatus },
        },
      ],
    });
    const fixture = TestBed.createComponent(Board);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  const columnText = (element: HTMLElement, index: number) =>
    element.querySelectorAll('section.column')[index].textContent ?? '';

  it('shows three columns with their cards and counts', async () => {
    const { element } = await render([
      item(1, 'Oil change', 'TODO'),
      item(2, 'Replace timing belt', 'IN_PROGRESS'),
      item(3, 'Wheel alignment', 'TODO'),
    ]);

    const headers = Array.from(element.querySelectorAll('.column-header')).map(
      (h) =>
        `${h.querySelector('h2')?.textContent?.trim()}: ${h.querySelector('.count')?.textContent?.trim()}`,
    );
    expect(headers).toEqual(['To do: 2', 'In progress: 1', 'Done: 0']);
    expect(columnText(element, 0)).toContain('Oil change');
    expect(columnText(element, 2)).toContain('Drop a card here');
  });

  it('moves a card with its arrow button (the keyboard alternative to dragging)', async () => {
    const { fixture, element } = await render([item(1, 'Oil change', 'TODO')]);

    (
      element.querySelector(
        'button[aria-label="Move Oil change to In progress"]',
      ) as HTMLButtonElement
    ).click();
    await fixture.whenStable();

    expect(changeWorkItemStatus).toHaveBeenCalledWith(1, 'IN_PROGRESS');
    expect(columnText(element, 1)).toContain('Oil change');
    expect(columnText(element, 0)).not.toContain('Oil change');
  });

  it('links each card to its order and has no delete button', async () => {
    const { element } = await render([item(1, 'Oil change', 'TODO')]);
    expect(element.querySelector('a.plate')?.getAttribute('href')).toBe('/orders/4');
    expect(element.querySelector('button[aria-label^="Delete"]')).toBeNull();
  });

  it('shows the empty state when no open order has work', async () => {
    const { element } = await render([]);
    expect(element.textContent).toContain('No work to do');
  });
});
