(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,5653,a=>{"use strict";var b=a.i(43476),c=a.i(71645);let d="shycodelix.notepad",e=`welcome to notepad

things to do
- finish the Avante deck
- reply to that brand email
- clip the VOD (the third one, not the second)
- stop rewriting this list

nothing here leaves this browser. type safely.`,f=`shycodelix

esports operations / video editing / team management
events production / social media / marketing
cebu, philippines

currently: founder & CEO, Avante Esports
before that: BOOM Esports (TI11), Abaddon, Lionne, Polaris
open to full-time and contract work
shycodelix@gmail.com`;a.s(["default",0,function(){let[a,g]=(0,c.useState)(e),[h,i]=(0,c.useState)(!0),j=(0,c.useRef)(null);(0,c.useEffect)(()=>{try{let a=localStorage.getItem(d);null!==a&&g(a)}catch{}j.current?.focus()},[]);let k=(0,c.useCallback)(a=>{try{localStorage.setItem(d,a),i(!0)}catch{}},[]);(0,c.useEffect)(()=>{if(h)return;let b=setTimeout(()=>k(a),500);return()=>clearTimeout(b)},[a,h,k]);let l=a.split("\n").length,m=a.trim()?a.trim().split(/\s+/).length:0;return(0,b.jsxs)("div",{className:"np",children:[(0,b.jsxs)("div",{className:"np-menu",role:"group","aria-label":"Notepad actions",children:[(0,b.jsx)("button",{type:"button",onClick:()=>{g(""),i(!1),j.current?.focus()},children:"New"}),(0,b.jsx)("button",{type:"button",onClick:()=>k(a),children:"Save"}),(0,b.jsx)("button",{type:"button",onClick:()=>{g(f),i(!1),j.current?.focus()},children:"Open about_me.txt"}),(0,b.jsx)("button",{type:"button",onClick:()=>{g(e),i(!1),j.current?.focus()},children:"Revert"})]}),(0,b.jsx)("textarea",{ref:j,className:"np-area",value:a,onChange:function(a){g(a.target.value),i(!1)},onKeyDown:function(b){(b.metaKey||b.ctrlKey)&&"s"===b.key.toLowerCase()&&(b.preventDefault(),k(a))},spellCheck:"false","aria-label":"Notepad document"}),(0,b.jsxs)("div",{className:"np-status",children:[(0,b.jsx)("span",{children:h?"Saved":"Unsaved changes — Ctrl+S"}),(0,b.jsxs)("span",{children:[m," words · ",l," lines · ",a.length," chars"]})]})]})}])},56767,function(a){a.n(a.i(5653))}]);