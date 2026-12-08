import { Component, Input } from '@angular/core';

/**
 * Phian AI mascot: a friendly penguin in a marigold bow tie.
 * Usage:  <app-penguin size="md" [animated]="true" [thinking]="false" />
 */
@Component({
  selector: 'app-penguin',
  standalone: true,
  template: `
    <svg class="pg" [class.pg-float]="animated" [class.pg-think]="thinking"
         [style.width.px]="px" [style.height.px]="px"
         viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
      <!-- orange feet -->
      <ellipse cx="23.5" cy="58" rx="7" ry="3.2" fill="#FFA41B" stroke="#1C1A45" stroke-width="1.4"/>
      <ellipse cx="40.5" cy="58" rx="7" ry="3.2" fill="#FFA41B" stroke="#1C1A45" stroke-width="1.4"/>
      <!-- flippers -->
      <path class="pg-wing pg-wing-l" d="M16 26C8.5 30 5 40.5 8.2 47C9.4 49.2 11.6 48.2 12.6 46C14.6 41.5 16.4 36 17.6 30.5Z" fill="#26235C" stroke="#4B47A6" stroke-width="1.2" stroke-linejoin="round"/>
      <path class="pg-wing pg-wing-r" d="M48 26C55.5 30 59 40.5 55.8 47C54.6 49.2 52.4 48.2 51.4 46C49.4 41.5 47.6 36 46.4 30.5Z" fill="#26235C" stroke="#4B47A6" stroke-width="1.2" stroke-linejoin="round"/>
      <!-- body -->
      <path d="M32 3.5C21 3.5 15 12.8 15 26C15 43.5 19 56.5 32 56.5C45 56.5 49 43.5 49 26C49 12.8 43 3.5 32 3.5Z" fill="#1C1A45"/>
      <!-- white belly -->
      <path d="M32 25C24.2 25 20.6 33.5 20.6 41.5C20.6 50.5 25 54.6 32 54.6C39 54.6 43.4 50.5 43.4 41.5C43.4 33.5 39.8 25 32 25Z" fill="#FFFFFF"/>
      <!-- white face mask -->
      <path d="M32 11.2C25.6 11.2 21.2 14.8 21.2 19.8C21.2 24.4 25.4 27.4 32 27.4C38.6 27.4 42.8 24.4 42.8 19.8C42.8 14.8 38.4 11.2 32 11.2Z" fill="#FFFFFF"/>
      <!-- cheeks -->
      <circle cx="24.2" cy="23.2" r="1.7" fill="#FFB3A1" opacity=".75"/>
      <circle cx="39.8" cy="23.2" r="1.7" fill="#FFB3A1" opacity=".75"/>
      <!-- eyes -->
      <g class="pg-eyes">
        <circle cx="26.8" cy="19.2" r="2.5" fill="#1C1A45"/>
        <circle cx="37.2" cy="19.2" r="2.5" fill="#1C1A45"/>
        <circle cx="27.7" cy="18.3" r="0.9" fill="#FFFFFF"/>
        <circle cx="38.1" cy="18.3" r="0.9" fill="#FFFFFF"/>
      </g>
      <!-- beak -->
      <path d="M28 22.6C28 21.4 29.7 20.7 32 20.7C34.3 20.7 36 21.4 36 22.6C36 24.7 33.8 27.2 32 27.2C30.2 27.2 28 24.7 28 22.6Z" fill="#FFA41B" stroke="#1C1A45" stroke-width="1.1" stroke-linejoin="round"/>
      <path d="M28.6 23.3C30.6 24.1 33.4 24.1 35.4 23.3" stroke="#1C1A45" stroke-width=".8" stroke-linecap="round"/>
      <!-- marigold bow tie -->
      <path d="M32 33L25.6 29.6V36.4Z" fill="#FFC21A" stroke="#1C1A45" stroke-width="1" stroke-linejoin="round"/>
      <path d="M32 33L38.4 29.6V36.4Z" fill="#FFC21A" stroke="#1C1A45" stroke-width="1" stroke-linejoin="round"/>
      <circle cx="32" cy="33" r="1.7" fill="#FFC21A" stroke="#1C1A45" stroke-width="1"/>
      <!-- thinking bubbles -->
      @if (thinking) {
        <circle class="pg-b1" cx="52" cy="13" r="2" fill="#FFC21A" stroke="#1C1A45" stroke-width="1"/>
        <circle class="pg-b2" cx="57" cy="7.5" r="3.4" fill="#FFC21A" stroke="#1C1A45" stroke-width="1"/>
      }
    </svg>
  `,
  styles: [`
    :host{display:inline-block;line-height:0;flex:none}
    .pg{display:block;overflow:visible}
    .pg-float{animation:pgFloat 3.4s ease-in-out infinite}
    .pg-float .pg-eyes{animation:pgBlink 5s infinite;transform-origin:32px 19px}
    .pg-think .pg-wing-r{animation:pgWave .7s ease-in-out infinite alternate;transform-origin:47px 28px}
    .pg-b1{animation:pgPop 1s ease-in-out infinite}
    .pg-b2{animation:pgPop 1s ease-in-out .25s infinite}
    @keyframes pgFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-2.5px)}}
    @keyframes pgBlink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
    @keyframes pgWave{from{transform:rotate(0)}to{transform:rotate(-14deg)}}
    @keyframes pgPop{0%,100%{opacity:.35}50%{opacity:1}}
    @media (prefers-reduced-motion:reduce){.pg-float,.pg-float .pg-eyes,.pg-think .pg-wing-r,.pg-b1,.pg-b2{animation:none}}
  `],
})
export class PenguinMascotComponent {
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() animated = false;
  @Input() thinking = false;
  get px(): number { return this.size === 'sm' ? 30 : this.size === 'lg' ? 54 : 40; }
}
