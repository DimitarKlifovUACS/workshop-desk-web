import { TestBed } from '@angular/core/testing';
import { NewWorkItem } from '../../../core/models';
import { WorkItemForm } from './work-item-form';

describe('WorkItemForm', () => {
  async function render() {
    const fixture = TestBed.createComponent(WorkItemForm);
    const saved: NewWorkItem[] = [];
    fixture.componentInstance.submitted.subscribe((value) => saved.push(value));
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const type = (name: string, value: string) => {
      const input = element.querySelector(`input[formcontrolname="${name}"]`) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    const submit = async () => {
      (element.querySelector('button[type="submit"]') as HTMLButtonElement).click();
      await fixture.whenStable();
    };
    return { fixture, element, saved, type, submit };
  }

  it('does not submit without a description and mechanic', async () => {
    const { element, saved, submit } = await render();
    await submit();
    expect(saved).toEqual([]);
    expect(element.textContent).toContain('Describe the work.');
  });

  it('rejects hours below 0.1', async () => {
    const { saved, type, submit } = await render();
    type('description', 'Oil change');
    type('mechanicName', 'Stefan');
    type('estimatedHours', '0');
    await submit();
    expect(saved).toEqual([]);
  });

  it('submits trimmed values and can be reset', async () => {
    const { fixture, element, saved, type, submit } = await render();
    type('description', ' Oil change ');
    type('mechanicName', 'Stefan');
    type('estimatedHours', '0.5');
    await submit();

    expect(saved).toEqual([
      { description: 'Oil change', mechanicName: 'Stefan', estimatedHours: 0.5 },
    ]);

    fixture.componentInstance.reset();
    await fixture.whenStable();
    expect(
      (element.querySelector('input[formcontrolname="description"]') as HTMLInputElement).value,
    ).toBe('');
    // after a reset the empty form must not show error messages
    expect(element.querySelectorAll('mat-error').length).toBe(0);
  });
});
