// Trang chủ: H1 → H2 (khu giao dịch + sản phẩm + chiến lược) → H3–H5 nội dung → H6 (Footer, trong App)
import Ticker from "../components/Ticker.jsx";
import Hero from "../components/Hero.jsx";
import TradingHub from "../components/TradingHub.jsx";
import MarketsBoard from "../components/MarketsBoard.jsx";
import StrategyPanel from "../components/StrategyPanel.jsx";
import About from "../components/sections/About.jsx";
import TradingRules from "../components/sections/TradingRules.jsx";
import GasFees from "../components/sections/GasFees.jsx";
import Guides from "../components/sections/Guides.jsx";
import CopyTrading from "../components/sections/CopyTrading.jsx";
import Ranking from "../components/sections/Ranking.jsx";
import Rewards from "../components/sections/Rewards.jsx";
import Affiliate from "../components/sections/Affiliate.jsx";
import Social from "../components/sections/Social.jsx";
import Livestream from "../components/sections/Livestream.jsx";
import MarketInfo from "../components/sections/MarketInfo.jsx";
import "../components/sections/Sections.css";
import "./Home.css";

function Home() {
  return (
    <>
      <Ticker />
      <Hero />

      {/* H2 — khu giao dịch: Demo + Thật, sản phẩm top 10, 15 chiến lược, MMA, R:R */}
      <div className="container container--wide home__hub">
        <TradingHub headingLevel={2} />
        <MarketsBoard />
        <StrategyPanel />
      </div>

      {/* H3 → H5 theo thứ tự đã chốt */}
      <div className="container content-sections home__content">
        <About />
        <TradingRules />
        <GasFees />
        <Guides />
        <CopyTrading />
        <Ranking />
        <Rewards />
        <Affiliate />
        <Social />
        <Livestream />
        <MarketInfo />
      </div>
    </>
  );
}

export default Home;
