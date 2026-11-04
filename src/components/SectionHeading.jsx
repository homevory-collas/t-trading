// Đầu mỗi mục: nhãn nhỏ + tiêu đề 2 tông. level = 2..6 quyết định thẻ h2–h6.
import "./SectionHeading.css";

function SectionHeading({ level = 3, eyebrow, title, tone, tags = [], children }) {
  const Tag = `h${level}`;
  return (
    <div className="section-heading">
      {tags.length > 0 && (
        <div className="section-heading__tags">
          {tags.map((tag) => (
            <span key={tag} className="level-tag">
              {tag}
            </span>
          ))}
        </div>
      )}
      <div className="section-heading__row">
        <div className="section-heading__text">
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <Tag className="section-heading__title">
            {title} {tone && <span className="section-heading__tone">{tone}</span>}
          </Tag>
        </div>
        {children && <div className="section-heading__aside">{children}</div>}
      </div>
    </div>
  );
}

export default SectionHeading;
