// Original broadleaf model in furnishing units. Blades and tapered stems
// share one opaque, vertex-coloured geometry; there are no alpha cards.
const LEAVES = [
  // bearing, node height, blade length, half-width, rise, tint
  [.20,.52,.31,.115,.055,0], [2.75,.55,.32,.122,.048,1], [4.35,.57,.30,.106,.075,2],
  [5.48,.63,.31,.121,.068,1], [1.20,.65,.32,.117,.075,2], [3.40,.69,.30,.113,.046,3],
  [4.98,.73,.30,.105,.096,0], [.38,.77,.30,.112,.100,1], [2.24,.80,.29,.108,.105,2],
  [4.31,.83,.28,.094,.118,3], [5.65,.87,.23,.078,.108,3],
];
const SPAN = [-1,-.54,-.054,0,.054,.54,1];
const SECTION = [.125,.27,.46,.65,.82,.94];
const TWOPI = 2 * Math.PI;

export function broadleaf(THREE) {
  const positions = [], indices = [], colors = [];
  const tones = [0x3e6536,0x4a713e,0x2d573b,0x6b884b].map(hex => new THREE.Color(hex));
  const rib = new THREE.Color(0x90a35e);
  const stalk = new THREE.Color(0x715e42);
  const petiole = new THREE.Color(0x728348);
  const wash = new THREE.Color();
  const lean = y => .075 * (y - .37) / .53;
  const point = (x, y, z, tone) => {
    const index = positions.length / 3;
    positions.push(x, y, z);
    colors.push(tone.r, tone.g, tone.b);
    return index;
  };

  function stem(from, to, base, tip, tone) {
    const lower = new THREE.Vector3(...from), upper = new THREE.Vector3(...to);
    const axis = upper.clone().sub(lower).normalize();
    const tangent = new THREE.Vector3(0,0,1).cross(axis).normalize();
    const normal = new THREE.Vector3().crossVectors(axis, tangent);
    const sides = 6, first = positions.length / 3;
    const offset = new THREE.Vector3();
    for (const [center,radius] of [[lower,base],[upper,tip]]) for (let i=0; i<sides; i++) {
      const theta = TWOPI * i / sides;
      offset.copy(center).addScaledVector(tangent, radius*Math.cos(theta)).addScaledVector(normal, radius*Math.sin(theta));
      point(offset.x, offset.y, offset.z, tone);
    }
    for (let i=0; i<sides; i++) {
      const a = first+i, b = first+(i+1)%sides;
      indices.push(a,b,a+sides,b,b+sides,a+sides);
    }
  }

  for (const [a,b,r0,r1] of [[.37,.58,.025,.019],[.58,.76,.019,.013],[.76,.895,.013,.006]]) {
    stem([lean(a),a,0], [lean(b),b,0], r0,r1,stalk);
  }
  for (const [bearing,tier,length,width,rise,tint] of LEAVES) {
    const dx = Math.sin(bearing), dz = Math.cos(bearing);
    const roll = .037 * Math.cos(bearing-.65);
    const x = lean(tier)+dx*.078, y = tier+.018, z = dz*.078;
    stem([lean(tier),tier,0], [x,y,z], .010,.004,petiole);
    const base = point(x, y, z, petiole);
    const first = positions.length / 3;
    for (const t of SECTION) {
      const arch = Math.sin(Math.PI*t);
      const span = width * arch**.74 * (1.22-.25*t);
      const center = length*t;
      for (const across of SPAN) {
        const curl = .023 * arch * (1-Math.abs(across)**1.4);
        const twist = across * arch * (roll+.008*Math.sin(t*11+bearing));
        const side = span*across + .019*arch*Math.sin(bearing);
        const vein = across === 0 ? .58 : Math.abs(across) < .10 ? .18 : 0;
        wash.copy(tones[tint]).lerp(rib, vein).multiplyScalar(1.06-.17*Math.abs(across)+.09*arch);
        point(x+dx*center+dz*side, y+rise*t+.033*arch-.028*t**3+curl+twist,
          z+dz*center-dx*side,wash);
      }
    }
    const tip = point(x+length*dx,y+rise-.028,z+length*dz,tones[tint]);
    for (let col=0; col<SPAN.length-1; col++) {
      indices.push(base,first+col,first+col+1);
      for (let row=0; row<SECTION.length-1; row++) {
        const at = first+row*SPAN.length+col;
        indices.push(at,at+SPAN.length,at+1,at+1,at+SPAN.length,at+SPAN.length+1);
      }
      const at = first+(SECTION.length-1)*SPAN.length+col;
      indices.push(at,tip,at+1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
    vertexColors:true, side:THREE.DoubleSide, roughness:.62,
  }));
  mesh.name = "broadleaf-canopy";
  return mesh;
}
