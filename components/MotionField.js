// Original Shy linework. Decorative only: no media fetch, canvas or hydration.
const SIGNATURE_SCENES = new Set(["about", "case", "links", "record"]);

export default function MotionField({ scene }) {
  return (
    <div className="yx-field" data-yx-scene={scene} aria-hidden="true">
      <span className="yx-field-wash" />
      {SIGNATURE_SCENES.has(scene) && <span className="yx-signature" />}
      <span className="yx-field-orbit">
        <i />
        {(scene === "home" || scene === "work") && <span className="yx-track" />}
      </span>
    </div>
  );
}
