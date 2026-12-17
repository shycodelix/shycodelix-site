// Original Shy linework. Decorative only: no media fetch, canvas or hydration.
export default function MotionField({ scene }) {
  return (
    <div className="yx-field" data-yx-scene={scene} aria-hidden="true">
      <span className="yx-field-wash" />
      <span className="yx-field-orbit">
        <i />
        {(scene === "home" || scene === "work") && <span className="yx-track" />}
      </span>
    </div>
  );
}
