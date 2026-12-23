import React from 'react';
import { MapPin } from 'lucide-react';

const places = [
  {
    name: 'Cubbon Park',
    type: 'Garden escape',
    description: 'Shaded paths and open lawns in the heart of the city.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Cubbon_Park_Bengaluru_Karnataka_India_1.jpg/960px-Cubbon_Park_Bengaluru_Karnataka_India_1.jpg',
    imageAlt: 'Green lawns and trees at Cubbon Park in Bengaluru',
    photoCredit: 'N. Vivekananthamoorthy · CC BY 4.0',
    photoSource: 'https://commons.wikimedia.org/wiki/File:Cubbon_Park_Bengaluru_Karnataka_India_1.jpg',
  },
  {
    name: 'Vidhana Soudha',
    type: 'City landmark',
    description: 'The grand seat of Karnataka’s state legislature.',
    image: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Vidhana Soudha illuminated in Bengaluru',
    photoCredit: 'Unsplash',
    photoSource: 'https://unsplash.com/',
  },
  {
    name: 'ISKCON Temple',
    type: 'Temple & culture',
    description: 'A landmark temple complex in Rajajinagar.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/ISKCON_Bangalore_Rajajinagar.jpg/960px-ISKCON_Bangalore_Rajajinagar.jpg',
    imageAlt: 'ISKCON temple in Rajajinagar, Bengaluru',
    photoCredit: 'Radhakrishna-chandra · CC BY-SA 3.0',
    photoSource: 'https://commons.wikimedia.org/wiki/File:ISKCON_Bangalore_Rajajinagar.jpg',
  },
  {
    name: 'Lalbagh Botanical Garden',
    type: 'Botanical garden',
    description: 'Historic gardens and seasonal flower displays.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b4/Indian_Independence_day_celebration_216th_flower_show_2024%2C_Lalbagh%2C_Bangalore_129.jpg/960px-Indian_Independence_day_celebration_216th_flower_show_2024%2C_Lalbagh%2C_Bangalore_129.jpg',
    imageAlt: 'Flower show display at Lalbagh Botanical Garden',
    photoCredit: 'Gpkp · CC BY-SA 4.0',
    photoSource: 'https://commons.wikimedia.org/wiki/File:Indian_Independence_day_celebration_216th_flower_show_2024,_Lalbagh,_Bangalore_129.jpg',
  },
  {
    name: 'Bengaluru Palace',
    type: 'Heritage',
    description: 'A Tudor-style palace and a glimpse into Bengaluru’s history.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Bangalore_Mysore_Maharaja_Palace.jpg/960px-Bangalore_Mysore_Maharaja_Palace.jpg',
    imageAlt: 'Facade of Bengaluru Palace',
    photoCredit: 'Chuggingtrails · CC BY-SA 4.0',
    photoSource: 'https://commons.wikimedia.org/wiki/File:Bangalore_Mysore_Maharaja_Palace.jpg',
  },
];

export default function BengaluruPlacesGrid() {
  return (
    <section className="space-y-3" aria-labelledby="bengaluru-places-heading">
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        <div>
          <h2 id="bengaluru-places-heading" className="text-sm font-bold text-white">
            Famous Places in Bengaluru
          </h2>
          <p className="text-[11px] text-gray-400">
            A few city highlights, from gardens to heritage landmarks.
          </p>
        </div>
        <span className="text-[10px] text-gray-500">5 places</span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {places.map((place) => (
          <article
            key={place.name}
            className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#10141d] shadow-lg transition hover:-translate-y-0.5 hover:border-amber-400/30"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-slate-800">
              <img
                src={place.image}
                alt={place.imageAlt}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute left-2.5 top-2.5 rounded-full border border-white/20 bg-black/65 px-2 py-1 text-[9px] font-bold text-white backdrop-blur-sm">
                {place.type}
              </span>
            </div>

            <div className="p-3">
              <h3 className="truncate text-xs font-bold text-white">{place.name}</h3>
              <p className="mt-1 min-h-8 text-[10px] leading-4 text-gray-400">{place.description}</p>
              <a
                href={place.photoSource}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-[9px] text-gray-500 transition hover:text-amber-300"
                aria-label={`Photo credit and license for ${place.name}`}
              >
                <MapPin className="h-2.5 w-2.5 shrink-0" />
                Photo: {place.photoCredit}
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
