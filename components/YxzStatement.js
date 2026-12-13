"use client";
/* --------------------------------------------------------------------------- 
   YxzStatement — the intro statement block, measured from yanxinzhang.com:
   36/54, words as inline blocks, 9px extra pitch, media sitting inside the
   type, rag-right. Words never glue: each is its own inline-block.

   A word may be `{ text, alt }`: the alternate cut, EB Garamond italic, which
   is how the reference sets one word against the grotesque around it. The
   container carries no aria-label — that would hide the sentence it holds
   from a screen reader and leave only the label.
   --------------------------------------------------------------------------- */
export default function YxzStatement({ words = [] }) {
  return (
    <div className="ed-stmt">
      {words.map((w, i) => {
        if (w && w.media) {
          return (
            <span className="ed-stmt-media" key={i}>
              <img src={w.media} alt={w.alt || ""} loading="lazy" />
            </span>
          );
        }
        const text = typeof w === "string" ? w : w.text;
        const alt = typeof w === "object" && w.alt;
        return (
          <span className={alt ? "ed-stmt-word ed-stmt-alt" : "ed-stmt-word"} key={i}>
            {text}
          </span>
        );
      })}
    </div>
  );
}
