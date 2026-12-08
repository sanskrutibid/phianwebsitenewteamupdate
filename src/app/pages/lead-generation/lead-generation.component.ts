import { Component } from '@angular/core';
import { SeoService } from '../../core/seo.service';

@Component({
  selector: 'app-lead-generation',
  standalone: true,
  templateUrl: './lead-generation.component.html',
  styleUrl: './lead-generation.component.scss',
})
export class LeadGenerationComponent {
  constructor(seo: SeoService) {
    // SEO for this page: change title / description / image here
    seo.set({
      path: '/lead-generation',
      title: "Lead Generation Agency in India | Phian",
      description: "We build the whole lead engine for Indian businesses: targeting, landing pages, campaigns, follow-up automation and CRM, so your sales team gets qualified enquiries.",
      image: '/assets/images/performance.jpg',
      imageAlt: "Marketing manager reviewing lead dashboards",
      noindex: false,
      ld: {
        "@context": "https://schema.org",
        "@type": "Service",
        "name": "A steady flow of enquiries your sales team can actually close.",
        "description": "We build the whole lead engine for Indian businesses: targeting, landing pages, campaigns, follow-up automation and CRM, so your sales team gets qualified enquiries.",
        "image": "https://www.phianinfotec.com/assets/images/performance.jpg",
        "areaServed": "India",
        "provider": {
          "@type": "Organization",
          "name": "Phian"
        }
      },
    });
  }
}
