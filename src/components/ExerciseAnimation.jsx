// Hand-drawn animated stick-figure demonstrations for calisthenics exercises.
//
// Pure SVG + CSS, zero external dependencies. Every animation is shipped in
// the JS bundle and runs offline. Each exercise in the database carries an
// `animation` key pointing to one of the archetypes here; many exercises
// share an animation (a wall push-up and a one-arm push-up look essentially
// the same as a stick figure — the form cue text below carries the nuance).
//
// Archetypes:
//   pushup    — horizontal body, chest dips to ground
//   pike      — inverted-V body, head dips down (pike push-up, HSPU)
//   handstand — inverted vertical, slight wobble (handstand hold)
//   dip       — upright on parallel bars, body lowers/rises
//   pullup    — vertical hang, body rises to bar
//   hang      — vertical hang from bar, no motion
//   row       — diagonal body, pulls toward a bar
//   squat     — standing, lowers/rises
//   lunge     — split stance, lowers/rises
//   bridge    — supine, hips raise (glute bridge, hip thrust)
//   nordic    — kneeling, hinges forward (Nordic curl)
//   plank     — horizontal hold, subtle "breath"
//   hollow    — supine, arms+legs lifted, slight rock
//   legraise  — vertical hang, knees/legs rise (hanging knee/leg raise, toes-to-bar)
//   lever     — horizontal hang (front lever) — tucked body, slight sway
//   deadbug   — supine, opposite limbs extend
//
// The component takes an `animation` string and renders the corresponding
// SVG at the size requested (defaults to filling its container).

const STROKE = 'var(--pn-accent, #7c2d12)';

// A shared <defs>-like style helper so we don't repeat strokes everywhere.
const lineProps = {
  stroke: STROKE, strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none',
};
const guideProps = {
  stroke: 'rgba(0,0,0,0.18)', strokeWidth: 1, strokeDasharray: '3,3', fill: 'none',
};
const barProps = {
  stroke: 'rgba(0,0,0,0.35)', strokeWidth: 3, strokeLinecap: 'round', fill: 'none',
};

// === Push-up: chest dips up/down to the ground ===
function Pushup() {
  return (
    <svg viewBox="0 0 200 120" className="exanim">
      <line x1="10" y1="100" x2="190" y2="100" {...guideProps} />
      <g className="exa-pushup">
        {/* head */}
        <circle cx="160" cy="58" r="8" {...lineProps} />
        {/* back: head → hip */}
        <line x1="153" y1="62" x2="60" y2="75" {...lineProps} />
        {/* hip → feet */}
        <line x1="60" y1="75" x2="15" y2="92" {...lineProps} />
      </g>
      {/* Arm — shoulder stays on body group, hand at ground */}
      <line className="exa-pushup-arm" x1="150" y1="62" x2="150" y2="100" {...lineProps} />
      <line className="exa-pushup-arm exa-pushup-arm-back" x1="140" y1="65" x2="138" y2="100" {...lineProps} />
      {/* Hands marks */}
      <circle cx="150" cy="100" r="2" fill={STROKE} stroke="none" />
      <circle cx="138" cy="100" r="2" fill={STROKE} stroke="none" />
    </svg>
  );
}

// === Pull-up: vertical hang, body rises to a bar at the top ===
function Pullup() {
  return (
    <svg viewBox="0 0 200 140" className="exanim">
      {/* Bar */}
      <line x1="40" y1="22" x2="160" y2="22" {...barProps} />
      {/* Hands gripping bar (fixed) */}
      <circle cx="92" cy="22" r="3" fill={STROKE} stroke="none" />
      <circle cx="108" cy="22" r="3" fill={STROKE} stroke="none" />
      {/* Arms — pinned at hands, shoulders move with body */}
      <line className="exa-pullup-arm-l" x1="92" y1="22" x2="92" y2="55" {...lineProps} />
      <line className="exa-pullup-arm-r" x1="108" y1="22" x2="108" y2="55" {...lineProps} />
      {/* Body group moves up/down */}
      <g className="exa-pullup-body">
        <circle cx="100" cy="60" r="9" {...lineProps} />
        <line x1="100" y1="69" x2="100" y2="105" {...lineProps} />
        {/* legs */}
        <line x1="100" y1="105" x2="88" y2="130" {...lineProps} />
        <line x1="100" y1="105" x2="112" y2="130" {...lineProps} />
      </g>
    </svg>
  );
}

