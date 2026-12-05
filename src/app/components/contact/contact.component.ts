import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="contact-page">
      <div class="contact-card">
        <h2>Contact Us</h2>
        <p class="subtitle">This platform is built to receive donations for www.Adonaibaibul.com.
           <br> The service is run totally on Charity, please donate to support the growth of the service
          <br>Remember, every contribution makes a difference! God loves a cheerful giver.</p>

        <div class="contact-details">
          <div class="contact-row">
            <span class="value">Bro. Leonard Udeze</span>
          </div>

          <div class="contact-row">
            <span class="label">Email</span>
            <a href="mailto:udezeleonard@gmail.com" class="value link">
              udezeleonard&#64;gmail.com
            </a>
            <a href="mailto:support@adonaibaibul.com" class="value link">
              support&#64;adonaibaibul.com
            </a>
          </div>

           <div class="contact-row">
            <span class="label">+2348139567016 &nbsp; WhatsApp  </span>
           <span class="label">+393669956785 &nbsp; WhatsApp, call and SMS.   </span>
          </div>  
         <!-- <div class="contact-row">
            <span class="label">Address</span>
            Via 24 Maggio, 4, Rovereto, 38068, TN, Italy.
            Time of service: 9:00 am - 12:30 pm (Every Sunday)
          </div> -->

          <div class="divider"></div>

         <!-- <p class="section-note">For requests through Nigerian local calls:</p>

          <div class="contact-row">
            <span class="label">South-East: Mr. Emmanuel </span>
            <a href="tel:+2348063540908" class="value link">
              +2348063540908
            </a>
          </div>
          <div class="contact-row">
            <span class="label">Lagos Line: Mr. Chibuzor</span>
            <a href="tel:+2349133436176" class="value link">
              +2349133436176
            </a>
          </div> -->
        </div>
      </div>
    </div>
  `,
  styles: [`
    .contact-page {
      display: flex;
      justify-content: center;
      padding: 40px 16px;
      min-height: 60vh;
    }
    .contact-card {
      background: #fff;
      border-radius: 12px;
      padding: 32px 28px;
      max-width: 480px;
      width: 100%;
      box-shadow: 0 2px 12px rgba(0,0,0,0.08);
    }
    h2 {
      margin: 0 0 6px;
      font-size: 1.4rem;
      color: #1a1a2e;
    }
    .subtitle {
      color: #777;
      font-size: 0.88rem;
      margin: 0 0 24px;
      line-height: 1.5;
    }
    .contact-details {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .contact-row {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .label {
      font-size: 0.75rem;
      font-weight: 600;
      color: #999;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .value {
      font-size: 0.95rem;
      color: #333;
    }
    .link {
      color: #4a90d9;
      text-decoration: none;
    }
    .link:hover {
      text-decoration: underline;
    }
    .divider {
      height: 1px;
      background: #eee;
      margin: 4px 0;
    }
    .section-note {
      font-size: 0.85rem;
      color: #666;
      margin: 0;
      font-style: italic;
    }
    @media (max-width: 480px) {
      .contact-card { padding: 24px 20px; }
    }
  `]
})
export class ContactComponent {}
