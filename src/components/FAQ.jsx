// FAQ dạng accordion: mở một câu mỗi lần. headingLevel = cấp thẻ của tiêu đề FAQ.
import { useState } from "react";
import Icon from "./Icon.jsx";
import "./FAQ.css";

function FAQ({ title, items, headingLevel = 4, defaultOpen = null, idPrefix }) {
  const [open, setOpen] = useState(defaultOpen);
  const Tag = `h${headingLevel}`;

  return (
    <div className="faq">
      {title && <Tag className="faq__title">{title}</Tag>}
      <ul className="faq__list">
        {items.map((item, index) => {
          const isOpen = open === index;
          const panelId = `${idPrefix}-faq-${index}`;
          return (
            <li key={item.q} className={`faq__item ${isOpen ? "is-open" : ""}`}>
              <button
                type="button"
                className="faq__question"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : index)}
              >
                <span>{item.q}</span>
                <span className="faq__toggle">
                  <Icon name="plus" size={16} />
                </span>
              </button>
              {isOpen && (
                <p id={panelId} className="faq__answer">
                  {item.a}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default FAQ;
