import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import cityPhoto from "../../assets/images/phnom-penh-from-above.webp";
import ridePhoto from "../../assets/images/tuk-tuk-ride.webp";
import riversidePhoto from "../../assets/images/riverside-at-night.webp";
import PhotoCredit from "../home/PhotoCredit";

const slides = [
  {
    title: "Who we are", photo: cityPhoto,
    lead: "A job site for Cambodia, built for both sides of hiring.",
    detail: "Companies post their openings and people apply. Both follow the application in the same place, from the first message to the final answer.",
    credit: { author: "Kiensvay", source: "https://commons.wikimedia.org/wiki/File:Boeng_Keng_Kang_I_View_from_North-West_Side.jpg", license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/" },
  },
  {
    title: "Looking for work", photo: ridePhoto,
    lead: "Applying is only the start.",
    detail: "Once an application goes out, it can be hard to tell where you stand. Here you see every change of status, and the time and place of your interview.",
    credit: { author: "Clay Gilliland", source: "https://commons.wikimedia.org/wiki/File:Night_tuk-tuk_ride,_Phnom_Penh,_Cambodia_(12200780446).jpg", license: "CC BY-SA 2.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/" },
  },
  {
    title: "Hiring a team", photo: riversidePhoto,
    lead: "Every opening brings names, documents and dates.",
    detail: "Your team keeps them on one board, so anyone can pick up where a colleague left off.",
    credit: { author: "Avec un sac sur le dos", source: "https://commons.wikimedia.org/wiki/File:Phnom_Penh_(33497766118).jpg", license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/" },
  },
];

export default function AboutSlides() {
  const [current, setCurrent] = useState(0);
  const slide = slides[current];
  const move = (step: number) => setCurrent((current + step + slides.length) % slides.length);

  return (
    <section className="about-slides" aria-roledescription="carousel" aria-label="About Nectar Hub">
      {slides.map(({ title, photo }, index) => (
        <img key={title} src={photo} alt="" loading={index === 0 ? undefined : "lazy"} data-shown={index === current || undefined} />
      ))}
      <div className="home-wrap about-slides-copy">
        <div key={slide.title} aria-live="polite">
          <h2>{slide.title}</h2>
          <p className="about-slides-lead">{slide.lead}</p>
          <p className="about-slides-detail">{slide.detail}</p>
        </div>
        <div className="about-slides-controls">
          <div className="home-arrows">
            <button type="button" aria-label="Previous" onClick={() => move(-1)}><ChevronLeft size={20} aria-hidden="true" /></button>
            <button type="button" aria-label="Next" onClick={() => move(1)}><ChevronRight size={20} aria-hidden="true" /></button>
          </div>
          <div className="about-slides-marks">
            {slides.map(({ title }, index) => <button key={title} type="button" aria-label={title} aria-current={index === current || undefined} onClick={() => setCurrent(index)} />)}
          </div>
        </div>
      </div>
      <PhotoCredit {...slide.credit} />
    </section>
  );
}
