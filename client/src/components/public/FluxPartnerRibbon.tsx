import amazon from "../../assets/brand-examples/amazon.svg";
import calvinKlein from "../../assets/brand-examples/calvinklein.svg";
import spotify from "../../assets/brand-examples/spotify.svg";
import nike from "../../assets/brand-examples/nike.svg";
import apple from "../../assets/brand-examples/apple.svg";
import shopify from "../../assets/brand-examples/shopify.svg";
import youtube from "../../assets/brand-examples/youtube.svg";
import adidas from "../../assets/brand-examples/adidas.svg";
import mastercard from "../../assets/brand-examples/mastercard.svg";
import samsung from "../../assets/brand-examples/samsung.svg";
import newBalance from "../../assets/brand-examples/newbalance.svg";
import puma from "../../assets/brand-examples/puma.svg";

const sampleBrands = [
  { name: "Nike", logo: nike, x: 6, y: 37, size: 5 },
  { name: "Spotify", logo: spotify, x: 15, y: 72, size: 5.8 },
  { name: "Apple", logo: apple, x: 23, y: 20, size: 4.1 },
  { name: "Shopify", logo: shopify, x: 31, y: 54, size: 5.3 },
  { name: "adidas", logo: adidas, x: 39, y: 81, size: 4.5 },
  { name: "Amazon", logo: amazon, x: 46, y: 31, size: 7 },
  { name: "Mastercard", logo: mastercard, x: 55, y: 68, size: 4.8 },
  { name: "Calvin Klein", logo: calvinKlein, x: 64, y: 23, size: 5.8 },
  { name: "YouTube", logo: youtube, x: 72, y: 57, size: 6.4 },
  { name: "New Balance", logo: newBalance, x: 81, y: 79, size: 4.2 },
  { name: "Samsung", logo: samsung, x: 86, y: 24, size: 5.1 },
  { name: "PUMA", logo: puma, x: 94, y: 51, size: 4.8 },
];

export default function FluxPartnerRibbon() {
  return (
    <section className="home-company-section" aria-labelledby="home-company-heading">
      <div className="home-section-container">
        <header className="home-company-header" data-rev>
          <h2 className="home-section-heading" id="home-company-heading">Partner showcase<span>.</span></h2>
          <p id="home-company-preview">Example brand logos for this design preview.</p>
        </header>
        <ul className="home-company-cloud" aria-labelledby="home-company-preview" role="list" data-rev>
          {sampleBrands.map(({ name, logo, x, y, size }, index) => (
            <li className="home-company-bubble" key={name} style={{
              "--bubble-x": `${x}%`,
              "--bubble-y": `${y}%`,
              "--bubble-size": `${size}rem`,
              "--bubble-delay": `${index * 30}ms`,
            } as React.CSSProperties}>
              <img src={logo} alt={name} loading="lazy" decoding="async" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
