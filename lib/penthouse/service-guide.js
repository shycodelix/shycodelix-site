export const serviceLabels = {
  yuzu:"유자차 · Yuzu ₩1,500", barley:"보리차 · Barley ₩1,200",
  toast:"토스트 · Toast ₩3,000", buy:"결제 · Pay", cancel:"취소 · Cancel",
  inspect:"확인 · Inspect", drink:"마시기 · Drink", sit:"앉기 · Sit",
  stand:"일어나기 · Stand", eat:"먹기 · Eat", "to-store":"편의점 · Mart",
  "to-cafe":"카페 · Cafe", "to-tower":"타워 · Tower", "to-loop":"순환 산책 · Loop",
  "to-plaza":"광장 산책 · Plaza",
};
const descriptions = {
  yuzu:"유자차 · Chilled citron tea, flecks of peel",
  barley:"보리차 · Roasted barley tea, amber and clear",
  toast:"토스트 · Hot egg toast, crisp edges",
};
const key="kanda.south-arcade.v1";
export function loadWallet() {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
export function saveWallet(wallet) {
  try { localStorage.setItem(key,JSON.stringify(wallet));return true; } catch { return false; }
}
export function serviceNote({service:s,room:{player:p},venues,layout}) {
  if(p.z<layout.tower[3])return "";
  if(s.pending)return serviceLabels[s.pending]+" · ₩"+s.balance;
  if(s.seated)return s.item?"맛있게 드세요 · Enjoy your toast":"잠시 쉬세요 · Take a break";
  if(s.item){
    if(!s.inspected)return "#"+s.receipts.length+" · "+serviceLabels[s.item]+" · ₩"+s.balance;
    return descriptions[s.item]+(s.item==="toast"?" · Sit by the stool":"");
  }
  if(s.inside==="kiosk")return s.destination ? serviceLabels["to-"+s.destination]+" · Follow the map" : "목적지 선택 · Choose a destination";
  if(s.inside)return (s.balance<(s.inside==="store"?1200:3000)?"잔액 부족 · Low balance":"어서 오세요 · Welcome")+" · ₩"+s.balance;
  if(s.destination==="loop" || s.destination==="plaza")return serviceLabels["to-"+s.destination]+" · Follow the map";
  if(s.destination){
    const target=venues.find(v=>v.id===s.destination);
    const dx=(target?.x??layout.cab.x)-p.x, dz=(target?.z??layout.tower[3])-p.z;
    return serviceLabels["to-"+s.destination]+" · "+Math.round(Math.hypot(dx,dz))+" m "+(dx>1?"E":dx< -1?"W":"")+(dz>1?" S":dz< -1?" N":"");
  }
  return p.z>195?"남쪽 상가 · Mart — Cafe — Info · ₩"+s.balance:"";
}
