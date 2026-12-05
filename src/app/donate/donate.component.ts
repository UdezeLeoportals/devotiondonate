import { Component, OnInit, OnDestroy, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

/**
 * DonateComponent — PayPal Donate SDK integration
 *
 * SETUP (one-time):
 * ─────────────────
 * You have TWO options to identify your PayPal account:
 *
 *   Option A — hosted_button_id (recommended):
 *     1. Go to https://www.paypal.com/donate/buttons
 *     2. Create a Donate button → PayPal gives you a hosted_button_id
 *     3. Set HOSTED_BUTTON_ID below to that value
 *     NOTE: with hosted_button_id, PayPal's dashboard controls some settings
 *           (currency, recurring, etc.), so frontend params may be partially overridden.
 *
 *   Option B — business email (simpler, full frontend control):
 *     1. Set PAYPAL_EMAIL to your PayPal email address
 *     2. Leave HOSTED_BUTTON_ID empty
 *     This gives the frontend full control over currency, amount, recurring.
 *
 * For testing, set ENV = 'sandbox' and use sandbox credentials.
 * For live, set ENV = 'production' (or remove the env param entirely).
 */
@Component({
  selector: 'app-donate',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="donate-wrapper my-4">
      <div class="donate-card mx-auto">

        <!-- Card Header -->
        <div class="donate-header text-center">
          <i class="bi bi-heart-fill text-white" style="font-size: 2rem;"></i>
          <h3 class="text-white mt-2 mb-1">Support DevotionSocial</h3>
          <p class="text-white-50 mb-0 small">
            Your donation helps us keep this platform running and growing.
          </p>
        </div>

        <div class="donate-body p-4">

          <!-- 1. Currency Selector -->
          <div class="mb-3">
            <label class="form-label fw-semibold">Currency</label>
            <div class="d-flex gap-2 flex-wrap">
              @for (c of currencies; track c.code) {
                <button class="btn currency-btn flex-fill"
                        [class.active]="selectedCurrency === c.code"
                        (click)="selectCurrency(c.code)">
                  {{ c.symbol }} {{ c.code }}
                </button>
              }
            </div>
          </div>

          <!-- 2. Preset Amounts -->
          <div class="mb-3">
            <label class="form-label fw-semibold">Choose an amount</label>
            <div class="d-flex gap-2 flex-wrap">
              @for (amt of getPresetsForCurrency(); track amt) {
                <button class="btn preset-btn"
                        [class.active]="selectedAmount === amt && !useCustomAmount"
                        (click)="selectPreset(amt)">
                  {{ getCurrencySymbol() }}{{ amt }}
                </button>
              }
              <button class="btn preset-btn"
                      [class.active]="useCustomAmount"
                      (click)="enableCustomAmount()">
                Other
              </button>
            </div>
          </div>

          <!-- 3. Custom Amount -->
          @if (useCustomAmount) {
            <div class="mb-3">
              <div class="input-group">
                <span class="input-group-text fw-bold">{{ getCurrencySymbol() }}</span>
                <input type="number" class="form-control" [(ngModel)]="customAmount"
                       placeholder="Enter amount" min="1" step="0.01"
                       (ngModelChange)="onCustomAmountChange()">
              </div>
            </div>
          }

          <!-- 4. Recurring Toggle -->
          <div class="mb-4">
            <!-- <div class="form-check form-switch">
              <input class="form-check-input" type="checkbox" id="recurringToggle"
                     [(ngModel)]="isRecurring" (ngModelChange)="onRecurringChange()">
              <label class="form-check-label" for="recurringToggle">
                 Make this a monthly donation
              </label>
            </div> -->
          <!--  @if (isRecurring) {
              <p class="text-muted small mt-1 mb-0">
                <i class="bi bi-arrow-repeat"></i>
                {{ getCurrencySymbol() }}{{ getEffectiveAmount() }} will be charged every month.
                Cancel anytime from your PayPal account.
              </p>
            } -->
            <p class="text-muted small mt-1 mb-0">
                <i class="bi bi-arrow-repeat"></i>
                If you want to make this a monthly recurring donation, please🙏 we do not automate such deductions from your account,
                you can send us an email at <a href="mailto:devotion.social.2026@gmail.com">devotion.social.2026@gmail.com</a>,
                or a Whatsapp message at <a href="https://wa.me/393669956785">+39 366 995 6785</a>, 
                and we will send you reminders. Thank you for your support!
              </p>
          </div>

          <!-- 5. Summary -->
          @if (getEffectiveAmount() > 0) {
            <div class="summary-box mb-3 p-3 text-center">
              <span class="text-muted small">You're donating</span>
              <div class="fs-3 fw-bold text-primary">
                {{ getCurrencySymbol() }}{{ getEffectiveAmount() }}
                <span class="fs-6 fw-normal text-muted">{{ selectedCurrency }}</span>
              </div>
              @if (isRecurring) {
                <span class="badge bg-primary"><i class="bi bi-arrow-repeat"></i> Monthly</span>
              } @else {
                <span class="badge bg-secondary">One-time</span>
              }
            </div>
          }

          <!-- 6. PayPal Donate Button -->
          <div id="paypal-donate-button-container" class="text-center"></div>

          @if (!sdkLoaded) {
            <div class="text-center py-3">
              <div class="spinner-border spinner-border-sm text-primary"></div>
              <span class="small text-muted ms-2">Loading payment options...</span>
            </div>
          }

          @if (sdkLoadError) {
            <div class="alert alert-warning mt-2 text-center small">
              <i class="bi bi-exclamation-triangle"></i> Could not load PayPal.
              <button class="btn btn-link btn-sm p-0 ms-1" (click)="loadPayPalDonateSDK()">Retry</button>
            </div>
          }

          @if (donationComplete) {
            <div class="alert alert-success mt-3 text-center">
              <i class="bi bi-check-circle-fill"></i>
              Thank you for your generous donation! God bless you.
            </div>
          }

          <!-- Footer Info -->
          <div class="text-center mt-3">
            <p class="text-muted small mb-1">
              <i class="bi bi-shield-check"></i> Payments are securely processed by PayPal.
            </p>
            <p class="text-muted small mb-0">
              You don't need a PayPal account — credit and debit cards accepted.
            </p>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .donate-wrapper {
      max-width: 520px;
      margin: 0 auto;
      padding: 0 1rem;
    }
    .donate-card {
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(0,0,0,0.12);
      background: #fff;
    }
    .donate-header {
      background: linear-gradient(135deg, #1565c0, #1e88e5);
      padding: 32px 24px 28px;
    }

    .currency-btn {
      border: 2px solid #dee2e6;
      border-radius: 10px;
      font-weight: 600;
      padding: 8px 4px;
      transition: all 0.15s;
      background: #f8f9fa;
    }
    .currency-btn.active {
      border-color: #1565c0;
      background: #e3f2fd;
      color: #1565c0;
    }
    .currency-btn:hover:not(.active) {
      border-color: #90caf9;
      background: #f0f7ff;
    }

    .preset-btn {
      border: 2px solid #dee2e6;
      border-radius: 10px;
      font-weight: 600;
      padding: 10px 18px;
      min-width: 80px;
      transition: all 0.15s;
      background: #f8f9fa;
    }
    .preset-btn.active {
      border-color: #1565c0;
      background: #1565c0;
      color: white;
    }
    .preset-btn:hover:not(.active) {
      border-color: #90caf9;
      background: #f0f7ff;
    }

    .summary-box {
      background: #f8f9fa;
      border-radius: 12px;
      border: 1px solid #e0e0e0;
    }

    @media (max-width: 576px) {
      .donate-wrapper { padding: 0 0.5rem; }
      .preset-btn { min-width: 64px; padding: 8px 12px; font-size: 0.9rem; }
    }
  `]
})
export class DonateComponent implements OnInit, OnDestroy {

  // ════════════════════════════════════════════════════════════
  //  CONFIGURATION — Replace with your real PayPal details
  // ════════════════════════════════════════════════════════════

  // Option A: hosted button (create at paypal.com/donate/buttons)
  private readonly HOSTED_BUTTON_ID = '';   // e.g. 'ABC123XYZ456'

  // Option B: your PayPal email (gives full frontend control)
  private readonly PAYPAL_EMAIL = 'devotion.social.2026@gmail.com';  // ← REPLACE

  // 'sandbox' for testing, 'production' for live
  private readonly ENV: 'sandbox' | 'production' = 'production';

  // ════════════════════════════════════════════════════════════

   currencies = [
  { code: 'EUR', symbol: '€',  presets: [5, 10, 25] },   // Eurozone
  { code: 'GBP', symbol: '£',  presets: [5, 10, 25] },   // UK
  { code: 'USD', symbol: '$',  presets: [5, 10, 25] },   // USA

  { code: 'CAD', symbol: 'C$', presets: [5, 10, 25] },   // Canada
  { code: 'AUD', symbol: 'A$', presets: [5, 10, 25] },   // Australia
  { code: 'SGD', symbol: 'S$', presets: [5, 10, 25] },   // Singapore 
  { code: 'CHF', symbol: 'CHF', presets: [5, 10, 25] },  // Switzerland

  { code: 'NZD', symbol: 'NZ$', presets: [5, 10, 25] },  // New Zealand
  { code: 'SEK', symbol: 'kr',  presets: [50, 100, 200] }, // Sweden
  { code: 'NOK', symbol: 'kr',  presets: [50, 100, 200] }, // Norway
  { code: 'DKK', symbol: 'kr',  presets: [50, 100, 200] }, // Denmark 

  { code: 'BRL', symbol: 'R$', presets: [10, 50, 100] },   // Brazil
  { code: 'MXN', symbol: '$',  presets: [50, 100, 200] },  // Mexico
 
  { code: 'ZAR', symbol: 'R',   presets: [50, 100, 200] }, // South Africa  
  { code: 'ILS', symbol: '₪',   presets: [50, 100, 200] }, // Israel 
];

  selectedCurrency = 'EUR';
  selectedAmount = 5;
  customAmount: number | null = null;
  useCustomAmount = false;
  isRecurring = false;

  sdkLoaded = false;
  sdkLoadError = false;
  donationComplete = false;

  private scriptEl: HTMLScriptElement | null = null;
  private renderDebounce: any = null;

  constructor(private zone: NgZone) {}

  ngOnInit(): void {
    this.loadPayPalDonateSDK();
  }

  ngOnDestroy(): void {
    if (this.renderDebounce) clearTimeout(this.renderDebounce);
  }

  // ──────────────── Currency & Amount ────────────────

  selectCurrency(code: string): void {
    this.selectedCurrency = code;
    const presets = this.getPresetsForCurrency();
    this.selectedAmount = presets[0];
    this.useCustomAmount = false;
    this.customAmount = null;
    this.scheduleRender();
  }

  getPresetsForCurrency(): number[] {
    return this.currencies.find(c => c.code === this.selectedCurrency)?.presets || [5, 10, 25];
  }

  getCurrencySymbol(): string {
    return this.currencies.find(c => c.code === this.selectedCurrency)?.symbol || '€';
  }

  selectPreset(amount: number): void {
    this.selectedAmount = amount;
    this.useCustomAmount = false;
    this.customAmount = null;
    this.scheduleRender();
  }

  enableCustomAmount(): void {
    this.useCustomAmount = true;
    this.customAmount = null;
  }

  onCustomAmountChange(): void {
    if (this.customAmount && this.customAmount > 0) {
      this.scheduleRender();
    }
  }

  onRecurringChange(): void {
    this.scheduleRender();
  }

  getEffectiveAmount(): number {
    if (this.useCustomAmount && this.customAmount && this.customAmount > 0) {
      return this.customAmount;
    }
    return this.selectedAmount;
  }

  // ──────────────── PayPal SDK ────────────────

  loadPayPalDonateSDK(): void {
    this.sdkLoadError = false;

    if ((window as any).PayPal?.Donation) {
      this.sdkLoaded = true;
      this.scheduleRender();
      return;
    }

    const existing = document.getElementById('paypal-donate-sdk');
    if (existing) existing.remove();

    const script = document.createElement('script');
    script.id = 'paypal-donate-sdk';
    script.src = 'https://www.paypalobjects.com/donate/sdk/donate-sdk.js';
    script.charset = 'UTF-8';
    script.async = true;
    script.onload = () => {
      this.zone.run(() => {
        this.sdkLoaded = true;
        this.scheduleRender();
      });
    };
    script.onerror = () => {
      this.zone.run(() => {
        this.sdkLoadError = true;
      });
    };
    document.head.appendChild(script);
    this.scriptEl = script;
  }

  /** Debounce rapid re-renders (e.g. typing custom amount) */
  private scheduleRender(): void {
    if (this.renderDebounce) clearTimeout(this.renderDebounce);
    this.renderDebounce = setTimeout(() => this.renderPayPalButton(), 300);
  }

  private renderPayPalButton(): void {
    if (!this.sdkLoaded || !(window as any).PayPal?.Donation) return;

    const container = document.getElementById('paypal-donate-button-container');
    if (container) container.innerHTML = '';

    const amount = this.getEffectiveAmount();
    if (amount <= 0) return;

    const config: any = {
      onComplete: (params: any) => {
        this.zone.run(() => {
          this.donationComplete = true;
          setTimeout(() => { this.donationComplete = false; }, 15000);
        });
      }
    };

    if (this.HOSTED_BUTTON_ID) {
      // Hosted button — PayPal dashboard controls most settings
      config.hosted_button_id = this.HOSTED_BUTTON_ID;
      if (this.ENV === 'sandbox') config.env = 'sandbox';
    } else {
      // Business email — full frontend control
      config.business = this.PAYPAL_EMAIL;
      config.currency_code = this.selectedCurrency;
      config.amount = amount;
      config.item_name = 'DevotionSocial Donation';
      config.no_recurring = this.isRecurring ? '0' : '1';
      if (this.ENV === 'sandbox') config.env = 'sandbox';
    }

    config.image = {
      src: 'https://www.paypalobjects.com/en_US/i/btn/btn_donate_LG.gif',
      title: 'PayPal - The safer, easier way to donate',
      alt: 'Donate with PayPal'
    };

    try {
      (window as any).PayPal.Donation.Button(config)
        .render('#paypal-donate-button-container');
    } catch (e) {
      console.error('PayPal render error:', e);
    }
  }
}