// === Hang: dead hang from a bar (no motion beyond gentle sway) ===
function Hang() {
  return (
    <svg viewBox="0 0 200 140" className="exanim">
      <line x1="40" y1="22" x2="160" y2="22" {...barProps} />
      <circle cx="92" cy="22" r="3" fill={STROKE} stroke="none" />
      <circle cx="108" cy="22" r="3" fill={STROKE} stroke="none" />
      <g className="exa-hang">
        <line x1="92" y1="22" x2="92" y2="58" {...lineProps} />
        <line x1="108" y1="22" x2="108" y2="58" {...lineProps} />
        <circle cx="100" cy="65" r="9" {...lineProps} />
        <line x1="100" y1="74" x2="100" y2="112" {...lineProps} />
        <line x1="100" y1="112" x2="88" y2="135" {...lineProps} />
        <line x1="100" y1="112" x2="112" y2="135" {...lineProps} />
      </g>
    </svg>
  );
}

// === Squat: standing → lowering ===
function Squat() {
  return (
    <svg viewBox="0 0 200 140" className="exanim">
      <line x1="10" y1="130" x2="190" y2="130" {...guideProps} />
      <g className="exa-squat">
        <circle cx="100" cy="32" r="9" {...lineProps} />
        {/* torso */}
        <line x1="100" y1="41" x2="100" y2="80" {...lineProps} className="exa-squat-torso" />
        {/* arms forward for balance */}
        <line x1="100" y1="55" x2="130" y2="60" {...lineProps} />
        {/* upper leg */}
        <line x1="100" y1="80" x2="85" y2="105" {...lineProps} className="exa-squat-thigh" />
        {/* lower leg */}
        <line x1="85" y1="105" x2="85" y2="130" {...lineProps} className="exa-squat-shin" />
        <line x1="100" y1="80" x2="115" y2="105" {...lineProps} className="exa-squat-thigh" />
        <line x1="115" y1="105" x2="115" y2="130" {...lineProps} className="exa-squat-shin" />
      </g>
    </svg>
  );
}

// === Dip: upright on bars, lowers and rises ===
function Dip() {
  return (
    <svg viewBox="0 0 200 140" className="exanim">
      {/* Two parallel bars */}
      <line x1="40" y1="70" x2="80" y2="70" {...barProps} />
      <line x1="120" y1="70" x2="160" y2="70" {...barProps} />
      <line x1="60" y1="70" x2="60" y2="130" {...barProps} />
      <line x1="140" y1="70" x2="140" y2="130" {...barProps} />
      {/* Hands on bars */}
      <circle cx="65" cy="70" r="3" fill={STROKE} stroke="none" />
      <circle cx="135" cy="70" r="3" fill={STROKE} stroke="none" />
      {/* Arms — anchored at hands, shoulders move */}
      <line className="exa-dip-arm-l" x1="65" y1="70" x2="92" y2="55" {...lineProps} />
      <line className="exa-dip-arm-r" x1="135" y1="70" x2="108" y2="55" {...lineProps} />
      <g className="exa-dip-body">
        <circle cx="100" cy="40" r="9" {...lineProps} />
        <line x1="100" y1="49" x2="100" y2="90" {...lineProps} />
        <line x1="100" y1="90" x2="88" y2="115" {...lineProps} />
        <line x1="100" y1="90" x2="112" y2="115" {...lineProps} />
      </g>
    </svg>
  );
}

// === Pike push-up / HSPU: inverted-V body, head dips to floor ===
function Pike() {
  return (
    <svg viewBox="0 0 200 140" className="exanim">
      <line x1="10" y1="130" x2="190" y2="130" {...guideProps} />
      <g className="exa-pike">
        {/* head dips */}
        <circle cx="140" cy="65" r="8" {...lineProps} />
        {/* body — head to hip (peak of pike) */}
        <line x1="140" y1="73" x2="100" y2="35" {...lineProps} />
        {/* hip to feet */}
        <line x1="100" y1="35" x2="60" y2="120" {...lineProps} />
        <line x1="60" y1="120" x2="50" y2="130" {...lineProps} />
      </g>
      {/* arms — fixed at floor */}
      <line className="exa-pike-arm" x1="140" y1="73" x2="155" y2="130" {...lineProps} />
      <line className="exa-pike-arm" x1="140" y1="73" x2="145" y2="130" {...lineProps} />
      <circle cx="155" cy="130" r="2" fill={STROKE} stroke="none" />
      <circle cx="145" cy="130" r="2" fill={STROKE} stroke="none" />
    </svg>
  );
}

