import { Component } from '@angular/core';
import { SeoService } from '../../core/seo.service';

@Component({
  selector: 'app-ai-telecalling-chatbot',
  standalone: true,
  templateUrl: './ai-telecalling-chatbot.component.html',
  styleUrl: './ai-telecalling-chatbot.component.scss',
})
export class AiTelecallingChatbotComponent {
  constructor(seo: SeoService) {
    // SEO for this page: change title / description / image here
    seo.set({
      path: '/ai-telecalling-chatbot',
      title: "AI Telecalling and AI Chatbot Services in India | Phian",
      description: "AI voice agents for telecalling and AI chatbots for your website and WhatsApp, connected to your CRM, for businesses across India.",
      image: '/assets/images/web-devs.jpg',
      imageAlt: "Developers building an AI chatbot and calling system",
      noindex: false,
      ld: {
        "@context": "https://schema.org",
        "@type": "Service",
        "name": "AI that answers every enquiry, on every channel, every time.",
        "description": "AI voice agents for telecalling and AI chatbots for your website and WhatsApp, connected to your CRM, for businesses across India.",
        "image": "https://www.phianinfotec.com/assets/images/web-devs.jpg",
        "areaServed": "India",
        "provider": {
          "@type": "Organization",
          "name": "Phian"
        }
      },
    });
  }
}
