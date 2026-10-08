/** Diagonal repeated "preview" mark. Not configurable on purpose (see ExposeDocument). */
export function Watermark({ text }: { text: string }) {
  return (
    <div className="xp-watermark" aria-hidden="true" data-watermark="true">
      <div className="xp-watermark-grid">
        {Array.from({ length: 18 }, (_, i) => (
          <span key={i}>{text}</span>
        ))}
      </div>
    </div>
  );
}
