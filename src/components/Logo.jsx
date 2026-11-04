// Ô logo (thay ảnh logo thật vào src/assets/ rồi đổi thẻ span bằng <img>) + chữ T-Trading
import "./Logo.css";

function Logo() {
  return (
    <span className="logo">
      <span className="logo__mark">Logo</span>
      <span className="logo__word">T-Trading</span>
    </span>
  );
}

export default Logo;
