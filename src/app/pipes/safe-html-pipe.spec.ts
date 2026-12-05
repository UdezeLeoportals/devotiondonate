/*import { SafeHtmlPipe } from './safe-html-pipe';

describe('SafeHtmlPipe', () => {
  it('create an instance', () => {
    const pipe = new SafeHtmlPipe();
    expect(pipe).toBeTruthy();
  });
});
*/
import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { SecurityContext } from '@angular/core';

@Pipe({
  name: 'safeHtml',
  standalone: true
})
export class SafeHtmlPipe implements PipeTransform {

  constructor(private sanitizer: DomSanitizer) {}

  transform(value: string | null | undefined): string {

    if (!value) return '';

    /**
     * STEP 1 — Support future migration:
     * convert newline characters to <br/>
     */
    let formatted = value.replace(/\n/g, '<br/>');

    /**
     * STEP 2 — Angular built-in sanitizer
     * Removes:
     *   <script>
     *   javascript:
     *   onerror=
     *   onclick=
     * etc
     */
    const cleaned = this.sanitizer.sanitize(SecurityContext.HTML, formatted);

    return cleaned ?? '';
  }
}