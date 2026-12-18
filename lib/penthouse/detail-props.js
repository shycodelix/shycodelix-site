// Original unbranded dressing for Skyhouse. Metres, centered on the rigid
// body. Small faceted geometry and opaque materials keep these phone-safe.
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, TorusGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function buildDetailProp(id) {
  const prop=new Group();
  prop.name=id;
  const material=(color,roughness=.64,metalness=0)=>new MeshStandardMaterial({color,roughness,metalness});
  const rubber=material(0x292631,.83);
  const alloy=material(0x949da5,.29,.67);
  const backlit=material(0x537a8f,.19,.26);
  function mesh(g,m,x,y,z){
    const part=new Mesh(g,m);part.position.set(x,y,z);prop.add(part);return part;
  }
  const box=(m,x,y,z,w,h,d)=>mesh(new BoxGeometry(w,h,d),m,x,y,z);
  const round=(m,x,y,z,w,h,d,r)=>mesh(new RoundedBoxGeometry(w,h,d,1,r),m,x,y,z);
  const ring=(m,x,y,z,outer,length)=>{
    const part=mesh(new CylinderGeometry(outer,outer,length,16),m,x,y,z);
    part.rotation.x=Math.PI/2;return part;
  };

  if(id==="camera"){
    round(rubber,0,-.015,.036,.200,.120,.132,.012);
    box(alloy,0,.042,.036,.192,.018,.124);
    round(rubber,-.074,-.014,-.008,.046,.103,.061,.007);
    box(alloy,.011,.056,.047,.049,.026,.047);
    box(rubber,.011,.068,.047,.034,.010,.025);
    const dial=mesh(new CylinderGeometry(.018,.018,.012,12),rubber,.071,.054,.037);
    dial.rotation.y=.2;
    mesh(new CylinderGeometry(.009,.009,.007,10),alloy,-.063,.056,.02);
    ring(alloy,.023,-.013,-.035,.053,.026);
    ring(rubber,.023,-.013,-.059,.047,.035);
    ring(alloy,.023,-.013,-.083,.052,.018);
    ring(rubber,.023,-.013,-.095,.043,.010);
    ring(backlit,.023,-.013,-.103,.034,.008);
    box(rubber,-.014,-.012,.104,.121,.073,.008);
    box(backlit,-.015,-.012,.109,.108,.062,.004);
    box(alloy,.061,-.019,.108,.014,.014,.004);
    box(alloy,.061,-.039,.108,.014,.004,.004);
  }else if(id==="key-fob"){
    const bronze=material(0xaa8353,.34,.63);
    const enamel=material(0x66333f,.42);
    round(rubber,-.013,-.002,0,.089,.031,.069,.010);
    box(alloy,-.017,.005,0,.085,.007,.069);
    round(enamel,-.013,.009,0,.075,.014,.056,.004);
    for(const x of [-.034,-.01,.013]){
      round(rubber,x,.015,0,.017,.003,.029,.001);
      box(bronze,x,.017,0,.006,.001,.007);
    }
    const loop=mesh(new TorusGeometry(.015,.0025,6,16),alloy,-.067,.001,0);
    loop.rotation.x=Math.PI/2;
    box(bronze,.049,-.001,0,.045,.011,.022);
    box(alloy,.048,.004,-.004,.045,.002,.006);
    box(bronze,.064,-.001,-.014,.010,.011,.008);
    box(bronze,.047,-.001,.014,.008,.011,.008);
  }else throw new RangeError("Unknown Skyhouse detail prop: "+id);
  return prop;
}
