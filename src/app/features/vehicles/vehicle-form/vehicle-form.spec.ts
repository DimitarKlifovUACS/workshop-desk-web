import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NewVehicle } from '../../../core/models';
import { VehicleForm } from './vehicle-form';

@Component({
  imports: [VehicleForm],
  template: `<app-vehicle-form [fieldErrors]="fieldErrors()" (submitted)="saved = $event" />`,
})
class Host {
  fieldErrors = signal<Record<string, string>>({});
  saved: NewVehicle | null = null;
}

describe('VehicleForm', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    const type = async (name: string, value: string) => {
      const input = element.querySelector(`input[formcontrolname="${name}"]`) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
      await fixture.whenStable();
    };
    const submit = async () => {
      (element.querySelector('button[type="submit"]') as HTMLButtonElement).click();
      await fixture.whenStable();
    };
    return { fixture, element, type, submit };
  }

  it('does not submit an empty form and shows the required messages', async () => {
    const { fixture, element, submit } = await render();
    await submit();

    expect(fixture.componentInstance.saved).toBeNull();
    expect(element.textContent).toContain('The license plate is required.');
    expect(element.textContent).toContain('The make is required.');
  });

  it('rejects a year before 1886', async () => {
    const { element, type, submit } = await render();
    await type('year', '1850');
    await submit();

    expect(element.textContent).toContain('Enter a year between 1886');
  });

  it('submits trimmed values with an upper-case plate', async () => {
    const { fixture, type, submit } = await render();
    await type('licensePlate', ' sk-1234-ab ');
    await type('ownerName', ' Ana Petrova ');
    await type('make', 'Toyota');
    await type('model', 'Corolla');
    await type('year', '2018');
    await submit();

    expect(fixture.componentInstance.saved).toEqual({
      licensePlate: 'SK-1234-AB',
      ownerName: 'Ana Petrova',
      make: 'Toyota',
      model: 'Corolla',
      year: 2018,
    });
  });

  it('shows a validation message sent back by the API on its field', async () => {
    const { fixture, element } = await render();
    fixture.componentInstance.fieldErrors.set({ licensePlate: 'must not be blank' });
    await fixture.whenStable();

    expect(element.textContent).toContain('must not be blank');
  });
});
