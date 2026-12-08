import { Component } from '@angular/core';
import { SeoService } from '../../core/seo.service';

@Component({
  selector: 'app-influencer-video',
  standalone: true,
  templateUrl: './influencer-video.component.html',
  styleUrl: './influencer-video.component.scss',
})
export class InfluencerVideoComponent {
  constructor(seo: SeoService) {
    // SEO for this page: change title / description / image here
    seo.set({
      path: '/influencer-video',
      title: "Influencer Marketing and Video Production Agency in India | Phian",
      description: "We plan influencer campaigns and produce brand films, ad films and reels that get seen and believed. One team for creators, shoots and edits.",
      image: '/assets/images/content.jpg',
      imageAlt: "Video production crew shooting a brand film",
      noindex: false,
      ld: {
        "@context": "https://schema.org",
        "@type": "Service",
        "name": "Faces and films that make people stop, watch and trust.",
        "description": "We plan influencer campaigns and produce brand films, ad films and reels that get seen and believed. One team for creators, shoots and edits.",
        "image": "https://www.phianinfotec.com/assets/images/content.jpg",
        "areaServed": "India",
        "provider": {
          "@type": "Organization",
          "name": "Phian"
        }
      },
    });
  }
}
