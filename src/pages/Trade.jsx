// Nền tảng giao dịch (người dùng được chuyển tới đây sau khi đăng ký / đăng nhập)
import TradingHub from "../components/TradingHub.jsx";
import MarketsBoard from "../components/MarketsBoard.jsx";
import StrategyPanel from "../components/StrategyPanel.jsx";
import "./Home.css";

function Trade() {
  return (
    <div className="container container--wide trade-page">
      <TradingHub headingLevel={1} />
      <MarketsBoard />
      <StrategyPanel />
    </div>
  );
}

export default Trade;
