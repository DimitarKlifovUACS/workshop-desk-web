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

  describe('two quick moves of the same card', () => {
    const failed = () => new HttpErrorResponse({ status: 0 });
    let first: Subject<WorkItem>;
    let second: Subject<WorkItem>;
    let store: BoardStore;
    let failures: ApiError[];

    beforeEach(() => {
      store = setup([item(1, 'TODO')]);
      first = new Subject<WorkItem>();
      second = new Subject<WorkItem>();
      changeWorkItemStatus.mockReturnValueOnce(first).mockReturnValueOnce(second);
      failures = [];
      store.onMoveFailed = (error) => failures.push(error);

      store.move(1, 'IN_PROGRESS');
      store.move(1, 'DONE'); // before the first move is answered
    });

    it('both fail: the card goes back to its original column, with one message', () => {
      first.error(failed());
      second.error(failed());

      expect(store.todo().map((i) => i.id)).toEqual([1]); // not IN_PROGRESS: that was never saved
      expect(store.inProgress()).toEqual([]);
      expect(failures.length).toBe(1);
      expect(store.saving().size).toBe(0);
    });

    it('only the second fails: the card goes back to the column that was saved', () => {
      first.next(item(1, 'IN_PROGRESS'));
      second.error(failed());

      expect(store.inProgress().map((i) => i.id)).toEqual([1]);
      expect(failures.length).toBe(1);
    });

    it('only the first fails: the card stays where the second move put it, without a message', () => {
      first.error(failed());
      expect(store.done().map((i) => i.id)).toEqual([1]); // no jump while the second move is saved
      second.next(item(1, 'DONE'));

      expect(store.done().map((i) => i.id)).toEqual([1]);
      expect(failures).toEqual([]);
      expect(store.saving().size).toBe(0);
    });

    it('saves them one after the other, so they cannot reach the server in the wrong order', () => {
      expect(changeWorkItemStatus.mock.calls).toEqual([[1, 'IN_PROGRESS']]);

      first.next(item(1, 'IN_PROGRESS'));
      expect(changeWorkItemStatus.mock.calls).toEqual([
        [1, 'IN_PROGRESS'],
        [1, 'DONE'],
      ]);
    });
  });

  it('moved away and back while the first save fails: nothing left to save or report', () => {
    const store = setup([item(1, 'TODO')]);
    const answer = new Subject<WorkItem>();
    changeWorkItemStatus.mockReturnValueOnce(answer);
    const onMoveFailed = vi.fn();
    store.onMoveFailed = onMoveFailed;

    store.move(1, 'IN_PROGRESS');
    store.move(1, 'TODO');
    answer.error(new HttpErrorResponse({ status: 0 }));

    expect(store.todo().map((i) => i.id)).toEqual([1]);
    expect(changeWorkItemStatus).toHaveBeenCalledTimes(1);
    expect(onMoveFailed).not.toHaveBeenCalled();
    expect(store.saving().size).toBe(0);
  });

  it('ignores a drop into the same column', () => {
    const store = setup([item(1, 'TODO')]);
    store.move(1, 'TODO');
    expect(changeWorkItemStatus).not.toHaveBeenCalled();
  });
});
