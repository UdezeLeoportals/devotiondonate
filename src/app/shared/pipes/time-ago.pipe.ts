import { Pipe, PipeTransform, OnDestroy, ChangeDetectorRef } from '@angular/core';

/**
 * TimeAgo pipe - mirrors the JS TimeAgoManager from devotionals_vid.js
 * Usage: {{ post.datetime | timeAgo }}
 * Auto-updates every 2 minutes via interval.
 */
@Pipe({
  name: 'timeAgo',
  standalone: true,
  pure: false // impure so it re-evaluates
})
export class TimeAgoPipe implements PipeTransform, OnDestroy {
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastValue = '';

  constructor(private cdr: ChangeDetectorRef) {}

  transform(value: string | Date, prefix = '', suffix = ' ago'): string {
    if (!value) return 'Unknown time';

    const timeAgo = TimeAgoPipe.timeDifferenceHuman(value);
    const result = `${prefix}${timeAgo}${suffix}`;

    if (result !== this.lastValue) {
      this.lastValue = result;
      this.startTimer();
    }

    return result;
  }

  /**
   * Mirrors JS TimeAgoManager.timeDifferenceHuman() and PHP DevotionalController::timeDifferenceHuman()
   */
  static timeDifferenceHuman(timestamp: string | Date): string {
    let inputDate: Date;

    if (typeof timestamp === 'string') {
      inputDate = new Date(
        timestamp.includes('T') ? timestamp : timestamp.replace(' ', 'T') + 'Z'
      );
    } else {
      inputDate = timestamp;
    }

    if (isNaN(inputDate.getTime())) return 'Unknown time';

    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - inputDate.getTime()) / 1000);

    if (diffInSeconds < 0) return 'Just now';

    const totalMinutes = Math.floor(diffInSeconds / 60);
    const totalHours = Math.floor(diffInSeconds / 3600);
    const totalDays = Math.floor(diffInSeconds / 86400);
    const totalMonths = Math.floor(totalDays / 30);
    const totalYears = Math.floor(totalDays / 365);

    if (totalYears >= 2) return `${totalYears} years`;
    if (totalMonths >= 1) return `${totalMonths} month${totalMonths > 1 ? 's' : ''}`;
    if (totalDays >= 1) return `${totalDays} day${totalDays > 1 ? 's' : ''}`;
    if (totalHours >= 1) return `${totalHours} hour${totalHours > 1 ? 's' : ''}`;
    if (totalMinutes >= 1) return `${totalMinutes} minute${totalMinutes > 1 ? 's' : ''}`;
    return `${diffInSeconds} second${diffInSeconds !== 1 ? 's' : ''}`;
  }

  private startTimer(): void {
    if (this.timer) return;
    // Auto-refresh every 2 minutes (mirrors JS TimeAgoManager interval)
    this.timer = setInterval(() => {
      this.cdr.markForCheck();
    }, 120_000);
  }

  ngOnDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
