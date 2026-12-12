"use client";
/* --------------------------------------------------------------------------- 
   YxzStatement — the intro statement block, measured from yanxinzhang.com:
   36/54, words as inline blocks, 9px extra pitch, media sitting inside the
   type, rag-right. Words never glue: each is its own inline-block.
   --------------------------------------------------------------------------- */
export default function YxzStatement({ words = [] }) {
  return (
    <div className="ed-stmt" aria-label="intro statement">
      {words.map((w, i) => {
        if (w && w.media) {
          return (
            <span className="ed-stmt-media" key={i}>
              <img src={w.media} alt={w.alt || ""} loading="lazy" />
            </span>
          );
        }
        return (
          <span className="ed-stmt-word" key={i}>
            {typeof w === "string" ? w : w.text}
          </span>
        );
      })}
    </div>
  );
}
