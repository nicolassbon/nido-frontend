import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { appConfig } from '../../app.config';
import { ApiWarmupService } from '../../core/warmup/api-warmup.service';
import { Landing } from './landing';

describe('Landing', () => {
  const warmup = { wakeAfterLoad: vi.fn() };

  beforeEach(async () => {
    warmup.wakeAfterLoad.mockClear();
    await TestBed.configureTestingModule({
      imports: [Landing],
      providers: [...appConfig.providers, { provide: ApiWarmupService, useValue: warmup }],
    }).compileComponents();
  });

  it('asks the warmup service to wake the API once after rendering', async () => {
    const fixture = TestBed.createComponent(Landing);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(warmup.wakeAfterLoad).toHaveBeenCalledTimes(1);
    fixture.destroy();
  });
});
