/* ---------------------------------------------------------------------------
   ShyUI — the site's furniture, in one place.

   Every surface the design pass built (the reader, the creator room, the desk,
   the link card) draws its plates, hairlines, buttons, fields, cards and tickers
   from this module. Nothing else on those pages may re-declare one: a second
   button is a second language, and the `check:components` gate fails on it.

   The rule is the same as the token layer's: colour lives in app/tokens.css, the
   shape and material live in app/shy-ui.css, and a page supplies only content.
   --------------------------------------------------------------------------- */

/** The class names this module owns. The component gate holds this list. */
export const SHARED = {
  plate: "shy-plate",
  hairline: "shy-hair",
  button: "shy-btn",
  input: "shy-input",
  card: "shy-card",
  ticker: "shy-ticker",
};

/** Motion primitives, from app/ui-motion.css. Press, lift and reveal only. */
export const MOTION = {
  press: "press",
  lift: "lift",
  reveal: "reveal",
  sheet: "sheet",
};

const join = (...parts) => parts.filter(Boolean).join(" ");

/* A plate: a surface with a hairline, an optional label and a tone. */
export function Plate({ as: Tag = "div", tone, label, className, children, ...rest }) {
  return (
    <Tag className={join(SHARED.plate, className)} data-tone={tone} aria-label={label} {...rest}>
      {children}
    </Tag>
  );
}

/* A hairline: the site's only divider, horizontal or vertical. */
export function Hairline({ vertical = false, className, ...rest }) {
  return <span className={join(SHARED.hairline, className)} data-axis={vertical ? "y" : "x"} aria-hidden="true" {...rest} />;
}

/* A button or a link that looks like one. `tone` is the only colour decision. */
export function Button({ as: Tag, href, tone = "quiet", size, type = "button", className, children, ...rest }) {
  const props = {
    className: join(SHARED.button, MOTION.press, className),
    "data-tone": tone,
    "data-size": size,
    ...rest,
  };
  if (href) {
    // `as` is for the framework's link, so an internal hop stays client-side.
    const Element = Tag || "a";
    const external = !Tag && /^https?:|^mailto:/.test(href);
    return (
      <Element href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})} {...props}>
        {children}
      </Element>
    );
  }
  if (Tag && Tag !== "button") {
    return (
      <Tag {...props}>
        {children}
      </Tag>
    );
  }
  return (
    <button type={type} {...props}>
      {children}
    </button>
  );
}

/* A field: input or textarea, with the label the desk and the card both use. */
export function Input({ as: Tag = "input", label, hint, id, className, ...rest }) {
  const field = <Tag id={id} className={join(SHARED.input, className)} {...rest} />;
  if (!label) return field;
  return (
    <label className="shy-field">
      <span className="shy-field-label">{label}</span>
      {field}
      {hint ? <span className="shy-field-hint">{hint}</span> : null}
    </label>
  );
}

/* A card: the link card, a case-study preview, an app tile. */
export function Card({ as: Tag = "div", href, tone, className, children, ...rest }) {
  const props = { className: join(SHARED.card, MOTION.lift, className), "data-tone": tone, ...rest };
  if (href) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  }
  return <Tag {...props}>{children}</Tag>;
}

/* A ticker: the proof strip and the room's status rail share one. */
export function Ticker({ label, items, className, ...rest }) {
  return (
    <div className={join(SHARED.ticker, className)} role="group" aria-label={label} {...rest}>
      {items.map((item) => (
        <span key={item.label} className="shy-ticker-item">
          <b>{item.value}</b>
          <span>{item.label}</span>
        </span>
      ))}
    </div>
  );
}
