// Hình nền trang trí: các đường sóng giá (thuần SVG, không dùng ảnh)
import "./HeroArt.css";

const LINES = 14;

function wavePath(index) {
  const y0 = 120 + index * 22;
  const amp = 30 + index * 3;
  const shift = index * 37;
  let d = `M0 ${y0}`;
  for (let x = 0; x <= 1440; x += 60) {
    const y = y0 + Math.sin((x + shift) / 180) * amp + Math.cos((x - shift) / 310) * amp * 0.6;
    d += ` L${x} ${y.toFixed(1)}`;
  }
  return d;
}

function HeroArt() {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-art__glow" />
      <svg viewBox="0 0 1440 520" preserveAspectRatio="none" className="hero-art__svg">
        {Array.from({ length: LINES }, (_, i) => (
          <path key={i} d={wavePath(i)} className={i === 4 ? "hero-art__line hero-art__line--accent" : "hero-art__line"} />
        ))}
      </svg>
    </div>
  );
}

export default HeroArt;