// === Handstand hold: inverted vertical, slight wobble ===
function Handstand() {
  return (
    <svg viewBox="0 0 200 140" className="exanim">
      <line x1="10" y1="130" x2="190" y2="130" {...guideProps} />
      {/* Wall (faint) */}
      <line x1="155" y1="10" x2="155" y2="130" stroke="rgba(0,0,0,0.18)" strokeWidth="1" />
      <g className="exa-handstand">
        <line x1="100" y1="130" x2="100" y2="40" {...lineProps} />
        <circle cx="100" cy="32" r="8" {...lineProps} />
        {/* feet up by wall */}
        <line x1="100" y1="40" x2="120" y2="20" {...lineProps} />
        <line x1="100" y1="40" x2="115" y2="15" {...lineProps} />
        {/* arms supporting */}
        <line x1="100" y1="130" x2="92" y2="80" {...lineProps} />
        <line x1="100" y1="130" x2="108" y2="80" {...lineProps} />
      </g>
    </svg>
  );
}

// === Row: angled body pulls toward bar ===
function Row() {
  return (
    <svg viewBox="0 0 200 140" className="exanim">
      <line x1="10" y1="130" x2="190" y2="130" {...guideProps} />
      {/* Bar (vertical posts + crossbar) */}
      <line x1="170" y1="50" x2="170" y2="130" {...barProps} />
      <line x1="40" y1="50" x2="170" y2="50" {...barProps} />
      <circle cx="100" cy="50" r="3" fill={STROKE} stroke="none" />
      <circle cx="110" cy="50" r="3" fill={STROKE} stroke="none" />
      {/* Body group — pulls up toward bar */}
      <g className="exa-row-body">
        {/* head */}
        <circle cx="105" cy="75" r="8" {...lineProps} />
        {/* spine (angled down-left to feet) */}
        <line x1="105" y1="83" x2="30" y2="125" {...lineProps} />
        {/* arms reach up to bar */}
        <line x1="100" y1="50" x2="100" y2="78" {...lineProps} />
        <line x1="110" y1="50" x2="110" y2="78" {...lineProps} />
      </g>
    </svg>
  );
}

// === Bridge / hip thrust ===
function Bridge() {
  return (
    <svg viewBox="0 0 200 120" className="exanim">
      <line x1="10" y1="105" x2="190" y2="105" {...guideProps} />
      <g className="exa-bridge">
        {/* head */}
        <circle cx="40" cy="80" r="8" {...lineProps} />
        {/* back from head to hip — hip rises */}
        <line x1="48" y1="80" x2="105" y2="60" {...lineProps} />
        {/* upper leg */}
        <line x1="105" y1="60" x2="135" y2="85" {...lineProps} />
        {/* lower leg vertical to ground */}
        <line x1="135" y1="85" x2="135" y2="105" {...lineProps} />
        <line x1="155" y1="85" x2="155" y2="105" {...lineProps} />
        <line x1="105" y1="60" x2="155" y2="85" {...lineProps} />
      </g>
    </svg>
  );
}

// === Nordic curl: kneeling, hinges forward ===
function Nordic() {
  return (
    <svg viewBox="0 0 200 140" className="exanim">
      <line x1="10" y1="130" x2="190" y2="130" {...guideProps} />
      {/* anchor */}
      <rect x="155" y="120" width="20" height="10" {...lineProps} />
      {/* shins anchored */}
      <line x1="105" y1="125" x2="160" y2="125" {...lineProps} />
      <g className="exa-nordic" style={{ transformOrigin: '105px 125px' }}>
        {/* knee to torso top */}
        <line x1="105" y1="125" x2="105" y2="55" {...lineProps} />
        <circle cx="105" cy="47" r="8" {...lineProps} />
        {/* arms in front */}
        <line x1="105" y1="60" x2="80" y2="85" {...lineProps} />
        <line x1="105" y1="60" x2="80" y2="100" {...lineProps} />
      </g>
    </svg>
  );
}

// === Plank: horizontal hold (subtle breath rise/fall) ===
function Plank() {
  return (
    <svg viewBox="0 0 200 100" className="exanim">
      <line x1="10" y1="85" x2="190" y2="85" {...guideProps} />
      <g className="exa-plank">
        <circle cx="160" cy="50" r="8" {...lineProps} />
        <line x1="152" y1="55" x2="30" y2="72" {...lineProps} />
        <line x1="30" y1="72" x2="20" y2="85" {...lineProps} />
        {/* forearm */}
        <line x1="145" y1="60" x2="135" y2="85" {...lineProps} />
        <line x1="135" y1="85" x2="155" y2="85" {...lineProps} />
      </g>
    </svg>
  );
}

