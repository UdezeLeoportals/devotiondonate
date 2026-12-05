import { Component, OnInit, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

declare var FlutterwaveCheckout: any;

@Component({
  selector: 'app-donate-naira',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="donate-wrapper my-4">
      <div class="donate-card mx-auto">

        <div class="donate-header text-center">
          <i class="bi bi-heart-fill text-white" style="font-size: 2rem;"></i>
          <h3 class="text-white mt-2 mb-1">Support DevotionSocial</h3>
          <p class="text-white-50 mb-0 small">Donate in your local African currency</p>
        </div>

        <div class="donate-body p-4">

          <!-- Currency Selector -->
          <div class="mb-3">
            <label class="form-label fw-semibold">Select your currency</label>
            <div class="d-flex gap-2 flex-wrap">
              @for (c of currencies; track c.code) {
                <button class="btn currency-btn"
                        [class.active]="selectedCurrency === c.code"
                        (click)="selectCurrency(c.code)">
                  {{ c.flag }} {{ c.code }}
                </button>
              }
            </div>
            <small class="text-muted mt-1 d-block">
              {{ getCurrencyLabel() }}
            </small>
          </div>

          <!-- Preset Amounts -->
          <div class="mb-3">
            <label class="form-label fw-semibold">Choose an amount</label>
            <div class="d-flex gap-2 flex-wrap">
              @for (amt of getPresets(); track amt) {
                <button class="btn preset-btn"
                        [class.active]="selectedAmount === amt && !useCustomAmount"
                        (click)="selectPreset(amt)">
                  {{ getSymbol() }}{{ amt.toLocaleString() }}
                </button>
              }
              <button class="btn preset-btn"
                      [class.active]="useCustomAmount"
                      (click)="enableCustom()">
                Other
              </button>
            </div>
          </div>

          <!-- Custom Amount -->
          @if (useCustomAmount) {
            <div class="mb-3">
              <div class="input-group">
                <span class="input-group-text fw-bold">{{ getSymbol() }}</span>
                <input type="number" class="form-control" [(ngModel)]="customAmount"
                       placeholder="Enter amount" min="1" step="1">
              </div>
            </div>
          }

          <!-- Email -->
          <div class="mb-3">
            <label class="form-label fw-semibold">Your email (for receipt)</label>
            <input type="email" class="form-control" [(ngModel)]="donorEmail"
                   placeholder="you@example.com">
          </div>

          <!-- Name -->
          <div class="mb-3">
            <label class="form-label fw-semibold">Your name
              <span class="text-muted fw-normal">(optional)</span>
            </label>
            <input type="text" class="form-control" [(ngModel)]="donorName"
                   placeholder="John Doe">
          </div>

          <!-- Phone -->
          <div class="mb-3">
            <label class="form-label fw-semibold">Phone number
              <span class="text-muted fw-normal">(optional)</span>
            </label>
            <input type="tel" class="form-control" [(ngModel)]="donorPhone"
                   placeholder="+234...">
          </div>

          <!-- Summary -->
          @if (getEffectiveAmount() > 0) {
            <div class="summary-box mb-3 p-3 text-center">
              <span class="text-muted small">You're donating</span>
              <div class="fs-3 fw-bold text-success">
                {{ getSymbol() }}{{ getEffectiveAmount().toLocaleString() }}
                <span class="fs-6 fw-normal text-muted">{{ selectedCurrency }}</span>
              </div>
              <span class="badge bg-success">One-time</span>
              @if (selectedCurrency !== 'NGN') {
                <div class="text-muted small mt-1">
                  Flutterwave will convert to NGN at the current exchange rate
                </div>
              }
            </div>
          }

          <!-- Pay Button -->
          <button class="btn btn-success btn-lg w-100 mb-3"
                  [disabled]="!canPay()"
                  (click)="payWithFlutterwave()">
            <i class="bi bi-credit-card"></i>
            Donate {{ getSymbol() }}{{ getEffectiveAmount().toLocaleString() }} {{ selectedCurrency }}
          </button>

          @if (donationComplete) {
            <div class="alert alert-success text-center">
              <i class="bi bi-check-circle-fill"></i>
              Thank you for your generous donation! Remain blessed.
              @if (lastTxRef) {
                <div class="small mt-1 text-muted">Ref: {{ lastTxRef }}</div>
              }
            </div>
          }

          @if (donationFailed) {
            <div class="alert alert-warning text-center">
              <i class="bi bi-exclamation-triangle"></i>
              Donation was cancelled or could not be completed.
            </div>
          }

          <div class="text-center mt-3">
            <p class="text-muted small mb-0">
              <i class="bi bi-shield-check"></i>
              Secured by Flutterwave. Cards, bank transfers, USSD & mobile money accepted.
            </p>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .donate-wrapper { max-width: 560px; margin: 0 auto; padding: 0 1rem; }
    .donate-card { border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.12); background: #fff; }
    .donate-header { background: linear-gradient(135deg, #f5a623, #f77f00); padding: 32px 24px 28px; }
    .currency-btn {
      border: 2px solid #dee2e6; border-radius: 8px; font-weight: 600;
      padding: 6px 12px; font-size: 0.85rem; transition: all 0.15s; background: #f8f9fa;
    }
    .currency-btn.active { border-color: #f5a623; background: #f5a623; color: white; }
    .currency-btn:hover:not(.active) { border-color: #f5a623; background: #fff8ed; }
    .preset-btn {
      border: 2px solid #dee2e6; border-radius: 10px; font-weight: 600;
      padding: 10px 16px; min-width: 80px; transition: all 0.15s; background: #f8f9fa;
    }
    .preset-btn.active { border-color: #f5a623; background: #f5a623; color: white; }
    .preset-btn:hover:not(.active) { border-color: #f5a623; background: #fff8ed; }
    .summary-box { background: #f8f9fa; border-radius: 12px; border: 1px solid #e0e0e0; }
    @media (max-width: 576px) {
      .donate-wrapper { padding: 0 0.5rem; }
      .preset-btn { min-width: 64px; padding: 8px 10px; font-size: 0.85rem; }
      .currency-btn { padding: 4px 8px; font-size: 0.8rem; }
    }
  `]
})
export class DonateNairaComponent implements OnInit {

  // ════════════════════════════════════════════════════════════
  //  Replace with your Flutterwave public key
  //  Get from: https://dashboard.flutterwave.com → Settings → API Keys
  // ════════════════════════════════════════════════════════════
  private readonly FLW_PUBLIC_KEY = 'FLWPUBK-923df1486ae11d5f6849d73ad685b843-X'; // ← REPLACE
  // ════════════════════════════════════════════════════════════

  currencies = [
    { code: 'NGN', symbol: '₦',   flag: '🇳🇬', label: 'Nigerian Naira',         presets: [1000, 2000, 5000, 10000, 20000] },
    { code: 'GHS', symbol: 'GH₵', flag: '🇬🇭', label: 'Ghanaian Cedi',          presets: [20, 50, 100, 200, 500] },
    { code: 'KES', symbol: 'KSh',  flag: '🇰🇪', label: 'Kenyan Shilling',        presets: [500, 1000, 2000, 5000, 10000] },
    { code: 'ZAR', symbol: 'R',    flag: '🇿🇦', label: 'South African Rand',     presets: [50, 100, 200, 500, 1000] },
    { code: 'UGX', symbol: 'USh',  flag: '🇺🇬', label: 'Ugandan Shilling',       presets: [5000, 10000, 20000, 50000, 100000] },
    { code: 'TZS', symbol: 'TSh',  flag: '🇹🇿', label: 'Tanzanian Shilling',     presets: [5000, 10000, 20000, 50000, 100000] },
    { code: 'RWF', symbol: 'FRw',  flag: '🇷🇼', label: 'Rwandan Franc',          presets: [1000, 2000, 5000, 10000, 20000] },
    { code: 'XAF', symbol: 'FCFA', flag: '🇨🇲', label: 'Central African CFA',    presets: [1000, 2000, 5000, 10000, 25000] },
     { code: 'ZMW', symbol: 'ZK',   flag: '🇿🇲', label: 'Zambian Kwacha',         presets: [50, 100, 200, 500, 1000] },
     { code: 'EGP', symbol: 'E£',   flag: '🇪🇬', label: 'Egyptian Pound',         presets: [100, 200, 500, 1000, 2000] },
    { code: 'ETB', symbol: 'Br',   flag: '🇪🇹', label: 'Ethiopian Birr',         presets: [200, 500, 1000, 2000, 5000] },
  ];

  selectedCurrency = 'NGN';
  selectedAmount = 2000;
  customAmount: number | null = null;
  useCustomAmount = false;
  donorEmail = '';
  donorName = '';
  donorPhone = '';
  donationComplete = false;
  donationFailed = false;
  lastTxRef = '';
  private sdkLoaded = false;

  constructor(private zone: NgZone) {}

  ngOnInit(): void { this.loadFlutterwaveScript(); }

  selectCurrency(code: string): void {
    this.selectedCurrency = code;
    const c = this.currencies.find(x => x.code === code);
    this.selectedAmount = c ? c.presets[1] : 2000;
    this.useCustomAmount = false;
    this.customAmount = null;
  }

  getCurrencyLabel(): string {
    return this.currencies.find(c => c.code === this.selectedCurrency)?.label || '';
  }

  getSymbol(): string {
    return this.currencies.find(c => c.code === this.selectedCurrency)?.symbol || '';
  }

  getPresets(): number[] {
    return this.currencies.find(c => c.code === this.selectedCurrency)?.presets || [1000, 2000, 5000];
  }

  selectPreset(amt: number): void {
    this.selectedAmount = amt;
    this.useCustomAmount = false;
    this.customAmount = null;
  }

  enableCustom(): void { this.useCustomAmount = true; this.customAmount = null; }

  getEffectiveAmount(): number {
    if (this.useCustomAmount && this.customAmount && this.customAmount > 0) return this.customAmount;
    return this.selectedAmount;
  }

  canPay(): boolean {
    return this.getEffectiveAmount() > 0 && !!this.donorEmail.trim() && this.donorEmail.includes('@') && this.sdkLoaded;
  }

  payWithFlutterwave(): void {
    if (!this.canPay()) return;
    this.donationComplete = false;
    this.donationFailed = false;
    const txRef = 'DS-' + Date.now() + '-' + Math.floor(Math.random() * 1000000);

    FlutterwaveCheckout({
      public_key: this.FLW_PUBLIC_KEY,
      tx_ref: txRef,
      amount: this.getEffectiveAmount(),
      currency: this.selectedCurrency,
      payment_options: 'card,banktransfer,ussd,mobilemoney',
      customer: {
        email: this.donorEmail.trim(),
        phone_number: this.donorPhone.trim() || undefined,
        name: this.donorName.trim() || 'Anonymous Donor',
      },
      customizations: {
        title: 'DevotionSocial Donation',
        description: `Donate ${this.getSymbol()}${this.getEffectiveAmount().toLocaleString()} ${this.selectedCurrency}`,
        logo: 'https://www.devotionsocial.com.ng/assets/images/favicon.ico',
      },
      meta: { purpose: 'donation', currency_selected: this.selectedCurrency },
      callback: (response: any) => {
        this.zone.run(() => {
          if (response.status === 'successful' || response.status === 'completed') {
            this.donationComplete = true;
            this.lastTxRef = response.transaction_id || response.tx_ref || txRef;
          } else { this.donationFailed = true; }
          setTimeout(() => { this.donationComplete = false; this.donationFailed = false; }, 15000);
        });
      },
      onclose: () => {
        this.zone.run(() => {
          if (!this.donationComplete) { this.donationFailed = true; setTimeout(() => { this.donationFailed = false; }, 8000); }
        });
      }
    });
  }

  private loadFlutterwaveScript(): void {
    if (typeof FlutterwaveCheckout !== 'undefined') { this.sdkLoaded = true; return; }
    const existing = document.getElementById('flutterwave-v3-js');
    if (existing) { this.sdkLoaded = true; return; }
    const script = document.createElement('script');
    script.id = 'flutterwave-v3-js';
    script.src = 'https://checkout.flutterwave.com/v3.js';
    script.async = true;
    script.onload = () => { this.sdkLoaded = true; };
    document.head.appendChild(script);
  }
}
