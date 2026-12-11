import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { ApiError } from '../../core/api/api-error';
import { WorkshopApi } from '../../core/api/workshop-api';
import { WorkItem, WorkItemStatus } from '../../core/models';
import { BoardStore } from './board.store';

const item = (id: number, status: WorkItemStatus): WorkItem => ({
  id,
  description: `Job ${id}`,
  estimatedHours: 1,
  mechanicName: 'Stefan',
  status,
  orderId: 4,
  licensePlate: 'ABC-123',
});

describe('BoardStore', () => {
  let changeWorkItemStatus: ReturnType<typeof vi.fn>;

  function setup(items: WorkItem[]) {
    changeWorkItemStatus = vi.fn((id: number, to: WorkItemStatus) => of(item(id, to)));
    TestBed.configureTestingModule({
      providers: [
        BoardStore,
        {
          provide: WorkshopApi,
          useValue: { getBoardWorkItems: () => of(items), changeWorkItemStatus },
        },
      ],
    });
    const store = TestBed.inject(BoardStore);
    store.load();
    return store;
  }

  it('groups the cards into the three columns', () => {
    const store = setup([
      item(1, 'TODO'),
      item(2, 'IN_PROGRESS'),
      item(3, 'TODO'),
      item(4, 'DONE'),
    ]);
    expect(store.todo().map((i) => i.id)).toEqual([1, 3]);
    expect(store.inProgress().map((i) => i.id)).toEqual([2]);
    expect(store.done().map((i) => i.id)).toEqual([4]);
  });

  it('moves a card at once, before the server has answered (optimistic)', () => {
    const store = setup([item(1, 'TODO')]);
    const answer = new Subject<WorkItem>();
    changeWorkItemStatus.mockReturnValue(answer);

    store.move(1, 'IN_PROGRESS');

    expect(store.inProgress().map((i) => i.id)).toEqual([1]);
    expect(store.saving().has(1)).toBe(true);

    answer.next(item(1, 'IN_PROGRESS'));
    expect(store.saving().has(1)).toBe(false);
  });

  it('rolls the card back and reports why when the server refuses', () => {
    const store = setup([item(1, 'IN_PROGRESS')]);
    const failures: ApiError[] = [];
    store.onMoveFailed = (error) => failures.push(error);
    changeWorkItemStatus.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { status: 409, detail: 'Cannot change work items of a completed order' },
          }),
      ),
    );

    store.move(1, 'DONE');

    expect(store.inProgress().map((i) => i.id)).toEqual([1]); // back where it was
    expect(store.done()).toEqual([]);
    expect(failures[0].message).toBe('Cannot change work items of a completed order');
    expect(store.saving().size).toBe(0);
  });

  it('a late failure of an older move does not undo a newer move', () => {
    const store = setup([item(1, 'TODO')]);
    const first = new Subject<WorkItem>();
    const second = new Subject<WorkItem>();
    changeWorkItemStatus.mockReturnValueOnce(first).mockReturnValueOnce(second);

    store.move(1, 'IN_PROGRESS'); // move 1
    store.move(1, 'DONE'); // move 2, before move 1 answered

    second.next(item(1, 'DONE')); // move 2 succeeds
    first.error(new HttpErrorResponse({ status: 0 })); // move 1 fails afterwards

    expect(store.done().map((i) => i.id)).toEqual([1]); // still DONE, not rolled back to TODO
  });

  it('ignores a drop into the same column', () => {
    const store = setup([item(1, 'TODO')]);
    store.move(1, 'TODO');
    expect(changeWorkItemStatus).not.toHaveBeenCalled();
  });
});