// === Hollow body hold: supine, arms+legs lifted, slight rock ===
function Hollow() {
  return (
    <svg viewBox="0 0 200 100" className="exanim">
      <line x1="10" y1="85" x2="190" y2="85" {...guideProps} />
      <g className="exa-hollow">
        <circle cx="50" cy="60" r="8" {...lineProps} />
        <line x1="58" y1="60" x2="120" y2="55" {...lineProps} />
        {/* arms back overhead */}
        <line x1="55" y1="60" x2="20" y2="48" {...lineProps} />
        {/* legs raised forward */}
        <line x1="120" y1="55" x2="170" y2="40" {...lineProps} />
        <line x1="120" y1="55" x2="170" y2="48" {...lineProps} />
      </g>
    </svg>
  );
}

// === Leg raise: hanging vertical, knees/legs raise ===
function LegRaise() {
  return (
    <svg viewBox="0 0 200 140" className="exanim">
      <line x1="40" y1="20" x2="160" y2="20" {...barProps} />
      <circle cx="92" cy="20" r="3" fill={STROKE} stroke="none" />
      <circle cx="108" cy="20" r="3" fill={STROKE} stroke="none" />
      <line x1="92" y1="20" x2="92" y2="58" {...lineProps} />
      <line x1="108" y1="20" x2="108" y2="58" {...lineProps} />
      <circle cx="100" cy="65" r="8" {...lineProps} />
      <line x1="100" y1="73" x2="100" y2="100" {...lineProps} />
      {/* legs — knees/toes lift */}
      <g className="exa-legraise">
        <line x1="100" y1="100" x2="88" y2="125" {...lineProps} />
        <line x1="100" y1="100" x2="112" y2="125" {...lineProps} />
      </g>
    </svg>
  );
}

// === Front lever progression: horizontal hang ===
function Lever() {
  return (
    <svg viewBox="0 0 200 130" className="exanim">
      <line x1="40" y1="22" x2="160" y2="22" {...barProps} />
      <circle cx="92" cy="22" r="3" fill={STROKE} stroke="none" />
      <circle cx="108" cy="22" r="3" fill={STROKE} stroke="none" />
      <line x1="92" y1="22" x2="92" y2="60" {...lineProps} />
      <line x1="108" y1="22" x2="108" y2="60" {...lineProps} />
      <g className="exa-lever">
        {/* horizontal body */}
        <circle cx="160" cy="65" r="9" {...lineProps} />
        <line x1="151" y1="65" x2="92" y2="65" {...lineProps} />
        {/* tucked legs */}
        <line x1="92" y1="65" x2="78" y2="85" {...lineProps} />
        <line x1="92" y1="65" x2="78" y2="78" {...lineProps} />
      </g>
    </svg>
  );
}

// === Dead bug / hollow with limb extension ===
function DeadBug() {
  return (
    <svg viewBox="0 0 200 120" className="exanim">
      <line x1="10" y1="105" x2="190" y2="105" {...guideProps} />
      <circle cx="50" cy="80" r="8" {...lineProps} />
      <line x1="58" y1="80" x2="130" y2="80" {...lineProps} />
      <g className="exa-deadbug-a">
        <line x1="58" y1="80" x2="25" y2="55" {...lineProps} />
        <line x1="130" y1="80" x2="170" y2="100" {...lineProps} />
      </g>
      <g className="exa-deadbug-b">
        <line x1="58" y1="80" x2="40" y2="100" {...lineProps} />
        <line x1="130" y1="80" x2="170" y2="55" {...lineProps} />
      </g>
    </svg>
  );
}

const COMPONENTS = {
  pushup:    Pushup,
  pullup:    Pullup,
  hang:      Hang,
  squat:     Squat,
  dip:       Dip,
  pike:      Pike,
  handstand: Handstand,
  row:       Row,
  bridge:    Bridge,
  nordic:    Nordic,
  plank:     Plank,
  hollow:    Hollow,
  legraise:  LegRaise,
  lever:     Lever,
  deadbug:   DeadBug,
};

export const ANIMATION_KEYS = Object.keys(COMPONENTS);

/**
 * Renders the named exercise animation inline. Falls back to a "Pushup"
 * silhouette if the animation key is unknown.
 *
 * className: forwarded to the wrapper so callers can size the figure.
 */
export default function ExerciseAnimation({ animation, className = '', title }) {
  const Comp = COMPONENTS[animation] || COMPONENTS.pushup;
  return (
    <div className={`exanim-wrap ${className}`} title={title} aria-label={title}>
      <Comp />
    </div>
  );
}
