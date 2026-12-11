import { TestBed } from '@angular/core/testing';
import { NewPart } from '../../../core/models';
import { PartForm } from './part-form';

describe('PartForm', () => {
  async function render() {
    const fixture = TestBed.createComponent(PartForm);
    const saved: NewPart[] = [];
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
    return { saved, type, submit };
  }

  it('rejects a zero price and a fractional quantity', async () => {
    const { saved, type, submit } = await render();
    type('name', 'Brake pads');
    type('quantity', '1.5');
    type('unitPrice', '0');
    await submit();
    expect(saved).toEqual([]);
  });

  it('submits a valid part with numbers, not text', async () => {
    const { saved, type, submit } = await render();
    type('name', ' Brake pads ');
    type('quantity', '2');
    type('unitPrice', '45');
    await submit();
    expect(saved).toEqual([{ name: 'Brake pads', quantity: 2, unitPrice: 45 }]);
  });
});
