// Quy trình đánh số 01, 02… (ngang hoặc dọc)
import "./Steps.css";

function Steps({ items, direction = "vertical" }) {
  return (
    <ol className={`steps steps--${direction}`}>
      {items.map((step, index) => (
        <li key={step.title} className="steps__item">
          <span className="steps__num">{String(index + 1).padStart(2, "0")}</span>
          <div className="steps__text">
            <span className="steps__title">{step.title}</span>
            {step.text && <span className="steps__desc">{step.text}</span>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export default Steps;
