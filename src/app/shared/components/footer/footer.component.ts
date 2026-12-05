import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  standalone: true,
  template: `
    <footer class="text-left py-3 bg-success text-white-50 small mt-4">
      <p class="mb-0">&copy; {{ year }} Consecrationword &mdash; To the glory of the Lord</p>
      <p class="mb-0">Mission &mdash; To spread the word of Lord by winning as many souls as possible to the kingdom of Heaven through the Church</p>
      <p class="mb-0">Vision 1&mdash; To create a decent online Christian community with edifying content, fostering spiritual growth, to impact lives.</p>
       
      <p class="mb-0">Core Values &mdash; Restoring development to Africa through faith.</p>
      <p class="mb-0">Contact &mdash; For inquiries, support, or partnership opportunities, please contact us at <a href="mailto:support@devotionsocial.com.ng">support@devotionsocial.com.ng</a></p>
    </footer>
  `
})
export class FooterComponent {
  year = new Date().getFullYear();
}
