import { TestBed } from '@angular/core/testing';
import { MoneyTotal } from './money-total';

describe('MoneyTotal', () => {
  async function render(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(MoneyTotal);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('formats the amount as euros with two decimals', async () => {
    const element = await render({ amount: 150 });
    expect(element.querySelector('.amount')?.textContent).toBe('€150.00');
  });

  it('shows an optional label', async () => {
    const element = await render({ amount: 12.5, label: 'Parts total' });
    expect(element.querySelector('.label')?.textContent).toBe('Parts total');
    expect(element.querySelector('.amount')?.textContent).toBe('€12.50');
  });

  it('has a large variant', async () => {
    const element = await render({ amount: 1, size: 'large' });
    expect(element.classList).toContain('large');
  });
});
