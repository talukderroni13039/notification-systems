import { Injectable, signal } from '@angular/core';

/**
 * Ticks every 30 seconds so relative timestamps ("2 minutes ago")
 * re-render without any page interaction.
 */
@Injectable({ providedIn: 'root' })
export class ClockService {
  private readonly nowSignal = signal(Date.now());
  readonly now = this.nowSignal.asReadonly();

  constructor() {
    setInterval(() => this.nowSignal.set(Date.now()), 30_000);
  }
}
