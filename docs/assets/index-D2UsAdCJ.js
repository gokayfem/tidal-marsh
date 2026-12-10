(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))n(a);new MutationObserver(a=>{for(const o of a)if(o.type==="childList")for(const r of o.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&n(r)}).observe(document,{childList:!0,subtree:!0});function e(a){const o={};return a.integrity&&(o.integrity=a.integrity),a.referrerPolicy&&(o.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?o.credentials="include":a.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function n(a){if(a.ep)return;a.ep=!0;const o=e(a);fetch(a.href,o)}})();function B(s){return s<0?0:s>1?1:s}function le(s,t,e){const n=B((e-s)/(t-s));return n*n*(3-2*n)}function ce(s,t){let e=Math.imul(s,374761393)+Math.imul(t,668265263);return e=(e^e>>>13)>>>0,e=Math.imul(e,1274126177)>>>0,((e^e>>>16)>>>0)/4294967295}function fe(s,t){const e=Math.floor(s),n=Math.floor(t),a=s-e,o=t-n,r=a*a*(3-2*a),i=o*o*(3-2*o),h=ce(e,n),m=ce(e+1,n),l=ce(e,n+1),u=ce(e+1,n+1);return(h*(1-r)+m*r)*(1-i)+(l*(1-r)+u*r)*i}function he(s,t){return fe(s*24+2.3,t*24+5.1)*.58+fe(s*56+11.7,t*56+8.4)*.28+fe(s*112+4.9,t*112+19.3)*.14}function J(s,t){return s?Array.isArray(s)?[s[0],s[1]]:typeof s.u=="number"&&typeof s.v=="number"?[s.u,s.v]:t:t}async function ve(s){const t=await fetch(s);if(!t.ok)throw new Error(`Failed to fetch ${s}: ${t.status} ${t.statusText}`);const e=await t.blob();if(typeof createImageBitmap=="function"){const a=await createImageBitmap(e,{premultiplyAlpha:"none",colorSpaceConversion:"none"}),o=a.width,r=a.height;let i;if(typeof OffscreenCanvas<"u")i=new OffscreenCanvas(o,r).getContext("2d",{willReadFrequently:!0}),i.drawImage(a,0,0);else{const h=document.createElement("canvas");h.width=o,h.height=r,i=h.getContext("2d",{willReadFrequently:!0}),i.drawImage(a,0,0)}return a.close(),{width:o,height:r,data:i.getImageData(0,0,o,r).data}}const n=URL.createObjectURL(e);try{const a=await new Promise((m,l)=>{const u=new Image;u.onload=()=>m(u),u.onerror=c=>l(c),u.src=n}),o=a.naturalWidth||a.width,r=a.naturalHeight||a.height,i=document.createElement("canvas");i.width=o,i.height=r;const h=i.getContext("2d",{willReadFrequently:!0});return h.drawImage(a,0,0),{width:o,height:r,data:h.getImageData(0,0,o,r).data}}finally{URL.revokeObjectURL(n)}}class be{constructor(t){const e=t.meta||{};this.meta=e,this.N=e.N||Math.round(Math.sqrt(t.height.length));const n=this.N*this.N;this.baseHeight=Float32Array.from(t.height),this.height=Float32Array.from(t.height),this.waterMask=t.waterMask?Float32Array.from(t.waterMask):new Float32Array(n),this.wear=t.wear?Float32Array.from(t.wear):new Float32Array(n),this.deposit=t.deposit?Float32Array.from(t.deposit):new Float32Array(n),this.flow=t.flow?Float32Array.from(t.flow):new Float32Array(n),this.reedMask=t.reedMask?Float32Array.from(t.reedMask):new Float32Array(n),this.leveeMask=t.leveeMask?Float32Array.from(t.leveeMask):new Float32Array(n),this.ao=t.ao?Float32Array.from(t.ao):new Float32Array(n).fill(1),this.cutMask=new Float32Array(n),this.floodDepth=new Float32Array(n),this.connectedWater=new Float32Array(n),this.swashReach=new Uint8Array(n),this.floodRevision=0,this.wetness=new Float32Array(n),this._capillaryTarget=new Float32Array(n),this._queue=new Int32Array(n),this._visited=new Uint8Array(n),this._capQueue=new Int32Array(n),this._capDist=new Uint8Array(n),this._lastTide=e.recommendedLowTide??.16,this._floodDirty=!0,this._cutApplied=!1,this.reset(this._lastTide)}static async load(t="./assets"){const e=t.replace(/\/+$/,""),n=await fetch(`${e}/terrain-meta.json`);if(!n.ok)throw new Error(`Failed to fetch ${e}/terrain-meta.json: ${n.status}`);const a=await n.json(),[o,r,i]=await Promise.all([ve(`${e}/height_water.png`),ve(`${e}/derived_maps.png`),ve(`${e}/habitat_ao.png`)]),h=a.N||o.width,m=h*h,l=new Float32Array(m),u=new Float32Array(m),c=new Float32Array(m),d=new Float32Array(m),f=new Float32Array(m),g=new Float32Array(m),v=new Float32Array(m),p=new Float32Array(m),x=o.data,b=r.data,P=i.data;for(let D=0;D<m;D++){const T=D*4,R=x[T]<<8|x[T+1];l[D]=R/65535,u[D]=x[T+2]/255,c[D]=b[T]/255,d[D]=b[T+1]/255,f[D]=b[T+2]/255,g[D]=P[T]/255,v[D]=P[T+1]/255,p[D]=P[T+2]/255}return new be({meta:a,height:l,waterMask:u,wear:c,deposit:d,flow:f,reedMask:g,leveeMask:v,ao:p})}updateFlood(t){const e=this.N,n=e*e,a=this.height,o=this._visited,r=this._queue;o.fill(0);const[i]=J(this.meta.tidalMouthUV,[.38,1]),h=this.meta.tidalMouthHalfSpanU??.12,m=Math.max(0,Math.floor((i-h)*(e-1))),l=Math.min(e-1,Math.ceil((i+h)*(e-1))),u=Math.max(0,e-3);let c=0,d=0;for(let v=u;v<e;v++){const p=v*e;for(let x=m;x<=l;x++){const b=p+x;!o[b]&&a[b]<=t&&(o[b]=1,r[d++]=b)}}for(;c<d;){const v=r[c++],p=v%e,x=v/e|0;if(p>0){const b=v-1;!o[b]&&a[b]<=t&&(o[b]=1,r[d++]=b)}if(p<e-1){const b=v+1;!o[b]&&a[b]<=t&&(o[b]=1,r[d++]=b)}if(x>0){const b=v-e;!o[b]&&a[b]<=t&&(o[b]=1,r[d++]=b)}if(x<e-1){const b=v+e;!o[b]&&a[b]<=t&&(o[b]=1,r[d++]=b)}}const f=this.floodDepth,g=this.connectedWater;for(let v=0;v<n;v++)o[v]?(g[v]=1,f[v]=Math.max(0,t-a[v])):(g[v]=0,f[v]=0);this._computeCapillaryTarget(t,d),this._updateSwashReach(t,d),this.floodRevision++,this._lastTide=t,this._floodDirty=!1}_computeCapillaryTarget(t,e){const n=this.N,a=this._capillaryTarget,o=this._capQueue,r=this._capDist,i=this._visited,h=this.height,m=this.deposit,l=this.flow;a.fill(0),r.fill(255);let u=0,c=0;for(let g=0;g<e;g++){const v=this._queue[g];r[v]=0,a[v]=1,o[c++]=v}const d=4,f=[1,.75,.56,.38,.22];for(;u<c;){const g=o[u++],v=r[g];if(v>=d)continue;const p=v+1,x=g%n,b=g/n|0,P=[x>0?g-1:-1,x<n-1?g+1:-1,b>0?g-n:-1,b<n-1?g+n:-1];for(let D=0;D<4;D++){const T=P[D];if(T<0||i[T]||r[T]<=p)continue;const R=Math.max(0,h[T]-t),A=.055+.03*m[T]+.025*l[T];if(R>A)continue;r[T]=p;const S=1-R/Math.max(A,1e-4);a[T]=Math.min(.75,f[p]*(.65+.35*S)),o[c++]=T}}}_updateSwashReach(t,e){const{N:n,height:a,swashReach:o,_capQueue:r}=this,i=t+.21/(this.meta.heightScaleM||14),h=Math.max(2,Math.ceil(3.2*(n-1)/(this.meta.worldSizeM||450)));o.fill(0),r.set(this._queue.subarray(0,e));for(let c=0;c<e;c++)o[r[c]]=255;let m=0,l=e;const u=[-1,1,-n,n];for(let c=1;c<=h&&m<l;c++){const d=l,f=Math.round(255*(1-(c-1)/h));for(;m<d;m++){const g=r[m],v=g%n;for(const p of u){if(p===-1&&v===0||p===1&&v===n-1)continue;const x=g+p;x<0||x>=a.length||o[x]||a[x]>i||(o[x]=f,r[l++]=x)}}}}step(t,e=this._lastTide){if((this._floodDirty||Math.abs(e-this._lastTide)>1e-6)&&this.updateFlood(e),!(t>0))return;const n=this.N*this.N,a=this.connectedWater,o=this._capillaryTarget,r=this.wetness,i=this.deposit,h=this.flow,m=this.waterMask,l=1-Math.exp(-t/.35),u=1-Math.exp(-t/1.4);for(let c=0;c<n;c++)if(a[c]>.5)r[c]+=(1-r[c])*l;else{const d=o[c];if(d>r[c])r[c]+=(d-r[c])*u;else if(r[c]>d){const f=32*(1+.65*i[c]+.45*h[c]+.35*m[c]),g=Math.exp(-t/f);r[c]=d+(r[c]-d)*g}}}applyBrush(t,e,{radius:n=.035,strength:a=.5,mode:o="cut",dt:r=.2}={}){const i=this.N,h=B(t)*(i-1),m=B(e)*(i-1),u=Math.max(1,n*(i-1))*1.35,c=Math.ceil(u),d=Math.max(0,Math.floor(h-c)),f=Math.min(i-1,Math.ceil(h+c)),g=Math.max(0,Math.floor(m-c)),v=Math.min(i-1,Math.ceil(m+c)),p=o==="raise"?1:-1,x=a*r*p,b=this.height,P=this.cutMask,D=this.wetness;let T=!1;for(let R=g;R<=v;R++){const A=R-m,S=R*i,F=R/(i-1);for(let M=d;M<=f;M++){const C=M-h,W=Math.hypot(C,A),_=M/(i-1),q=he(_,F)-.5,X=u*(1+q*.32);if(W>=X)continue;const U=B(W/X),O=1-U*U*(3-2*U),E=Math.pow(O,1.35),w=le(.05,.72,O),y=S+M;if(p<0){const k=le(.08,.22,b[y]);b[y]=B(b[y]+x*E*(.2+.8*k)),P[y]=Math.min(1,Math.max(P[y],w*(.85+.2*q))),D[y]=Math.max(D[y],.42*w),T=!0}else b[y]=B(b[y]+x*E),P[y]=Math.max(0,P[y]-w*.75)}}T&&(this._cutApplied=!0),this._floodDirty=!0,this.updateFlood(this._lastTide)}cutLeveeGap(){const t=this.N,e=this.meta,n=e.recommendedLowTide??.14,a=e.recommendedHighTide??.36,o=Math.min(Math.max(n+.04,.18),a-.14);let r,i;if(Array.isArray(e.leveeCutSegmentUV)&&e.leveeCutSegmentUV.length===2)r=J(e.leveeCutSegmentUV[0],[.46,.57]),i=J(e.leveeCutSegmentUV[1],[.68,.6]);else{const S=J(e.leveeCutUV,[.595,.59]);r=[Math.max(0,S[0]-.07),S[1]],i=[Math.min(1,S[0]+.07),S[1]]}const h=i[0]-r[0],m=i[1]-r[1],l=Math.hypot(h,m)||1,u=-m/l,c=h/l,d=24,f=[];for(let S=0;S<=d;S++){const F=S/d,M=(Math.sin(F*Math.PI*2.1+.5)*.011+(he(F*.35+.2,.41)-.5)*.014)*Math.sin(F*Math.PI*.9+.15),C=r[0]+h*F+u*M,W=r[1]+m*F+c*M;f.push([C*(t-1),W*(t-1),F])}const g=e.leveeCutHalfWidthUV??.028,v=Math.max(3,g*(t-1)),p=v*2.8+4;let x=t-1,b=0,P=t-1,D=0;for(const S of f)x=Math.min(x,Math.floor(S[0]-p)),b=Math.max(b,Math.ceil(S[0]+p)),P=Math.min(P,Math.floor(S[1]-p)),D=Math.max(D,Math.ceil(S[1]+p));x=Math.max(0,x),b=Math.min(t-1,b),P=Math.max(0,P),D=Math.min(t-1,D);const T=this.height,R=this.cutMask,A=this.wetness;for(let S=P;S<=D;S++){const F=S*t,M=S/(t-1);for(let C=x;C<=b;C++){const W=C/(t-1);let _=1/0,q=.5;for(let L=0;L<d;L++){const G=f[L][0],Y=f[L][1],Z=f[L][2],K=f[L+1][0],ne=f[L+1][1],re=f[L+1][2],ee=K-G,te=ne-Y,ae=Math.max(ee*ee+te*te,1e-6),oe=B(((C-G)*ee+(S-Y)*te)/ae),me=G+oe*ee,ie=Y+oe*te,$=Math.hypot(C-me,S-ie);$<_&&(_=$,q=Z+(re-Z)*oe)}const X=1+.65*Math.pow(2*q-1,2),U=he(W*1.1,M*1.1)-.5,O=he(W*2.7+.3,M*2.7+.7)-.5,E=v*X*(1.75+U*.45);if(_>=E)continue;const w=B(_/E),y=1-le(.18,1,w),k=Math.sin(B((w-.25)/.7)*Math.PI)*.08*(.5+U),H=B(y+k*(1-w)),z=o+U*.032+O*.016,N=F+C,V=T[N]*(1-H)+Math.min(T[N],z)*H,I=B((1-le(.1,1,w))*(.92+U*.25));V<T[N]-1e-4?(T[N]=V,R[N]=Math.min(1,Math.max(R[N],I)),A[N]=Math.max(A[N],.5*I)):I>.15&&(R[N]=Math.min(1,Math.max(R[N],I*.45)))}}return this._cutApplied=!0,this._floodDirty=!0,this.updateFlood(this._lastTide),this.getDiagnostics()}reset(t=this.meta.initialTide??this.meta.recommendedLowTide??.16){this.height.set(this.baseHeight),this.cutMask.fill(0),this._cutApplied=!1,this._floodDirty=!0,this.updateFlood(t);const e=this.N*this.N;for(let n=0;n<e;n++)this.wetness[n]=this.connectedWater[n]>.5?1:this._capillaryTarget[n]}sampleHeight(t,e){const n=this.N,a=B(t)*(n-1),o=B(e)*(n-1),r=Math.floor(a),i=Math.floor(o),h=Math.min(r+1,n-1),m=Math.min(i+1,n-1),l=a-r,u=o-i,c=this.height,d=c[i*n+r],f=c[i*n+h],g=c[m*n+r],v=c[m*n+h],p=d*(1-l)+f*l,x=g*(1-l)+v*l;return p*(1-u)+x*u}raycast(t,e,n=this.meta.worldSizeM??450,a=this.meta.heightScaleM??14){const o=t[0],r=t[1],i=t[2],h=Math.hypot(e[0],e[1],e[2])||1,m=e[0]/h,l=e[1]/h,u=e[2]/h,c=n*.5,d=[-c,-.5,-c],f=[c,a+.5,c],g=[o,r,i],v=[m,l,u];let p=0,x=1/0;for(let A=0;A<3;A++)if(Math.abs(v[A])<1e-9){if(g[A]<d[A]||g[A]>f[A])return{hit:!1,u:0,v:0,worldPos:null}}else{const S=1/v[A];let F=(d[A]-g[A])*S,M=(f[A]-g[A])*S;if(F>M){const C=F;F=M,M=C}if(p=Math.max(p,F),x=Math.min(x,M),p>x)return{hit:!1,u:0,v:0,worldPos:null}}if(x<0)return{hit:!1,u:0,v:0,worldPos:null};const b=n/(this.N*1.5);let P=p,D=p;const T=A=>{const S=o+A*m,F=r+A*l,M=i+A*u,C=S/n+.5,W=M/n+.5,_=this.sampleHeight(C,W)*a;return{diff:F-_,u:C,v:W,wx:S,ty:_,wz:M}};let R=T(P);if(R.diff<=0)return{hit:!0,u:B(R.u),v:B(R.v),worldPos:[R.wx,R.ty,R.wz]};for(;D<x;)if(P=D,D=Math.min(x,D+b),T(D).diff<=0){let S=P,F=D;for(let C=0;C<10;C++){const W=.5*(S+F);T(W).diff>0?S=W:F=W}const M=T(.5*(S+F));return{hit:!0,u:B(M.u),v:B(M.v),worldPos:[M.wx,M.ty,M.wz]}}return{hit:!1,u:0,v:0,worldPos:null}}packHeightTexture(t){const e=this.N*this.N,n=t||new Uint8Array(e*4),a=this.height,o=this.cutMask;for(let r=0;r<e;r++){const i=Math.round(B(a[r])*65535),h=r*4;n[h]=i>>8&255,n[h+1]=i&255,n[h+2]=Math.round(B(o[r])*255),n[h+3]=255}return n}packHydroTexture(t){const e=this.N*this.N,n=t||new Uint8Array(e*4),a=this.floodDepth,o=this.wetness,r=this.connectedWater;for(let i=0;i<e;i++){const h=i*4;n[h]=Math.round(B(a[i]*4)*255),n[h+1]=Math.round(B(o[i])*255),n[h+2]=Math.round(B(r[i])*255),n[h+3]=255}return n}_sampleDisk(t,e,n=3,a="mean"){const o=this.N,r=Math.round(B(e[0])*(o-1)),i=Math.round(B(e[1])*(o-1));let h=0,m=0,l=a==="min"?1/0:-1/0;for(let u=-n;u<=n;u++){const c=i+u;if(!(c<0||c>=o))for(let d=-n;d<=n;d++){const f=r+d;if(f<0||f>=o||d*d+u*u>n*n)continue;const g=t[c*o+f];h+=g,m++,a==="min"?l=Math.min(l,g):a==="max"&&(l=Math.max(l,g))}}return m===0?0:a==="min"||a==="max"?l:h/m}getDiagnostics(){const t=this.N,e=t*t;let n=0,a=0,o=0;for(let f=0;f<e;f++)this.connectedWater[f]>.5?n++:this.wetness[f]>a&&(a=this.wetness[f]),this.cutMask[f]>o&&(o=this.cutMask[f]);const r=J(this.meta.creekForkUV,[.44,.5]),i=J(this.meta.lowFieldProbeUV,[.74,.6]),h=J(this.meta.leveeCutUV,[.59,.58]),m=this._sampleDisk(this.floodDepth,r,4,"max"),l=this._sampleDisk(this.floodDepth,i,3,"mean"),u=this._sampleDisk(this.connectedWater,i,3,"mean"),c=this._sampleDisk(this.wetness,i,3,"mean");let d;if(Array.isArray(this.meta.leveeCrestSamplesUV)&&this.meta.leveeCrestSamplesUV.length>0){d=1/0;for(const f of this.meta.leveeCrestSamplesUV){const g=J(f,h),v=this._sampleDisk(this.height,g,4,"max");v<d&&(d=v)}}else d=this._sampleDisk(this.height,h,4,"max");return{tideLevel:+this._lastTide.toFixed(4),floodedFraction:+(n/e).toFixed(5),creekWaterDepth:+m.toFixed(4),lowFieldWaterDepth:+l.toFixed(4),lowFieldFlooded:u>.5&&l>.005,lowFieldWetness:+c.toFixed(4),maxDryWetness:+a.toFixed(4),bankMinCrestHeight:+d.toFixed(4),cutApplied:this._cutApplied||o>.05}}}const Ae=(s,t,e)=>Math.min(e,Math.max(t,s));function xe(s,t,e){const n=s.N,a=Math.round(t*(n-1))*n;let o=0,r=0,i=0,h=0;for(let p=Math.floor(n*.16);p<Math.ceil(n*.68);p++)s.waterMask[a+p]>.5?(h++===0&&(r=p),h>o&&(o=h,i=r)):h=0;if(!o)return null;const m=i+Math.floor(o*.5),l=.245;let u=m;for(;u>2&&u<n-3&&s.height[a+u]<l;)u+=e;const c=u/(n-1),d=3/(n-1);let f=s.sampleHeight(c+d,t)-s.sampleHeight(c-d,t),g=s.sampleHeight(c,t+d)-s.sampleHeight(c,t-d);const v=Math.hypot(f,g);return v>.002?(f/=v,g/=v):(f=e,g=0),{u:c,v:t,gx:f,gz:g}}function Pe(s){const t=xe(s,.56,1);if(!t)return null;const{u:e,v:n,gx:a,gz:o}=t,r=s.meta.worldSizeM,i=s.meta.heightScaleM,h=(e-.5)*r,m=(n-.5)*r,l=h+a*1.2+o*4.5,u=m+o*1.2-a*4.5,c=s.sampleHeight(e,n)*i,d=Math.max(c+.8,s.sampleHeight(l/r+.5,u/r+.5)*i+1.2),f=[h-a*1.2-o*.35,c+.19,m-o*1.2+a*.35],g=l-f[0],v=d-f[1],p=u-f[2],x=Math.hypot(g,v,p);return{target:f,distance:x,yaw:Math.atan2(g,p),pitch:Math.asin(v/x),fovDeg:53}}function Me(s){return()=>(s=Math.imul(s,1664525)+1013904223>>>0,s/4294967296)}function Ce(s,t){const e=t.meta.worldSizeM,n=t.meta.heightScaleM,a=[],o=[],r=(u,c)=>t.sampleHeight(u/e+.5,c/e+.5)*n;function i(u,c,d,f){const g=[];let v=0;for(let p=0;p<u.length;p++){const[x,b,P,D]=u[p],T=u[Math.max(0,p-1)],R=u[Math.min(u.length-1,p+1)],A=R[0]-T[0],S=R[1]-T[1],F=R[2]-T[2],M=Math.max(1e-6,Math.hypot(A,S,F)),C=Math.max(1e-6,Math.hypot(A,F)),W=-F/C,_=A/C,q=S/M*_,X=-C/M,U=-S/M*W;p&&(v+=Math.hypot(x-T[0],b-T[1],P-T[2]));const O=a.length/14;g.push(O);for(let E=0;E<=c;E++){const w=E/c*Math.PI*2,y=Math.cos(w),k=Math.sin(w),H=W*y+q*k,z=X*k,N=_*y+U*k,V=D*(1+.075*Math.sin(3*w+f+v*.6)+.052*Math.sin(7*w+.33*f)),L=(p===0?-1:p===u.length-1?1:0)*D*(.54*Math.sin(3*w+f)+.26*Math.sin(6*w-f));if(a.push(x+V*H+L*A/M,b+V*z+L*S/M,P+V*N+L*F/M,H,z,N,v,w,D,f,0,...d),p&&E){const G=O+E-1,Y=O+E,Z=g[p-1]+E-1,K=g[p-1]+E;o.push(G,Z,K,G,K,Y)}}if(p===0||p===u.length-1){const E=p===0?-1:1,w=a.length/14;for(let k=0;k<=c;k++){const H=(O+k)*14;a.push(a[H],a[H+1],a[H+2],E*A/M,E*S/M,E*F/M,v,2*Math.PI*k/c,D,f,1,...d)}const y=a.length/14;a.push(x,b,P,E*A/M,E*S/M,E*F/M,v,0,0,f,1,...d);for(let k=0;k<c;k++)o.push(y,w+k,w+k+1)}}}function h(u,c,d,f,g){const v=Me(f),p=v()*6.28,x=(v()-.5)*.52,b=u.gz*Math.cos(x)+u.gx*Math.sin(x),P=-u.gx*Math.cos(x)+u.gz*Math.sin(x),D=(u.u-.5)*e,T=(u.v-.5)*e,R=[u.u,u.v,t.sampleHeight(u.u,u.v)],A=r(D-b*c*.5,T-P*c*.5),S=r(D+b*c*.5,T+P*c*.5),F=[];for(let M=0;M<8;M++){const C=M/7,W=(C-.5)*c,_=Math.sin(C*3.8+p)*d*1.3,q=D+b*W-P*_,X=T+P*W+b*_,U=d*(1.13-.7*C)*(1+.09*Math.sin(C*8+p)),O=Math.max(r(q,X)-U*.5,Math.min(r(q,X)+U*.21,A*(1-C)+S*C))+U*(.55+.27*Math.sin(C*Math.PI));F.push([q,O,X,U])}i(F,14,R,f%93);for(let M=0;M<(g?9:4);M++){const C=g&&M<5,W=C?0:1+Math.floor(v()*5),[_,q,X,U]=F[W],O=(C?Math.atan2(-P,-b):Math.atan2(P,b))+(v()-.5)*(C?2.3:3.1),E=c*(C?.12+.15*v():.1+.16*v()),w=d*(.3+v()*2.5),y=Math.cos(O),k=Math.sin(O),H=(v()-.5)*E*.65,z=C?.46:.31,N=[[_,q,X,U*z],[_+y*E*.29,q+w*.65,X+k*E*.29,U*z*.75],[_+y*E*.67-k*H*.5,q+w,X+k*E*.67+y*H*.5,U*z*.43],[_+y*E-k*H,q+w*(C?.2:1.24),X+k*E+y*H,U*z*(C?.1:.23)]];i(N,8,R,f%93+.27*M)}}for(const u of[-1,1])for(let c=0;c<9;c++){const d=4211+c*173+(u>0?937:0),f=Me(d),g=Ae(.31+c*.067+(f()-.5)*.039,.1,.94),v=xe(t,g,u);v&&h(v,1.2+f()*2.2,.042+f()*.089,d,c%3===0)}const m=xe(t,.56,1);m&&h(m,4.2,.168,1053,!0);const l=s.createVertexArray();s.bindVertexArray(l),s.bindBuffer(s.ARRAY_BUFFER,s.createBuffer()),s.bufferData(s.ARRAY_BUFFER,new Float32Array(a),s.STATIC_DRAW);for(const[u,c,d]of[[0,3,0],[1,3,3],[2,4,6],[3,1,10],[4,3,11]])s.enableVertexAttribArray(u),s.vertexAttribPointer(u,c,s.FLOAT,!1,56,d*4);return s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,s.createBuffer()),s.bufferData(s.ELEMENT_ARRAY_BUFFER,new Uint32Array(o),s.STATIC_DRAW),s.bindVertexArray(null),{vao:l,indexCount:o.length}}function He(s,t,e,n){const a=1/Math.tan(s*.5),o=1/(e-n),r=new Float32Array(16);return r[0]=a/Math.max(t,1e-4),r[5]=a,r[10]=(n+e)*o,r[11]=-1,r[14]=2*n*e*o,r}function _e(s,t,e=[0,1,0]){let n=s[0]-t[0],a=s[1]-t[1],o=s[2]-t[2],r=Math.hypot(n,a,o)||1;n/=r,a/=r,o/=r;let i=e[1]*o-e[2]*a,h=e[2]*n-e[0]*o,m=e[0]*a-e[1]*n;if(r=Math.hypot(i,h,m),r<1e-6){const f=[0,0,-1];i=f[1]*o-f[2]*a,h=f[2]*n-f[0]*o,m=f[0]*a-f[1]*n,r=Math.hypot(i,h,m)||1}i/=r,h/=r,m/=r;const l=a*m-o*h,u=o*i-n*m,c=n*h-a*i,d=new Float32Array(16);return d[0]=i,d[1]=l,d[2]=n,d[3]=0,d[4]=h,d[5]=u,d[6]=a,d[7]=0,d[8]=m,d[9]=c,d[10]=o,d[11]=0,d[12]=-(i*s[0]+h*s[1]+m*s[2]),d[13]=-(l*s[0]+u*s[1]+c*s[2]),d[14]=-(n*s[0]+a*s[1]+o*s[2]),d[15]=1,d}function Fe(s,t){const e=new Float32Array(16);for(let n=0;n<4;n++){const a=n*4,o=t[a],r=t[a+1],i=t[a+2],h=t[a+3];e[a]=s[0]*o+s[4]*r+s[8]*i+s[12]*h,e[a+1]=s[1]*o+s[5]*r+s[9]*i+s[13]*h,e[a+2]=s[2]*o+s[6]*r+s[10]*i+s[14]*h,e[a+3]=s[3]*o+s[7]*r+s[11]*i+s[15]*h}return e}function Re(s){const t=new Float32Array(16),e=s[0],n=s[1],a=s[2],o=s[3],r=s[4],i=s[5],h=s[6],m=s[7],l=s[8],u=s[9],c=s[10],d=s[11],f=s[12],g=s[13],v=s[14],p=s[15],x=e*i-n*r,b=e*h-a*r,P=e*m-o*r,D=n*h-a*i,T=n*m-o*i,R=a*m-o*h,A=l*g-u*f,S=l*v-c*f,F=l*p-d*f,M=u*v-c*g,C=u*p-d*g,W=c*p-d*v;let _=x*W-b*C+P*M+D*F-T*S+R*A;return Math.abs(_)<1e-12||(_=1/_,t[0]=(i*W-h*C+m*M)*_,t[1]=(a*C-n*W-o*M)*_,t[2]=(g*R-v*T+p*D)*_,t[3]=(c*T-u*R-d*D)*_,t[4]=(h*F-r*W-m*S)*_,t[5]=(e*W-a*F+o*S)*_,t[6]=(v*P-f*R-p*b)*_,t[7]=(l*R-c*P+d*b)*_,t[8]=(r*C-i*F+m*A)*_,t[9]=(n*F-e*C-o*A)*_,t[10]=(f*T-g*P+p*x)*_,t[11]=(u*P-l*T-d*x)*_,t[12]=(i*S-r*M-h*A)*_,t[13]=(e*M-n*S+a*A)*_,t[14]=(g*b-f*D-v*x)*_,t[15]=(l*D-u*b+c*x)*_),t}function Ne(s,t,e,n){const a=n[0]*s+n[4]*t+n[8]*e+n[12],o=n[1]*s+n[5]*t+n[9]*e+n[13],r=n[2]*s+n[6]*t+n[10]*e+n[14],i=n[3]*s+n[7]*t+n[11]*e+n[15],h=Math.abs(i)>1e-8?1/i:1;return[a*h,o*h,r*h]}function se(s,t){return s?Array.isArray(s)?[s[0],s[1]]:typeof s.u=="number"&&typeof s.v=="number"?[s.u,s.v]:t:t}function de(s,t,e){return s+(t-s)*e}function ze(s,t,e){let n=(t-s+Math.PI)%(Math.PI*2)-Math.PI;return n<-Math.PI&&(n+=Math.PI*2),s+n*e}class Ee{constructor(t){var n,a;this.hydro=t,this.worldSize=((n=t.meta)==null?void 0:n.worldSizeM)??450,this.heightScale=((a=t.meta)==null?void 0:a.heightScaleM)??14,this.presets=this._buildPresets(),this.presets.strand=Pe(t)||this.presets.reed,this.activePreset="vista";const e=this.presets.vista;this.target=[...e.target],this.yaw=e.yaw,this.pitch=e.pitch,this.distance=e.distance,this.fovDeg=e.fovDeg,this.goalTarget=[...e.target],this.goalYaw=e.yaw,this.goalPitch=e.pitch,this.goalDistance=e.distance,this.goalFovDeg=e.fovDeg}_uvToWorld(t,e=0){const[n,a]=t,o=this.hydro.sampleHeight(n,a)*this.heightScale;return[(n-.5)*this.worldSize,o+e,(a-.5)*this.worldSize]}_buildPresets(){const t=this.hydro.meta||{},e=this.worldSize,n=se(t.creekForkUV,[.44,.5]),a=se(t.tidalMouthUV,[.38,.92]),o=se(t.leveeCutUV,[.59,.58]),r=se(t.lowFieldProbeUV,[.74,.6]);se(t.reedViewTargetUV,[.33,.51]);const i=[n[0]*.55+o[0]*.45,n[1]*.65+a[1]*.35],h=this._uvToWorld(i,.5),m=(t.recommendedHighTide??.36)*this.heightScale,l=[.356,.5],u=this._uvToWorld(l,0),c=[u[0],Math.max(u[1]+.9,m+1.44),u[2]],d=[.976,-.218],f=26,g=[c[0]+d[0]*f,m+.16,c[2]+d[1]*f],v=c[0]-g[0],p=c[1]-g[1],x=c[2]-g[2],b=Math.hypot(v,p,x),P=Math.atan2(v,x),D=Math.max(.035,Math.min(.12,Math.asin(Math.max(.025,p/Math.max(b,1))))),T=[.398,.556],R=this._uvToWorld(T,0),A=[R[0],Math.max(R[1]+.95,m+1.5),R[2]],S=[.425,-.905],F=26,M=[A[0]+S[0]*F,m+.04,A[2]+S[1]*F],C=A[0]-M[0],W=A[1]-M[1],_=A[2]-M[2],q=Math.hypot(C,W,_),X=Math.atan2(C,_),U=Math.max(.045,Math.min(.13,Math.asin(Math.max(.03,W/Math.max(q,1))))),O=[o[0]*.6+r[0]*.4,o[1]*.7+r[1]*.3],E=this._uvToWorld(O,.8),w=this._uvToWorld([.5,.5],0);return{vista:{target:h,yaw:-.32,pitch:.36,distance:e*.56,fovDeg:46},reed:{target:g,yaw:P,pitch:D,distance:b,fovDeg:46},hero:{target:M,yaw:X,pitch:U,distance:q,fovDeg:45},levee:{target:E,yaw:-.52,pitch:.64,distance:e*.25,fovDeg:44},aerial:{target:w,yaw:0,pitch:1.49,distance:e*1.15,fovDeg:44}}}setPreset(t,e=!1){const n=this.presets[t];return n?(this.activePreset=t,this.goalTarget=[...n.target],this.goalYaw=n.yaw,this.goalPitch=n.pitch,this.goalDistance=n.distance,this.goalFovDeg=n.fovDeg,e&&(this.target=[...n.target],this.yaw=n.yaw,this.pitch=n.pitch,this.distance=n.distance,this.fovDeg=n.fovDeg),!0):!1}orbit(t,e){this.activePreset="custom",this.goalYaw+=t,this.goalPitch=Math.max(.035,Math.min(1.5,this.goalPitch+e))}pan(t,e){this.activePreset="custom";const n=Math.sin(this.yaw),a=Math.cos(this.yaw),o=a,r=-n,i=-n,h=-a,m=this.distance*.0014,l=this.worldSize*.52;this.goalTarget[0]=Math.max(-l,Math.min(l,this.goalTarget[0]+(o*t+i*e)*m)),this.goalTarget[2]=Math.max(-l,Math.min(l,this.goalTarget[2]+(r*t+h*e)*m))}zoom(t){this.activePreset="custom",this.goalDistance=Math.max(8,Math.min(this.worldSize*1.75,this.goalDistance*t))}update(t){const e=1-Math.exp(-Math.max(t,0)*10);for(let n=0;n<3;n++)this.target[n]=de(this.target[n],this.goalTarget[n],e);this.yaw=ze(this.yaw,this.goalYaw,e),this.pitch=de(this.pitch,this.goalPitch,e),this.distance=de(this.distance,this.goalDistance,e),this.fovDeg=de(this.fovDeg,this.goalFovDeg,e)}getEyePosition(){var d;const t=Math.cos(this.pitch),e=Math.sin(this.pitch),n=Math.sin(this.yaw),a=Math.cos(this.yaw);let o=this.target[0]+this.distance*t*n,r=this.target[1]+this.distance*e,i=this.target[2]+this.distance*t*a,l=(this.hydro._lastTide??((d=this.hydro.meta)==null?void 0:d.recommendedHighTide)??.36)*this.heightScale+.65;const u=o/this.worldSize+.5,c=i/this.worldSize+.5;return u>=0&&u<=1&&c>=0&&c<=1?l=Math.max(l,this.hydro.sampleHeight(u,c)*this.heightScale+.6):l=Math.max(l,.65),r<l&&(r=l),[o,r,i]}getMatrices(t){const e=this.getEyePosition(),n=this.fovDeg*Math.PI/180,a=Math.max(.25,Math.min(2,this.distance*.01)),o=Math.max(1800,this.worldSize*5),r=He(n,t,a,o),i=_e(e,this.target,[0,1,0]),h=Fe(r,i),m=Re(h);return{eye:e,target:this.target,proj:r,view:i,viewProj:h,invViewProj:m}}screenRay(t,e,n){const{eye:a,invViewProj:o}=this.getMatrices(n),r=Ne(t,e,1,o),i=r[0]-a[0],h=r[1]-a[1],m=r[2]-a[2],l=Math.hypot(i,h,m)||1;return{origin:a,dir:[i/l,h/l,m/l]}}}const We=`// ============================================================================
// common.glsl — Shared GLSL ES 3.00 Math, Noise, Sky, Optics, & Marsh Palettes
// ============================================================================
// Credits & Adapted Sources:
// 1. Shader Art Coding Library (MIT) — https://github.com/gokayfem/shader-skills
//    - Integer PCG hashes (pcgHash, pcg3d, hash12, hash22, hash33; after Jarzynski & Olano, JCGT 2020)
//    - Exact sRGB/Linear EOTF & OETF, AgX tonemapping (Sobotka / Wrensch), TPDF dither
//    - Water dispersion & analytic wave derivatives (waterDispersion, waterWaveD, shorelineWaveMask)
//    - Exact dielectric Fresnel & Beer-Lambert transmittance (fresnelDielectric, beerTransmittance)
//    - Atmospheric Rayleigh/Mie/Ozone constants & sunDisk (after Hillaire EGSR 2020; Neckel 1996)
//    - Foliage spring-harmonic wind gust model (foliageSpringHarmonic, foliageWindGust)
// 2. GLSL Terrain Studies — https://github.com/gokayfem/glsl-studies/tree/main/terrain/lib
//    - 08_tidal_marsh.glsl: golden Spartina sward & glossy intertidal mud palettes, backlit grass glow
//    - 33_wet_slate_reed_bank.glsl: cleaved slate slabs, bedding micro-grain, wet mineral sheen
//    - 35_marsh_creek_fork.glsl: intertidal mud ripples/runnels/desiccation, wrack line, capillary wetness
//    - 36_marsh_blocked_levee.glsl: compacted ochre-earth levee crown, shell-hash grit, fescue turf, riprap toe
//    (All sine hashes replaced with integer PCG hashes for cross-GPU determinism.)
// ============================================================================

const float PI  = 3.14159265358979;
const float TAU = 6.28318530717959;
const mat2 OCTAVE_ROT = mat2(0.8, 0.6, -0.6, 0.8);

float saturate(float x) { return clamp(x, 0.0, 1.0); }
vec3 saturate(vec3 x) { return clamp(x, 0.0, 1.0); }
float band(float a, float b, float x) { return smoothstep(a, b, x); }

float smoother(float a, float b, float x) {
    float t = clamp((x - a) / max(b - a, 1e-6), 0.0, 1.0);
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

vec3 safeNormalize(vec3 v) {
    float l2 = dot(v, v);
    return l2 > 1e-12 ? v * inversesqrt(l2) : vec3(0.0, 1.0, 0.0);
}

vec2 safeNormalize2(vec2 v) {
    float l2 = dot(v, v);
    return l2 > 1e-12 ? v * inversesqrt(l2) : vec2(1.0, 0.0);
}

float safePow(float b, float e) {
    return pow(max(b, 0.0), e);
}

// ----------------------------------------------------------------------------
// Integer PCG Hashes (Jarzynski & Olano, JCGT 2020) — zero sine hashes
// ----------------------------------------------------------------------------
uint pcgHash(uint v) {
    uint state = v * 747796405u + 2891336453u;
    uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

uvec3 pcg3d(uvec3 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    v ^= v >> 16u;
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    return v;
}

float uintToUnit(uint h) { return float(h >> 8u) * (1.0 / 16777216.0); }
vec2 uintToUnit(uvec2 h) { return vec2(h >> 8u) * (1.0 / 16777216.0); }
vec3 uintToUnit(uvec3 h) { return vec3(h >> 8u) * (1.0 / 16777216.0); }

float hash11(float p) {
    return uintToUnit(pcgHash(uint(int(floor(p)))));
}

float hash12(vec2 p) {
    uvec2 q = uvec2(ivec2(floor(p)));
    return uintToUnit(pcgHash(q.x + pcgHash(q.y)));
}

vec2 hash22(vec2 p) {
    ivec2 q = ivec2(floor(p));
    return uintToUnit(pcg3d(uvec3(q.x, q.y, 0x2545u))).xy;
}

vec3 hash33(vec3 p) {
    return uintToUnit(pcg3d(uvec3(ivec3(floor(p)))));
}

// ----------------------------------------------------------------------------
// Noise & fBm (PCG-backed value noise & rotated octaves)
// ----------------------------------------------------------------------------
float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = p - i;
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbmMarsh(vec2 p) {
    return 0.54 * valueNoise(p)
         + 0.27 * valueNoise(OCTAVE_ROT * p * 2.03 + vec2(17.0, 5.1))
         + 0.13 * valueNoise(p * 4.19 - vec2(8.0, 3.4))
         + 0.06 * valueNoise(OCTAVE_ROT * p * 8.37 + vec2(2.7, 11.3));
}

float fbmMarsh2(vec2 p) {
    return 0.67 * valueNoise(p)
         + 0.33 * valueNoise(OCTAVE_ROT * p * 2.07 + vec2(13.0, 7.0));
}

float ridgeNoise(vec2 p) {
    return 1.0 - abs(2.0 * fbmMarsh2(p) - 1.0);
}

// ----------------------------------------------------------------------------
// Color Space, Tonemapping & Dithering
// ----------------------------------------------------------------------------
vec3 srgbToLinear(vec3 c) {
    c = max(c, 0.0);
    return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}

vec3 linearToSrgb(vec3 c) {
    c = max(c, 0.0);
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 tonemapAgX(vec3 c) {
    const mat3 inset = mat3(
        0.842479062253094, 0.0423282422610123, 0.0423756549057051,
        0.0784335999999992, 0.878468636469772, 0.0784336,
        0.0792237451477643, 0.0791661274605434, 0.879142973793104
    );
    const mat3 outset = mat3(
        1.19687900512017, -0.0528968517574562, -0.0529716355144438,
        -0.0980208811401368, 1.15190312990417, -0.0980434501171241,
        -0.0990297440797205, -0.0989611768448433, 1.15107367264116
    );
    const float minEv = -12.47393;
    const float maxEv = 4.026069;
    c = inset * max(c, 0.0);
    c = clamp((log2(max(c, 1e-10)) - minEv) / (maxEv - minEv), 0.0, 1.0);
    vec3 x2 = c * c;
    vec3 x4 = x2 * x2;
    c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
    c = outset * c;
    return pow(max(c, 0.0), vec3(2.2));
}

vec3 ditherTPDF(vec2 fragCoord, int frame) {
    vec2 r = hash22(floor(fragCoord) + 7919.0 * float(frame % 1024));
    return vec3((r.x + r.y - 1.0) / 255.0);
}

// ----------------------------------------------------------------------------
// 16-bit Height Texture Sampling (manual bilinear on R=hHi, G=hLo, B=cutMask)
// ----------------------------------------------------------------------------
float decodeHeight16(vec4 texel) {
    return (texel.r * 256.0 + texel.g) / 257.0;
}

vec2 sampleHeightAndCut16(sampler2D heightTex, vec2 uv) {
    ivec2 dim = textureSize(heightTex, 0);
    vec2 fDim = vec2(dim);
    vec2 p = clamp(uv, 0.0, 1.0) * fDim - 0.5;
    vec2 ip = floor(p);
    vec2 f = clamp(p - ip, 0.0, 1.0);
    ivec2 maxC = dim - 1;
    ivec2 c00 = clamp(ivec2(ip), ivec2(0), maxC);
    ivec2 c10 = clamp(ivec2(ip) + ivec2(1, 0), ivec2(0), maxC);
    ivec2 c01 = clamp(ivec2(ip) + ivec2(0, 1), ivec2(0), maxC);
    ivec2 c11 = clamp(ivec2(ip) + ivec2(1, 1), ivec2(0), maxC);

    vec4 s00 = texelFetch(heightTex, c00, 0);
    vec4 s10 = texelFetch(heightTex, c10, 0);
    vec4 s01 = texelFetch(heightTex, c01, 0);
    vec4 s11 = texelFetch(heightTex, c11, 0);

    float h0 = mix(decodeHeight16(s00), decodeHeight16(s10), f.x);
    float h1 = mix(decodeHeight16(s01), decodeHeight16(s11), f.x);
    float h = mix(h0, h1, f.y);

    float m0 = mix(s00.b, s10.b, f.x);
    float m1 = mix(s01.b, s11.b, f.x);
    float cutMask = mix(m0, m1, f.y);

    return vec2(h, cutMask);
}

float sampleHeight16(sampler2D heightTex, vec2 uv) {
    return sampleHeightAndCut16(heightTex, uv).x;
}

// Fast single-tap 16-bit height lookup for shadow/reflection marching (4x faster than bilinear)
float sampleHeight16Fast(sampler2D heightTex, vec2 uv) {
    ivec2 dim = textureSize(heightTex, 0);
    ivec2 c = clamp(ivec2(clamp(uv, 0.0, 1.0) * vec2(dim - 1)), ivec2(0), dim - 1);
    return decodeHeight16(texelFetch(heightTex, c, 0));
}

vec3 computeTerrainNormal(sampler2D heightTex, vec2 uv, float worldSizeM, float heightScaleM) {
    vec2 dim = vec2(textureSize(heightTex, 0));
    vec2 texel = 1.0 / max(dim, vec2(1.0));
    float hL = sampleHeight16(heightTex, uv - vec2(texel.x, 0.0)) * heightScaleM;
    float hR = sampleHeight16(heightTex, uv + vec2(texel.x, 0.0)) * heightScaleM;
    float hD = sampleHeight16(heightTex, uv - vec2(0.0, texel.y)) * heightScaleM;
    float hU = sampleHeight16(heightTex, uv + vec2(0.0, texel.y)) * heightScaleM;
    float spanX = 2.0 * texel.x * worldSizeM;
    float spanZ = 2.0 * texel.y * worldSizeM;
    return safeNormalize(vec3(-(hR - hL) / max(spanX, 1e-4), 1.0, -(hU - hD) / max(spanZ, 1e-4)));
}

// ----------------------------------------------------------------------------
// Physical Rayleigh + Mie Sky, Sun Disc, & Coastal Clouds
// Adapted from shader-art-coding/atmosphere.glsl & glsl-studies/08_tidal_marsh.glsl
// ----------------------------------------------------------------------------
float phaseRayleigh(float mu) {
    return 3.0 / (16.0 * PI) * (1.0 + mu * mu);
}

float phaseCornetteShanks(float mu, float g) {
    float g2 = g * g;
    return 3.0 / (8.0 * PI) * (1.0 - g2) * (1.0 + mu * mu)
         / ((2.0 + g2) * safePow(max(1.0 + g2 - 2.0 * g * mu, 1e-5), 1.5));
}

vec3 sunTransmittance(vec3 sunDir) {
    // Analytic single-scattering optical depth through Rayleigh + Mie + Ozone for sun elevation
    float sinEl = max(sunDir.y, 0.015);
    float airMass = 1.0 / (sinEl + 0.15 * safePow(max(sunDir.y * 57.2958 + 3.885, 0.1), -1.253));
    const vec3 rayleigh = vec3(5.802, 13.558, 33.1) * 1e-3;
    const float mie = 3.996e-3;
    const vec3 ozone = vec3(0.650, 1.881, 0.085) * 1e-3;
    vec3 optDepth = (rayleigh * 8.0 + mie * 1.4 + ozone * 12.0) * airMass * 0.45;
    return exp(-optDepth);
}

vec3 sunColorLinear(vec3 sunDir) {
    vec3 T = sunTransmittance(sunDir);
    return T * 3.1;
}

vec3 sunDisk(vec3 rd, vec3 sunDir, float angularRadius, float pixelAngle) {
    float ang = acos(clamp(dot(rd, sunDir), -1.0, 1.0));
    float edge = 1.0 - smoothstep(angularRadius - pixelAngle, angularRadius + pixelAngle, ang);
    float r = clamp(ang / max(angularRadius, 1e-5), 0.0, 1.0);
    float muLimb = sqrt(max(1.0 - r * r, 0.0));
    vec3 limb = pow(max(vec3(muLimb), 1e-4), vec3(0.397, 0.503, 0.652));
    return edge * limb;
}

vec3 physicalSky(vec3 rd, vec3 sunDir, float time, bool withClouds) {
    vec3 d = safeNormalize(rd);
    vec3 sDir = safeNormalize(sunDir);
    float y = max(0.002, d.y);
    float mu = dot(d, sDir);
    float s = max(mu, 0.0);

    float sunElev = saturate(sDir.y * 1.8);
    vec3 sunT = sunTransmittance(sDir);

    // Rayleigh zenith & Mie-warmed coastal horizon
    vec3 zenithBase = mix(vec3(0.05, 0.12, 0.28), vec3(0.11, 0.28, 0.58), sunElev);
    vec3 coolHorizon = mix(vec3(0.38, 0.48, 0.60), vec3(0.56, 0.70, 0.84), sunElev);
    vec3 warmHorizon = sunT * vec3(1.15, 0.78, 0.48) + vec3(0.22, 0.16, 0.12);
    vec3 horizon = mix(coolHorizon, warmHorizon, safePow(s, 2.2) * (1.0 - 0.35 * sunElev));

    float pR = phaseRayleigh(mu);
    float pM = phaseCornetteShanks(mu, 0.76);
    vec3 col = mix(horizon, zenithBase * (0.75 + 0.5 * pR), safePow(saturate(y), 0.46));

    // Mie forward halo around sun
    col += sunT * vec3(0.45, 0.32, 0.18) * min(pM * 0.65, 2.8) * (1.0 - 0.5 * saturate(y));
    float sunAngle2 = max(0.0, 2.0 * (1.0 - mu));
    col += sunT * (0.92 * exp(-sunAngle2 / 0.00032) + 0.34 * exp(-sunAngle2 / 0.0032));

    // Coastal North Atlantic stratocumulus wisps
    if (withClouds && d.y > 0.004) {
        vec2 q = d.xz / (y + 0.065);
        q = OCTAVE_ROT * q * vec2(0.68, 1.32) + vec2(time * 0.008 + 18.0, time * 0.003 + 9.0);
        float cloud = 0.66 * fbmMarsh(q * 0.62) + 0.24 * fbmMarsh(q * 2.35 + vec2(4.2, 1.7)) + 0.10 * valueNoise(q * 7.5);
        float vapor = band(0.47, 0.72, cloud) * band(0.008, 0.18, y);
        vec3 cDark = mix(vec3(0.28, 0.34, 0.44), vec3(0.58, 0.50, 0.44), safePow(s, 2.0));
        vec3 cLit = mix(vec3(0.85, 0.90, 0.96), sunT * 1.45, 0.65);
        vec3 cloudCol = mix(cDark, cLit, band(0.45, 0.72, cloud) * (0.45 + 0.55 * s));
        col = mix(col, cloudCol, vapor * 0.78);
    }

    // Below-horizon reflection fallback
    if (d.y < 0.0) {
        vec3 groundFade = mix(horizon * 0.72, vec3(0.06, 0.08, 0.07), saturate(-d.y * 4.0));
        col = mix(col, groundFade, saturate(-d.y * 12.0));
    }

    return max(col, 0.0);
}

vec3 aerialPerspective(vec3 col, vec3 rd, float distM, vec3 sunDir, float time) {
    // A low salt-air layer adds extinction to long, near-horizontal sight lines.
    float dEff = max(distM - 65.0, 0.0);
    float lowLayer = exp(-max(0.0, rd.y) * dEff / 90.0);
    float haze = 1.0 - exp(-dEff * (0.00017 + 0.00016 * lowLayer * smoothstep(350.0, 2300.0, dEff)));
    vec3 fogCol = physicalSky(safeNormalize(vec3(rd.x, max(rd.y, 0.035), rd.z)), sunDir, time, false) * 0.88;
    return mix(col, fogCol, saturate(haze));
}

// ----------------------------------------------------------------------------
// Water Dispersion, Analytic Waves, Fresnel & Beer-Lambert
// Adapted from shader-art-coding/glsl/water.glsl
// ----------------------------------------------------------------------------
// Long crests over a shallow tidal beach. The phase gradient increases in
// shoal water, so fronts shorten and slow as they run onto the bank.
float bankSwash(vec2 p, float meanDepth, float t, float wind) {
    float travel = sqrt(max(meanDepth + 0.36, 0.045));
    float bend = 0.6 * sin(dot(p, vec2(0.062, -0.106))) + 0.33 * sin(dot(p, vec2(0.21, 0.08)));
    float a = 1.52 * t + dot(p, vec2(0.24, 0.14)) + 1.85 * travel + bend;
    float b = 1.02 * t + dot(p, vec2(-0.16, 0.20)) + 1.38 * travel - 0.6 * bend;
    float group = 0.8 + 0.2 * sin(0.45 * t + dot(p, vec2(0.032, -0.038)));
    float amplitude = mix(0.38, 1.0, clamp(wind, 0.0, 1.0)) * group;
    return (0.084 * sin(a) + 0.037 * sin(b) + 0.011 * sin(2.0 * a - 0.65))
         * amplitude * (1.0 - smoothstep(0.45, 2.0, meanDepth));
}

float waterDispersion(float k, float depth, float gravity) {
    k = max(k, 0.0);
    float e = exp(-2.0 * k * max(depth, 0.0));
    return sqrt(max(gravity, 0.0) * k * (1.0 - e) / max(1.0 + e, 1e-6));
}

vec4 waterWaveD(vec2 xz, float time, vec2 direction, float wavelength, float amplitude, float depth, float footprint) {
    vec2 dir = safeNormalize2(direction);
    float lengthM = max(wavelength, 0.0001);
    float k = TAU / lengthM;
    float keep = smoothstep(2.0, 6.0, lengthM / max(footprint, 1e-5));
    float phase = k * dot(dir, xz) - waterDispersion(k, depth, 9.81) * time;
    float h = amplitude * keep * sin(phase);
    return vec4(h, amplitude * keep * k * cos(phase) * dir, -k * k * h);
}

float fresnelDielectric(float cosIncident, float etaIncident, float etaTransmitted) {
    float ci = clamp(abs(cosIncident), 0.0, 1.0);
    float ei = max(etaIncident, 1e-5);
    float et = max(etaTransmitted, 1e-5);
    if (abs(ei - et) < 1e-6) return 0.0;
    float sinT2 = (ei * ei) / (et * et) * max(0.0, 1.0 - ci * ci);
    if (sinT2 >= 1.0) return 1.0;
    float ct = sqrt(max(0.0, 1.0 - sinT2));
    float rs = (ei * ci - et * ct) / max(ei * ci + et * ct, 1e-6);
    float rp = (et * ci - ei * ct) / max(et * ci + ei * ct, 1e-6);
    return clamp(0.5 * (rs * rs + rp * rp), 0.0, 1.0);
}

vec3 fresnelSchlick(float u, vec3 f0) {
    float m = clamp(1.0 - u, 0.0, 1.0);
    float m2 = m * m;
    return f0 + (1.0 - f0) * (m2 * m2 * m);
}

vec3 beerTransmittance(vec3 extinction, float pathLength) {
    return exp(-max(extinction, vec3(0.0)) * max(pathLength, 0.0));
}

vec2 shorelineWaveMask(float shoreDist, float waterDepth, float time, float wavelength, float footprint) {
    if (waterDepth <= 0.0) return vec2(0.0);
    float wl = max(wavelength, 0.05);
    float dist = max(shoreDist, 0.0);
    float keep = smoothstep(2.0, 6.0, wl / max(footprint, 1e-5));
    float shoreBand = exp(-dist / (2.5 * wl)) * smoothstep(0.0, 0.06, waterDepth);
    float phase = TAU * dist / wl + time * waterDispersion(TAU / wl, max(waterDepth, 0.05), 9.81);
    float ripple = 0.018 * shoreBand * keep * sin(phase);
    float crest = smoothstep(0.25, 0.92, 0.5 + 0.5 * sin(phase));
    float shallow = 1.0 - smoothstep(0.02, 0.34, waterDepth);
    float foam = clamp(shoreBand * (0.45 * shallow + 0.55 * crest * keep * exp(-dist / (1.4 * wl))), 0.0, 1.0);
    return vec2(ripple, foam);
}

// ----------------------------------------------------------------------------
// Foliage Spring-Harmonic Wind Gust (foliage.glsl & 33_wet_slate_reed_bank.glsl)
// ----------------------------------------------------------------------------
float foliageSpringHarmonic(float phase, float n) {
    float ratio = n / 3.35;
    float realPart = 1.0 - ratio * ratio;
    float loss = 2.0 * 0.24 * ratio;
    return (realPart * cos(n * phase) + loss * sin(n * phase))
         / max(realPart * realPart + loss * loss, 1e-5);
}

vec3 foliageWindGust(float seconds, float period, float intensity, float flutterPhase) {
    float strength = clamp(intensity, 0.0, 1.0);
    if (strength <= 0.0 || period <= 0.0) return vec3(0.0);
    float phase = TAU * (mod(seconds, period) / period);
    float gust = 0.5 - 0.5 * cos(phase);
    gust *= gust;
    gust *= gust;
    float bend = (35.0 - 56.0 * foliageSpringHarmonic(phase, 1.0)
                + 28.0 * foliageSpringHarmonic(phase, 2.0)
                - 8.0 * foliageSpringHarmonic(phase, 3.0)
                + foliageSpringHarmonic(phase, 4.0)) / 128.0;
    float load = strength * gust;
    float flutter = smoothstep(0.18, 0.76, load + 0.22 * strength);
    return vec3(strength * (0.18 + 0.92 * bend),
                0.16 * load + 0.43 * flutter * sin(8.0 * phase + flutterPhase - 0.55),
                flutter * sin(8.0 * phase + flutterPhase - 1.18));
}

// ----------------------------------------------------------------------------
// Adapted GLSL-Studies Geomorphology & Material Helpers
// (08_tidal_marsh, 33_wet_slate_reed_bank, 35_marsh_creek_fork, 36_marsh_blocked_levee)
// ----------------------------------------------------------------------------

// From 33_wet_slate_reed_bank.glsl: flat-topped tilted angular cleaved slate slabs (PCG-hashed)
float slateSlabs(vec2 p, float scale) {
    vec2 g = OCTAVE_ROT * p / max(scale, 1e-4);
    vec2 id = floor(g);
    vec2 f = g - id;
    float d1 = 8.0, d2 = 8.0, h = 0.0;
    vec2 bestR = vec2(0.0), bestId = id;
    for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
            vec2 o = vec2(float(i), float(j));
            vec2 cid = id + o;
            vec2 r = o + 0.18 + 0.64 * hash22(cid) - f;
            float d = dot(r, r);
            if (d < d1) {
                d2 = d1;
                d1 = d;
                bestR = r;
                bestId = cid;
                h = hash12(cid + vec2(7.0, 3.0));
            } else if (d < d2) {
                d2 = d;
            }
        }
    }
    float edge = sqrt(max(d2, 0.0)) - sqrt(max(d1, 0.0));
    vec2 tilt = (hash22(bestId + vec2(19.0, 1.0)) - 0.5) * 0.24 + vec2(0.14, -0.07);
    float planeH = (0.22 + 0.78 * h) + dot(-bestR, tilt);
    float jointBevel = clamp(edge * 4.8, 0.0, 1.0);
    return planeH * (0.76 + 0.24 * jointBevel);
}

// From 35_marsh_creek_fork.glsl: organic non-periodic intertidal mud runnels & desiccation cracks
// (uses multi-angle warped fBm/ridgeNoise rather than periodic sine stripes)
float microMudHeight(vec2 q, float wetness) {
    vec2 w = vec2(fbmMarsh2(q * 0.28 + vec2(2.1, 7.3)), fbmMarsh2(q * 0.28 + vec2(9.4, 3.8)));
    vec2 p = q + 1.35 * (w - 0.5);
    float silt = (fbmMarsh2(p * 1.15) - 0.5) * 0.65;
    float runnel = (ridgeNoise(p * vec2(1.45, 1.85) + vec2(4.0, 2.0)) - 0.5) * 0.55;
    float dryMask = 1.0 - smoothstep(0.20, 0.60, wetness);
    float desic = (ridgeNoise(q * 3.6 + vec2(1.3, 6.7)) - 0.62) * dryMask * 0.38;
    return silt + runnel + desic;
}

// From 36_marsh_blocked_levee.glsl: levee shell-grit, rain-wash rills & riprap toe relief
float microLeveeHeight(vec2 q, float leveeMask) {
    float gravel = (valueNoise(q * 14.0) * 0.55 + valueNoise(OCTAVE_ROT * q * 28.0 + 4.0) * 0.45 - 0.5) * 0.65;
    float rills = (ridgeNoise(vec2(q.x * 2.4 + 0.4 * fbmMarsh2(q * 0.9), q.y * 0.65)) - 0.5) * 0.85;
    float cobbles = (ridgeNoise(q * 3.4 + vec2(2.0, 5.0)) - 0.5) * 0.72;
    return mix(rills * 0.5 + cobbles * 0.5, gravel, smoothstep(0.45, 0.88, leveeMask));
}

// From 08_tidal_marsh.glsl & 35_marsh_creek_fork.glsl: Spartina tuft blade contrast
float swardBlades(vec2 q, float footprint) {
    float clump = fbmMarsh(q * 1.4);
    float fineFade = 1.0 - band(0.02, 0.28, footprint);
    vec2 b1 = vec2(q.x + 0.38 * q.y, q.y - 0.18 * q.x) * vec2(20.0, 7.5);
    vec2 b2 = (OCTAVE_ROT * q) * vec2(14.0, 18.0);
    float tuft = (valueNoise(b1 + 2.4 * clump) - 0.5) * 0.55 + (valueNoise(b2 + 1.8 * clump) - 0.5) * 0.45;
    return tuft * (0.45 + 0.9 * clump) * fineFade;
}

// Close-range matted fallen straw thatch & dead marsh litter (crisp multi-angle blades)
float litterThatch(vec2 q, float footprint) {
    float fade = 1.0 - band(0.015, 0.16, footprint);
    if (fade <= 0.001) return 0.0;
    vec2 p1 = vec2(q.x * 22.0 + q.y * 8.5, -q.x * 1.4 + q.y * 3.8);
    vec2 p2 = vec2(q.x * 7.2 - q.y * 21.0, q.x * 4.2 + q.y * 1.9);
    vec2 p3 = (OCTAVE_ROT * q) * vec2(29.0, 5.4);
    float s1 = smoothstep(0.56, 0.84, valueNoise(p1));
    float s2 = smoothstep(0.58, 0.86, valueNoise(p2 + vec2(13.7, 5.2)));
    float s3 = smoothstep(0.60, 0.88, valueNoise(p3 + vec2(4.1, 19.3)));
    return saturate(s1 * 0.44 + s2 * 0.40 + s3 * 0.36) * fade;
}
`,Ue=`#version 300 es
// Credits: https://github.com/gokayfem/shader-skills (atmosphere.glsl), https://github.com/gokayfem/glsl-studies (08_tidal_marsh.glsl)
precision highp float;
precision highp int;

layout(location = 0) in vec2 aPos;

uniform mat4 uInvViewProj;

out vec3 vRayDir;
out vec2 vFragUV;

void main() {
    // Fullscreen triangle/quad at far plane (z = 1.0 in NDC)
    vec4 nearPt = uInvViewProj * vec4(aPos, -1.0, 1.0);
    vec4 farPt  = uInvViewProj * vec4(aPos,  1.0, 1.0);
    vec3 pNear = nearPt.xyz / max(abs(nearPt.w), 1e-6) * sign(nearPt.w);
    vec3 pFar  = farPt.xyz / max(abs(farPt.w), 1e-6) * sign(farPt.w);
    vRayDir = pFar - pNear;
    vFragUV = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.99999, 1.0);
}
`,Le=`#version 300 es
// Credits: https://github.com/gokayfem/shader-skills (atmosphere.glsl, tonemap.glsl, post.glsl),
//          https://github.com/gokayfem/glsl-studies/blob/main/terrain/lib/08_tidal_marsh.glsl
precision highp float;
precision highp int;

//#include "common.glsl"

in vec3 vRayDir;
in vec2 vFragUV;

uniform vec3 uSunDir;
uniform float uTime;
uniform float uExposure;
uniform int uFrame;
uniform int uDebugMode;
uniform vec2 uResolution;
uniform vec3 uCameraPos;
uniform float uWorldSize;
uniform float uHeightScale;
uniform float uTideLevel;
uniform sampler2D uAerialTex;
uniform sampler2D uHeightTex;
uniform sampler2D uHydroTex;
uniform sampler2D uHabitatTex;

//#include "marsh-horizon.glsl"

out vec4 fragColor;

void main() {
    vec3 rd = safeNormalize(vRayDir);
    vec3 sunDir = safeNormalize(uSunDir);

    vec3 col;
    if (uDebugMode == 1 || uDebugMode == 2 || uDebugMode == 3 || uDebugMode == 4 || uDebugMode == 5) {
        // Clean neutral gradient backdrop for diagnostic views
        float g = mix(0.24, 0.08, saturate(max(rd.y, 0.0) * 1.4));
        col = vec3(g);
    } else if (uDebugMode == 7) {
        // Lighting debug mode: neutral sky hemisphere gradient
        col = mix(vec3(0.26, 0.30, 0.36), vec3(0.10, 0.16, 0.28), saturate(max(rd.y, 0.0) * 1.2));
    } else {
        col = physicalSky(rd, sunDir, uTime, true);
        float pixelAngle = max(length(dFdx(rd)), length(dFdy(rd)));
        vec3 disc = sunDisk(rd, sunDir, 0.0047, pixelAngle);
        col += sunColorLinear(sunDir) * disc * 6.5;
        if (uDebugMode == 0) col = marshHorizon(col, rd, sunDir);
        col *= uExposure;
        col = tonemapAgX(col);
    }

    col = linearToSrgb(clamp(col, 0.0, 1.0));
    col += ditherTPDF(gl_FragCoord.xy, uFrame);
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`,Ve=`// Extend the photographed marsh past the editable square. Edge features cross the
// join in world space; the distant tidal flats and wooded bluffs are procedural.
vec2 outerMarshUV(vec2 xz) {
    vec2 uv = xz / uWorldSize + 0.5;
    float outside = max(max(abs(uv.x - 0.5), abs(uv.y - 0.5)) - 0.5, 0.0);
    float warp = smoothstep(0.0, 0.5, outside);
    vec2 meander = vec2(fbmMarsh2(uv * 1.24 + 8.3), fbmMarsh2(uv * 1.41 - 3.7)) - 0.5;
    uv += warp * (0.48 * meander + vec2(0.16 * sin(3.4 * uv.y + 1.3 * uv.x),
                                        0.14 * sin(3.2 * uv.x - 1.4 * uv.y)));
    return 1.0 - abs(mod(uv, 2.0) - 1.0);
}

// Rolling pasture gradually rises beyond the saltmarsh. Trace the same height
// field from every camera position so the silhouettes overlap and recede in 3D.
float hinterlandHeight(vec2 p) {
    float inland = length(p);
    float rise = smoothstep(570.0, 1450.0, inland);
    float farRise = smoothstep(1250.0, 3200.0, inland);
    float broad = valueNoise(p * 0.00092 + 17.3);
    float folds = valueNoise(p * 0.0029 - 3.1);
    float canopy = smoothstep(0.46, 0.70, valueNoise(p * 0.0095));
    vec2 ridgeUV = vec2(dot(p, vec2(0.00081, 0.00054)), dot(p, vec2(-0.00023, 0.00036)));
    float spurs = 1.0 - abs(2.0 * valueNoise(ridgeUV + folds * 0.48) - 1.0);
    float woodedEdge = canopy * (0.45 + 0.55 * valueNoise(p * 0.062));
    float coastalRise = smoothstep(650.0, 1070.0, inland) * (1.0 - smoothstep(1120.0, 1670.0, inland));
    float distantRise = smoothstep(2150.0, 3850.0, inland);
    return uTideLevel * uHeightScale + coastalRise * (8.0 + 19.0 * folds + 6.0 * woodedEdge)
           + rise * ((22.0 + 116.0 * farRise) * broad * broad + 27.0 * folds + 10.0 * woodedEdge)
           + (43.0 * farRise + 65.0 * distantRise) * spurs * spurs;
}

vec3 bluffs(vec3 sky, vec3 rd, vec3 sunDir) {
    vec2 dir = safeNormalize2(rd.xz);
    float slope = rd.y / max(length(rd.xz), 0.001);
    float halfPixel = 0.58 / max(uResolution.y, 1.0);
    float previous = 380.0;
    float t = previous;
    float clearance = 1.0;
    float bestAngle = 10.0;
    float bestDist = t;
    for (int i = 0; i < 29; ++i) {
        vec2 p = uCameraPos.xz + t * dir;
        clearance = (uCameraPos.y - hinterlandHeight(p)) / t + slope;
        if (clearance < bestAngle) { bestAngle = clearance; bestDist = t; }
        if (clearance <= 0.0) break;
        previous = t;
        t = t * 1.102 + 12.0;
    }
    if (bestAngle >= halfPixel) return sky;
    if (clearance <= 0.0) {
        for (int i = 0; i < 5; ++i) {
            float mid = 0.5 * (previous + t);
            float h = hinterlandHeight(uCameraPos.xz + mid * dir);
            if (uCameraPos.y + slope * mid > h) previous = mid;
            else t = mid;
        }
        bestDist = t;
    }

    vec2 p = uCameraPos.xz + dir * bestDist;
    float span = max(4.0, bestDist / uResolution.y * 1.8);
    float h = hinterlandHeight(p);
    vec3 normal = normalize(vec3(h - hinterlandHeight(p + vec2(span, 0.0)), span,
                                 h - hinterlandHeight(p + vec2(0.0, span))));
    float wood = smoothstep(0.45, 0.70, valueNoise(p * 0.0095));
    float pasture = valueNoise(p * 0.013) * 0.65 + valueNoise(p * 0.036) * 0.35;
    vec3 field = mix(vec3(0.10, 0.113, 0.057), vec3(0.20, 0.16, 0.083), pasture);
    vec3 woodland = mix(vec3(0.034, 0.054, 0.041), vec3(0.083, 0.097, 0.053), pasture);
    vec3 col = mix(field, woodland, wood) * (vec3(0.34, 0.41, 0.48)
             + sunColorLinear(sunDir) * max(0.0, dot(normal, sunDir)));
    col = aerialPerspective(col, rd, bestDist, sunDir, uTime);
    return mix(col, sky, smoothstep(0.0, halfPixel, bestAngle));
}

vec3 marshHorizon(vec3 sky, vec3 rd, vec3 sunDir) {
    if (rd.y > 0.12) return sky;
    if (rd.y >= -0.001) return bluffs(sky, rd, sunDir);

    float highWater = uTideLevel * uHeightScale;
    float distanceAlongRay = (uCameraPos.y - highWater) / -rd.y;
    // Refine the ray intersection at the edge where an oblique view can see
    // several metres of relief above the tide. Distant relief merges into haze.
    for (int i = 0; i < 3; ++i) {
        vec2 xz = uCameraPos.xz + rd.xz * distanceAlongRay;
        float elevation = sampleHeight16(uHeightTex, outerMarshUV(xz)) * uHeightScale;
        distanceAlongRay = max(1.0, (uCameraPos.y - max(highWater, elevation)) / -rd.y);
    }
    vec2 xz = uCameraPos.xz + rd.xz * distanceAlongRay;
    float dist = distance(uCameraPos.xz, xz);
    vec2 uv = outerMarshUV(xz);
    float lod = max(0.0, log2(max(1.0, distanceAlongRay * 2048.0 /
                      (max(1.0, uResolution.y) * uWorldSize))));
    vec3 ortho = srgbToLinear(textureLod(uAerialTex, uv, lod).rgb);
    float variation = valueNoise(xz * 0.014) + 0.44 * valueNoise(xz * 0.047);
    vec3 habitat = textureLod(uHabitatTex, uv, 0.0).rgb;
    vec3 hydro = textureLod(uHydroTex, uv, 0.0).rgb;
    vec3 silt = vec3(0.105, 0.087, 0.066);
    vec3 grass = vec3(0.22, 0.17, 0.068);
    vec3 cover = mix(silt, grass, max(habitat.r, habitat.g)) * (0.68 + variation * 0.52);
    vec3 dry = mix(ortho, cover, 0.27);
    dry *= mix(1.0, 0.60, hydro.g * (1.0 - 0.58 * habitat.r));
    float relief = sampleHeight16(uHeightTex, uv);
    float water = smoothstep(0.20, 0.78, hydro.b)
                * (1.0 - smoothstep(uTideLevel, uTideLevel + 0.025, relief));
    vec3 normal = computeTerrainNormal(uHeightTex, uv, uWorldSize, uHeightScale);
    vec3 irradiance = sunColorLinear(sunDir) * max(dot(normal, sunDir), 0.0)
                    + vec3(0.34, 0.40, 0.48) * mix(0.42, 1.0, habitat.b);
    vec3 reflected = physicalSky(reflect(rd, vec3(0, 1, 0)), sunDir, uTime, false);
    vec3 estuary = mix(vec3(0.035, 0.061, 0.056), reflected, 0.12 + 0.40 * pow(1.0 + rd.y, 5.0));
    vec3 land = aerialPerspective(mix(dry * irradiance, estuary, water), rd, dist, sunDir, uTime);
    float horizonBlend = smoothstep(575.0, 1220.0, dist);
    if (horizonBlend <= 0.0) return land;
    return mix(land, bluffs(sky, rd, sunDir), horizonBlend);
}
`,Be=`// Broken grass culms, shell fragments and burrows have a directional edge and
// a contact shadow. Coordinates stay attached to the terrain as the tide moves.
uniform sampler2D uStrandTex;

vec3 strandedMaterial(vec3 substrate, vec2 p, float footprint, vec2 dpdx, vec2 dpdy, float vegetation,
                      float wetness, float elevation, float slope, vec2 sunXZ) {
    float lod = 1.0 - smoothstep(0.03, 0.22, footprint);
    if (lod <= 0.0) return substrate;
    float sward = clamp(max(vegetation, smoothstep(0.28, 0.45, elevation)), 0.0, 1.0);
    float mat = valueNoise(p * 0.96 + vec2(33.1, 1.0));
    float pockets = valueNoise(p * 3.1 + 7.4);
    // One square metre of bank material supplies details below the ortho map's
    // resolution. Switch between rotated samples in irregular overlapping patches.
    vec2 uv = p * 0.82;
    vec3 a = textureGrad(uStrandTex,uv,dpdx*0.82,dpdy*0.82).rgb;
    vec3 b = textureGrad(uStrandTex,OCTAVE_ROT*uv*0.83+0.37,
                         OCTAVE_ROT*dpdx*0.681,OCTAVE_ROT*dpdy*0.681).rgb;
    vec3 cover = srgbToLinear(mix(a,b,smoothstep(0.37,0.65,mat)));
    float relief = dot(cover,vec3(0.213,0.715,0.072));
    float exposed = smoothstep(0.12,0.26,elevation) * (1.0-smoothstep(0.4,0.79,slope));
    vec3 tinted = substrate * clamp(pow(max(0.018,relief)/0.12,0.74),0.22,3.0);
    vec3 color = mix(tinted,cover,0.48 * exposed + 0.14) * (0.92 + 0.12 * pockets);
    float angle = (mat - 0.5) * 2.3 + 0.33;
    vec2 flow = vec2(cos(angle), sin(angle));
    vec2 across = vec2(-flow.y, flow.x);
    // Each grid layer has a fixed world-space rotation. The current direction
    // changes individual stems without stretching cells around patch boundaries.
    for (int layer = 0; layer < 3; ++layer) {
        float scale = 2.9 + 2.0 * float(layer);
        vec2 grid = (OCTAVE_ROT * p + vec2(17.31, 3.79) * float(layer)) * scale;
        vec2 id = floor(grid);
        vec3 seed = hash33(vec3(id, 11.0 + float(layer)));
        vec2 local = (fract(grid) - (0.28 + 0.44 * seed.xy)) / scale;
        local = transpose(OCTAVE_ROT) * local;
        float jitter = (seed.z - 0.5) * (1.8 + mat);
        vec2 axis = flow * cos(jitter) + across * sin(jitter);
        vec2 side = vec2(-axis.y, axis.x);
        float lengthHalf = (0.14 + seed.x * 0.23) / scale;
        float t = dot(local, axis) / lengthHalf;
        float arc = 0.009 * (seed.y - 0.5) * (1.0 - min(t*t, 1.0));
        float crossStem = dot(local, side) - arc;
        float width = (0.003 + 0.004 * seed.y) * (0.7 + 0.3 * (1.0 - min(t*t,1.0)));
        float aa = max(0.0012, footprint * 0.58);
        float tip = 1.0 - smoothstep(0.87, 1.0, abs(t));
        float shadow = (1.0 - smoothstep(width, width + aa + 0.006, abs(crossStem + 0.008*dot(sunXZ,side)))) * tip;
        float lo = mix(0.72, 0.20, sward) - 0.18 * mat;
        float density = smoothstep(lo, lo + 0.20, seed.y);
        float stem = (1.0 - smoothstep(max(0.0, width-aa), width+aa, abs(crossStem))) * tip * density * 0.37;
        vec3 straw = mix(vec3(0.125,0.082,0.041), vec3(0.39,0.31,0.16), seed.x);
        straw *= (1.0 - wetness * 0.42) * (0.83 + 0.23 * smoothstep(-width,width,crossStem));
        color = mix(color * (1.0 - density * shadow * 0.30), straw, stem);
    }
    // Small dark burrow mouths and curved, off-white bivalve chips on bare mud.
    vec2 cell = p * 3.7 + vec2(6.1, 11.3);
    vec3 seed = hash33(vec3(floor(cell), 47.0));
    vec2 d = (fract(cell) - (0.20 + 0.60 * seed.xy)) / 3.7;
    float bearing = seed.z * TAU;
    d = mat2(cos(bearing),sin(bearing),-sin(bearing),cos(bearing)) * d;
    float radius = length(d * vec2(0.86,1.3));
    float aa = max(footprint*0.64,0.001);
    float size = 0.009 + 0.017 * seed.x;
    float disc = 1.0 - smoothstep(size-aa, size+aa, radius);
    float openMud = (1.0 - 0.80*sward) * (1.0 - smoothstep(0.35,0.76,slope));
    if (seed.z > 0.69) {
        float crescent = smoothstep(size*0.62-aa,size*0.86+aa,length((d-vec2(0.004,0.008))*vec2(1.0,1.35)));
        color = mix(color, vec3(0.36,0.31,0.23) * (0.62+0.38*seed.x), disc*crescent*openMud*0.72);
    } else if (seed.z < 0.17) {
        color *= 1.0 - disc * openMud * 0.74;
    }
    return mix(substrate,color,lod);
}
`,Ie=`#version 300 es
precision highp float;
precision highp int;
//#include "common.glsl"
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec4 aGrain;
layout(location=3) in float aCap;
layout(location=4) in vec3 aAnchor;
uniform mat4 uViewProj;
uniform sampler2D uHeightTex;
uniform float uHeightScale;
out vec3 vWoodPos;
out vec3 vWoodNormal;
out vec4 vGrain;
out float vCap;
void main() {
    float dy = (sampleHeight16(uHeightTex, aAnchor.xy) - aAnchor.z) * uHeightScale;
    vWoodPos = aPosition + vec3(0.0, dy, 0.0);
    vWoodNormal = aNormal;
    vGrain = aGrain;
    vCap = aCap;
    gl_Position = uViewProj * vec4(vWoodPos, 1.0);
}
`,qe=`#version 300 es
precision highp float;
precision highp int;
//#include "common.glsl"
in vec3 vWoodPos;
in vec3 vWoodNormal;
in vec4 vGrain; // arc length in metres, angle, radius in metres, seed
in float vCap;
uniform vec3 uSunDir, uCameraPos;
uniform float uExposure, uWorldSize, uHeightScale, uTideLevel;
uniform sampler2D uHydroTex;
out vec4 fragColor;

void main() {
    vec3 n = safeNormalize(vWoodNormal);
    float seed = vGrain.w, s = vGrain.x, a = vGrain.y;
    // Runout and split fibres meander along the branch. Use a periodic domain
    // around each limb to avoid a longitudinal UV seam on stripped wood.
    vec2 around = vec2(cos(a), sin(a));
    float drift = valueNoise(around * 2.3 + vec2(0.64 * s,seed)) * 4.5;
    float line = 28.0 * a + drift + 1.2*sin(2.3 * s + seed + a);
    float fine = 101.0 * a + 3.0 * drift + 2.3 * sin(s * 3.0 + seed);
    float grooves = smoothstep(0.48,0.98,cos(line)) / (1.0 + fwidth(line)*0.65);
    float fibres = sin(fine) / (1.0 + 1.2*fwidth(fine));
    float weathering = valueNoise(s*1.4 + around*2.7 + seed);
    float split = grooves * smoothstep(0.23,0.75,weathering);
    float silver = smoothstep(0.06,0.82,0.55*n.y+0.55*weathering+0.10);
    vec2 longGrain = vec2(s * 2.7 + around.y * 1.8, 20.0 * around.x + 14.0 * around.y);
    float fissure = fbmMarsh(longGrain + 0.74 * sin(s * 1.35 + seed));
    float bark = smoothstep(0.43, 0.70, valueNoise(vec2(s * 2.4, 3.0 * around.y + seed))
                           + (0.4 - n.y) * 0.15);
    vec3 wood = mix(vec3(0.074,0.045,0.028),vec3(0.31,0.252,0.188),silver);
    wood = mix(wood,vec3(0.095,0.066,0.045) * (0.48 + 1.25 * fissure),bark * 0.76);
    wood *= (0.63 + 0.70 * fissure) * (1.0 - 0.68 * split + 0.075 * fibres);
    float rings = 0.5 + 0.5*sin(vGrain.z*425.0 + 3.2*around.x);
    wood = mix(wood,vec3(0.19,0.119,0.064)*(0.64 + rings*0.40),vCap);
    vec2 uv = vWoodPos.xz / uWorldSize + .5;
    float wet = texture(uHydroTex,uv).g * (1.0 - smoothstep(-0.10,0.42,vWoodPos.y-uTideLevel*uHeightScale));
    wood *= mix(vec3(1.0),vec3(0.43,0.46,0.49),wet);
    vec3 v = safeNormalize(uCameraPos-vWoodPos);
    float key = max(0.0,dot(n,uSunDir));
    float sky = 0.20 + 0.80*smoothstep(-0.95,0.82,n.y);
    vec3 col = wood*(vec3(0.32,0.38,0.41)*sky + sunColorLinear(uSunDir)*key);
    vec3 halfVector=safeNormalize(v+uSunDir);
    col+=sunColorLinear(uSunDir)*wet*0.15*pow(max(dot(halfVector,n),0.0),46.0);
    col=aerialPerspective(col,-v,length(uCameraPos-vWoodPos),uSunDir,0.0);
    fragColor=vec4(linearToSrgb(tonemapAgX(col*uExposure)),1.0);
}
`,Xe=`#version 300 es
// Credits: https://github.com/gokayfem/shader-skills, https://github.com/gokayfem/glsl-studies
precision highp float;
precision highp int;

//#include "common.glsl"

layout(location = 0) in vec2 aUV;

uniform sampler2D uHeightTex;
uniform sampler2D uHydroTex;
uniform sampler2D uHabitatTex;
uniform float uWorldSize;
uniform float uHeightScale;
uniform float uTideLevel;
uniform vec3 uCameraPos;
uniform mat4 uViewProj;

out vec2 vUV;
out vec3 vWorldPos;
out vec3 vNormal;
out float vHeightNorm;
out float vCutMask;

void main() {
    vec2 hc = sampleHeightAndCut16(uHeightTex, aUV);
    float hNorm = hc.x;
    float cutMask = hc.y;

    vec2 xz = (aUV - 0.5) * uWorldSize;
    float baseY = hNorm * uHeightScale;
    float camDist = length(vec3(xz.x, baseY, xz.y) - uCameraPos);
    float nearFade = 1.0 - smoothstep(18.0, 75.0, camDist);

    vec4 hydro = texture(uHydroTex, aUV);
    vec4 hab = texture(uHabitatTex, aUV);
    float conn = hydro.b;
    float wetness = hydro.g;
    float reedMask = hab.r;
    float leveeMask = hab.g;

    // Subtle close-range geometric micro-relief (bank tussocks & mud rills)
    // damped cleanly underwater and at distance
    float aboveWater = smoothstep(uTideLevel - 0.02, uTideLevel + 0.05, hNorm) * (1.0 - smoothstep(0.15, 0.65, conn));
    float tussock = (fbmMarsh2(xz * 0.58 + vec2(1.7, 4.3)) - 0.48) * 0.09 * saturate(reedMask + leveeMask * 0.7);
    float mudRill = microMudHeight(xz, wetness) * 0.055 * (1.0 - saturate(reedMask + leveeMask));
    float microDisp = nearFade * aboveWater * (tussock + mudRill) * (1.0 - cutMask * 0.5);

    vec3 worldPos = vec3(xz.x, baseY + microDisp, xz.y);

    vUV = aUV;
    vWorldPos = worldPos;
    vNormal = computeTerrainNormal(uHeightTex, aUV, uWorldSize, uHeightScale);
    vHeightNorm = hNorm;
    vCutMask = cutMask;

    gl_Position = uViewProj * vec4(worldPos, 1.0);
}
`,Oe=`#version 300 es
// Credits: https://github.com/gokayfem/shader-skills (hash.glsl, tonemap.glsl, post.glsl, shading.glsl, wetness.md),
//          https://github.com/gokayfem/glsl-studies/tree/main/terrain/lib (08, 33, 35, 36)
precision highp float;
precision highp int;

//#include "common.glsl"
//#include "strand-floor.glsl"

in vec2 vUV;
in vec3 vWorldPos;
in vec3 vNormal;
in float vHeightNorm;
in float vCutMask;

uniform sampler2D uHeightTex;   // R=hHi, G=hLo, B=cutMask, A=255
uniform sampler2D uHydroTex;    // R=floodDepth*4, G=wetness, B=connectedWater, A=255
uniform sampler2D uAerialTex;   // Macro ortho aerial RGB (sRGB)
uniform sampler2D uDerivedTex;  // R=wear, G=deposit, B=flow, A=255
uniform sampler2D uHabitatTex;  // R=reedMask, G=leveeMask, B=ao, A=255

uniform float uWorldSize;
uniform float uHeightScale;
uniform float uTideLevel;
uniform float uTime;
uniform float uWindStrength;
uniform sampler2D uSwashTex;
uniform float uExposure;
uniform vec3 uCameraPos;
uniform vec3 uSunDir;
uniform int uFrame;
uniform int uDebugMode;

// Interactive 3D brush ring uniforms
uniform float uBrushActive;   // 1.0 when brush cursor over terrain
uniform vec2 uBrushUV;
uniform float uBrushRadiusUV;
uniform int uBrushMode;       // 0 = cut, 1 = raise

out vec4 fragColor;

float computeSoftShadow(vec3 worldPos, vec3 sunDir) {
    if (sunDir.y <= 0.015) return 0.0;
    float vis = 1.0;
    float reach = 1.15;
    float invWorld = 1.0 / max(uWorldSize, 1.0);
    for (int i = 0; i < 14; i++) {
        vec3 p = worldPos + sunDir * reach;
        vec2 ruv = p.xz * invWorld + 0.5;
        if (ruv.x < 0.0 || ruv.x > 1.0 || ruv.y < 0.0 || ruv.y > 1.0) break;
        if (p.y > uHeightScale * 1.08) break;
        float h = sampleHeight16Fast(uHeightTex, ruv) * uHeightScale;
        float g = p.y - h;
        vis = min(vis, saturate(0.5 + g / (0.14 + reach * 0.06)));
        if (vis < 0.01) break;
        reach += clamp(max(g * 0.62, 0.0), reach * 0.22 + 0.75, 18.0);
    }
    return saturate(vis);
}

vec3 elevationColorRamp(float h) {
    vec3 c0 = vec3(0.05, 0.15, 0.34);
    vec3 c1 = vec3(0.14, 0.42, 0.46);
    vec3 c2 = vec3(0.62, 0.52, 0.28);
    vec3 c3 = vec3(0.32, 0.52, 0.24);
    vec3 c4 = vec3(0.84, 0.62, 0.22);
    vec3 col = mix(c0, c1, smoothstep(0.0, 0.22, h));
    col = mix(col, c2, smoothstep(0.22, 0.42, h));
    col = mix(col, c3, smoothstep(0.42, 0.62, h));
    col = mix(col, c4, smoothstep(0.62, 0.92, h));
    return col;
}

void main() {
    // Compute derivatives outside any branches (hard WebGL2 rule)
    vec2 dxzX = dFdx(vWorldPos.xz);
    vec2 dxzY = dFdy(vWorldPos.xz);
    float footprint = max(max(length(dxzX), length(dxzY)), 0.001);

    vec3 V = safeNormalize(uCameraPos - vWorldPos);
    vec3 sunDir = safeNormalize(uSunDir);
    float distToCam = length(uCameraPos - vWorldPos);

    // Sample terrain textures
    vec2 hc = sampleHeightAndCut16(uHeightTex, vUV);
    float hNorm = hc.x;
    float cutMask = hc.y;
    vec4 hydro = texture(uHydroTex, vUV);
    float floodDepthNorm = hydro.r * 0.25; // unpacked from clamp(floodDepth*4,0,1)
    float wetness = hydro.g;
    float connectedWater = hydro.b;
    float meanDepth = (uTideLevel - hNorm) * uHeightScale;
    if (abs(meanDepth) < 0.55 && uDebugMode == 0) {
        float reach = texture(uSwashTex,vUV).r;
        float crest = bankSwash(vWorldPos.xz,meanDepth,uTime,uWindStrength);
        float previous = bankSwash(vWorldPos.xz,meanDepth,uTime-0.95,uWindStrength);
        float film = smoothstep(-0.10,0.085,meanDepth + max(crest,previous*0.85));
        wetness = max(wetness,reach*film*0.93);
    }

    vec3 aerialLinear = srgbToLinear(texture(uAerialTex, vUV).rgb);
    vec4 derived = texture(uDerivedTex, vUV);
    float wear = derived.r;
    float deposit = derived.g;
    float flow = derived.b;

    vec4 habitat = texture(uHabitatTex, vUV);
    float reedMask = habitat.r;
    float leveeMask = habitat.g;
    float bakedAO = habitat.b;

    // High-resolution terrain normal from 16-bit heightfield
    vec3 geomN = computeTerrainNormal(uHeightTex, vUV, uWorldSize, uHeightScale);
    vec2 q = vWorldPos.xz;

    // Close-up procedural micro-relief (fades cleanly at distance via footprint)
    float microFade = 1.0 - band(0.18, 1.25, footprint);
    float nearMask = 1.0 - smoothstep(14.0, 58.0, distToCam);
    float slope = 1.0 - clamp(geomN.y, 0.0, 1.0);
    float slateMask = saturate(wear * 1.45 + smoothstep(0.08, 0.34, slope) * 0.75) * (1.0 - reedMask * 0.55);
    float mudMask = saturate((1.0 - reedMask * 0.85) * (1.0 - leveeMask * 0.9) * (0.45 + 0.55 * deposit + 0.45 * wetness));

    float me = max(0.05, footprint * 0.80);
    float invTwoMe = 0.24 / max(2.0 * me, 0.07);
    // Mud ripples & runnels (35_marsh_creek_fork.glsl)
    float mudVal = microMudHeight(q, wetness);
    float mudHX = (microMudHeight(q + vec2(me, 0.0), wetness) - microMudHeight(q - vec2(me, 0.0), wetness)) * invTwoMe;
    float mudHZ = (microMudHeight(q + vec2(0.0, me), wetness) - microMudHeight(q - vec2(0.0, me), wetness)) * invTwoMe;
    // Cleaved wet slate bedding micro-grain (33_wet_slate_reed_bank.glsl)
    vec2 bSlate = vec2(dot(q, vec2(1.45, -0.52)) / 0.14 + vWorldPos.y * 1.1,
                       dot(q, vec2(0.52, 1.45)) / 0.38);
    float slateGX = fbmMarsh2(bSlate + vec2(0.08, 0.0)) - fbmMarsh2(bSlate - vec2(0.08, 0.0));
    float slateGZ = fbmMarsh2(bSlate + vec2(0.0, 0.08)) - fbmMarsh2(bSlate - vec2(0.0, 0.08));
    // Levee rills & cobbles (36_marsh_blocked_levee.glsl)
    float levHX = (microLeveeHeight(q + vec2(me, 0.0), leveeMask) - microLeveeHeight(q - vec2(me, 0.0), leveeMask)) * invTwoMe;
    float levHZ = (microLeveeHeight(q + vec2(0.0, me), leveeMask) - microLeveeHeight(q - vec2(0.0, me), leveeMask)) * invTwoMe;
    // Sward tussock, litter & high-frequency soil crumb micro-bump
    vec2 bSward = q * 3.8 + vec2(vWorldPos.y * 0.5, 0.0);
    float swX = valueNoise(bSward + vec2(0.10, 0.0)) - valueNoise(bSward - vec2(0.10, 0.0));
    float swZ = valueNoise(bSward + vec2(0.0, 0.10)) - valueNoise(bSward - vec2(0.0, 0.10));

    float fineFade = 1.0 - band(0.015, 0.14, footprint);
    float crStep = max(0.016, footprint * 0.42);
    float crumbX = valueNoise((q + vec2(crStep, 0.0)) * 28.0) - valueNoise((q - vec2(crStep, 0.0)) * 28.0);
    float crumbZ = valueNoise((q + vec2(0.0, crStep)) * 28.0) - valueNoise((q - vec2(0.0, crStep)) * 28.0);
    float litBase = litterThatch(q, footprint);
    float litX = (litterThatch(q + vec2(crStep, 0.0), footprint) - litBase) * saturate(reedMask + leveeMask * 0.7);
    float litZ = (litterThatch(q + vec2(0.0, crStep), footprint) - litBase) * saturate(reedMask + leveeMask * 0.7);

    // Tiny mirror puddles in damp mudflat hollows flatten normal sharply toward +Y
    float puddleMask = smoothstep(0.28, 0.72, wetness) * mudMask * (1.0 - smoothstep(-0.22, -0.04, mudVal)) * smoothstep(0.92, 0.99, geomN.y);

    vec3 microPerturb = mudMask * 0.22 * vec3(-mudHX, 0.0, -mudHZ)
                      + slateMask * 0.26 * vec3(slateGX * 0.9 + slateGZ * 0.3, 0.0, -slateGX * 0.35 + slateGZ * 0.85)
                      + leveeMask * 0.24 * vec3(-levHX, 0.0, -levHZ)
                      + reedMask * 0.34 * vec3(-swX, 0.0, -swZ)
                      + fineFade * (0.42 * vec3(-crumbX, 0.0, -crumbZ) + 0.55 * vec3(-litX, 0.0, -litZ));

    // Water film & mirror puddles flatten micro-bumps strongly toward upward normal
    float filmFlatten = saturate(smoothstep(0.45, 0.92, wetness) * 0.82 + puddleMask * 0.95) * saturate(geomN.y) * (1.0 - smoothstep(0.01, 0.05, floodDepthNorm));
    vec3 N = safeNormalize(geomN + microFade * (1.0 - 0.88 * filmFlatten) * microPerturb);
    N = safeNormalize(mix(N, vec3(0.0, 1.0, 0.0), puddleMask * 0.75 * microFade));

    // ------------------------------------------------------------------------
    // Close-Up Material Palettes (adapted from 08, 33, 35, 36 + aerial macro)
    // ------------------------------------------------------------------------
    float f = fbmMarsh(q * 0.42);
    float fFine = fbmMarsh(q * 2.8 + vec2(3.1, 8.2));
    float grain = valueNoise(q * 22.0 + vWorldPos.y * 4.0);
    float microSoil = valueNoise(OCTAVE_ROT * q * 46.0 + vec2(5.7, 1.9));
    float pockmark = smoothstep(0.62, 0.88, valueNoise(q * 15.5) * 0.6 + microSoil * 0.4);

    // 1. Dark stratified mudflat & wet silt (35_marsh_creek_fork.glsl)
    float mudBand = smoothstep(0.02, 0.28, wetness) * (0.55 + 0.45 * deposit);
    vec3 deepWetSilt = mix(vec3(0.024, 0.020, 0.015), vec3(0.068, 0.054, 0.036), f * 0.68 + 0.32 * fFine);
    vec3 dampMud     = mix(vec3(0.065, 0.052, 0.036), vec3(0.125, 0.100, 0.068), f * 0.65 + 0.35 * fFine);
    vec3 dryMud      = mix(vec3(0.132, 0.106, 0.072), vec3(0.215, 0.172, 0.114), f * 0.65 + 0.35 * fFine);
    vec3 mudCol = mix(dryMud, dampMud, saturate(mudBand * 0.75 + 0.25 * deposit));
    mudCol = mix(mudCol, deepWetSilt, smoothstep(0.38, 0.92, wetness));
    float algae = smoothstep(0.15, 0.65, flow) * band(0.35, 0.75, fbmMarsh(q * 0.85 + vec2(7.0, 3.0)));
    mudCol = mix(mudCol, vec3(0.034, 0.052, 0.024), algae * 0.48);

    // 2. Wet cleaved slate layering & mineral sparkle (33_wet_slate_reed_bank.glsl)
    float slabs = slateSlabs(q, 1.45);
    float strata = ridgeNoise(vec2(q.x * 1.15 - q.y * 0.45, vWorldPos.y * 2.2));
    vec3 slateCol = mix(vec3(0.032, 0.038, 0.050), vec3(0.108, 0.116, 0.132), 0.52 * slabs + 0.32 * strata + 0.16 * fFine);
    slateCol *= 0.82 + 0.36 * grain;

    // 3. Ochre reed-bed Spartina sward & glasswort understory (08 & 35)
    float tussock = fbmMarsh(q * 0.62 + vec2(1.7, 4.3));
    float hummock = fbmMarsh(q * 0.24 + vec2(5.2, 1.9));
    float wrackNoise = fbmMarsh(q * 0.055 + vec2(2.0, 5.0));
    vec3 deepCord = vec3(0.058, 0.098, 0.025);
    vec3 goldCord = vec3(0.36, 0.265, 0.072);
    vec3 cordgrass = mix(deepCord, goldCord, saturate(wrackNoise * 0.85 + 0.35 * (tussock - 0.45) + 0.14 * (fFine - 0.5)));
    vec3 glasswort = mix(vec3(0.21, 0.082, 0.038), vec3(0.30, 0.120, 0.048), fFine);
    vec3 swardCol = mix(cordgrass, glasswort, band(0.54, 0.80, fbmMarsh(q * 0.045 + 4.0)) * 0.45);
    swardCol *= 0.90 + 0.22 * hummock;
    swardCol *= 1.0 + 0.65 * swardBlades(q, footprint);

    // 4. Raised grassy levee turf & ochre earth crown with tussock relief (36_marsh_blocked_levee.glsl)
    float shellFleck = band(0.70, 0.89, valueNoise(q * 7.5) * 0.6 + valueNoise(OCTAVE_ROT * q * 14.0 + 3.0) * 0.4);
    vec3 clayBase = mix(vec3(0.22, 0.17, 0.105), vec3(0.36, 0.28, 0.180), f * 0.6 + 0.4 * fFine);
    vec3 dryTurf = mix(vec3(0.050, 0.138, 0.026), vec3(0.22, 0.285, 0.063), 0.65 * tussock + 0.35 * hummock);
    vec3 leveeCol = mix(clayBase, dryTurf, smoothstep(0.28, 0.72, fbmMarsh(q * 0.52 + vec2(3.0, 8.0))));
    leveeCol = mix(leveeCol, vec3(0.54, 0.48, 0.38), shellFleck * 0.34);

    // Blend procedural biome layers and push close-range foreground authority (0..35m)
    vec3 procAlbedo = mix(mudCol, slateCol, saturate(slateMask * 0.78));
    procAlbedo = mix(procAlbedo, swardCol, reedMask);
    procAlbedo = mix(procAlbedo, leveeCol, leveeMask * 0.92);

    // Matted fallen straw thatch & dead marsh litter across close-range reed/bank floors
    float litter = litBase * saturate(reedMask * 0.98 + leveeMask * 0.70);
    vec3 thatchCol = mix(vec3(0.088, 0.066, 0.028), vec3(0.39, 0.30, 0.13), fFine);
    procAlbedo = mix(procAlbedo, thatchCol, litter * 0.85);

    // High-frequency mud pockmarks, soil crumbs & dark humic flecks at close range (0..28m)
    float soilContrast = mix(1.0, 0.65 + 0.68 * (0.55 * grain + 0.45 * microSoil), fineFade);
    procAlbedo *= soilContrast * (1.0 - 0.28 * pockmark * fineFade * (1.0 - leveeMask * 0.5));

    // Tint-lock close-range procedural micro-detail to macro aerial chroma (zero blurry blobs up close)
    float aerialLum = max(dot(aerialLinear, vec3(0.2126, 0.7152, 0.0722)), 0.04);
    float procLum = max(dot(procAlbedo, vec3(0.2126, 0.7152, 0.0722)), 0.04);
    vec3 sourceChroma = aerialLinear / aerialLum;
    vec3 detailChroma = mix(procAlbedo / procLum, sourceChroma, 0.80);
    vec3 tintMatchedProc = detailChroma * mix(procLum, aerialLum, 0.42);
    float detailWeight = mix(0.27, 0.87, max(microFade * 0.75, nearMask * microFade));
    vec3 albedo = mix(aerialLinear, tintMatchedProc, detailWeight);
    albedo *= 0.86 + 0.28 * (0.42 * fFine + 0.34 * grain + 0.24 * microSoil);

    // 4b. Exposed dark fibrous peat & undercut roots along steep grass-to-mud scarps
    float bankEdge = smoothstep(0.05, 0.22, slope) * smoothstep(0.08, 0.45, reedMask + leveeMask * 0.85) * (1.0 - smoothstep(0.62, 0.92, leveeMask));
    float rootFibers = ridgeNoise(vec2(q.x * 5.4 + q.y * 4.8, vWorldPos.y * 8.2));
    vec3 peatRootCol = mix(vec3(0.024, 0.018, 0.012), vec3(0.064, 0.044, 0.028), rootFibers * 0.7 + 0.3 * fFine);
    float peatExposure = smoothstep(0.25, 0.77, 0.68 * hummock + 0.32 * rootFibers);
    albedo = mix(albedo, peatRootCol, bankEdge * (0.16 + 0.57 * peatExposure));

    // 4c. Dark tangled tidal wrack strandline (Atlantic kelp & weathered straw along high-tide shoulder)
    float highTideShoulder = max(uTideLevel, 0.33);
    float wrackBand = 1.0 - smoothstep(0.008, 0.045, abs(hNorm - highTideShoulder + 0.014 * (f - 0.5)));
    float wrackClump = smoothstep(0.44, 0.76, fbmMarsh(q * 0.72 + vec2(11.0, 3.0)) + 0.22 * (fFine - 0.5));
    float wrackMask = wrackBand * wrackClump * (1.0 - leveeMask * 0.65) * (1.0 - smoothstep(0.02, 0.18, connectedWater));
    vec3 wrackCol = mix(vec3(0.036, 0.028, 0.016), vec3(0.24, 0.185, 0.095), fFine);
    albedo = mix(albedo, wrackCol, saturate(wrackMask * 0.78));

    // 4d. Pale crushed shell grit along lower gravel/mud seams & bank toes
    float shellSeam = smoothstep(0.10, 0.28, hNorm) * (1.0 - smoothstep(0.32, 0.46, hNorm)) * (1.0 - reedMask * 0.65);
    float shellClusters = smoothstep(0.64, 0.86, valueNoise(q * 11.0) * 0.55 + fbmMarsh2(q * 2.6) * 0.45);
    albedo = mix(albedo, vec3(0.39, 0.35, 0.27), shellSeam * shellClusters * mix(0.13, 0.42, fineFade));

    albedo = strandedMaterial(albedo, q, footprint, dxzX, dxzY, max(reedMask, leveeMask * 0.8),
                              wetness, hNorm, slope, safeNormalize2(sunDir.xz));

    // 5. Freshly cut bank earth, stratified peat & exposed root edge when cutMask > 0
    if (cutMask > 0.01) {
        float cutStrata = ridgeNoise(vec2(q.x * 0.9 + q.y * 0.4, vWorldPos.y * 3.8));
        float upperPeat = smoothstep(0.28, 0.48, hNorm) * smoothstep(0.02, 0.28, slope);
        vec3 cutEarth = mix(vec3(0.044, 0.034, 0.024), vec3(0.095, 0.080, 0.062), 0.55 * cutStrata + 0.45 * fFine);
        cutEarth = mix(cutEarth, peatRootCol, upperPeat * 0.75);
        cutEarth *= 0.85 + 0.30 * grain;
        albedo = mix(albedo, cutEarth, smoothstep(0.01, 0.35, cutMask));
    }

    // ------------------------------------------------------------------------
    // Physical Wetness & Real-Time Relighting
    // ------------------------------------------------------------------------
    float effectiveWet = saturate(wetness + smoothstep(0.01, 0.35, cutMask) * 0.55);
    float porosity = mix(0.78, 0.42, slateMask); // Mud/earth more porous than slate
    porosity = mix(porosity, 0.55, reedMask);

    // Pores filling darkens albedo (Lekner & Dorf 1988 / Lagarde 2013)
    vec3 wetAlbedo = mix(albedo, pow(max(albedo, vec3(1e-4)), vec3(1.0 + 0.62 * porosity)), effectiveWet * 0.92);
    wetAlbedo *= mix(1.0, 0.64, saturate(effectiveWet * (0.45 + 0.55 * mudMask) + puddleMask * 0.35));

    // Heightfield soft sun shadow (skip march on back-facing slopes) + sky hemisphere + deepened AO & reedContactAO
    float nd = max(dot(N, sunDir), 0.0);
    float vis = (nd > 0.01) ? computeSoftShadow(vWorldPos, sunDir) : 0.0;
    vec3 sunCol = sunColorLinear(sunDir);
    vec3 skyZenith = physicalSky(vec3(0.0, 1.0, 0.0), sunDir, uTime, false);
    vec3 skyHorizon = physicalSky(safeNormalize(vec3(N.x, 0.12, N.z)), sunDir, uTime, false);
    vec3 skyAmb = mix(skyHorizon, skyZenith, 0.45);
    vec3 groundBounce = vec3(0.075, 0.062, 0.042) * (0.35 + 0.65 * max(sunDir.y, 0.0));
    float reedContactAO = mix(1.0, 0.38, smoothstep(0.28, 0.82, reedMask) * (1.0 - leveeMask * 0.45) * (1.0 - cutMask));
    float occ = mix(0.20, 1.0, bakedAO) * reedContactAO;

    vec3 illum = mix(groundBounce, skyAmb, 0.40 + 0.60 * max(N.y, 0.0)) * occ + sunCol * nd * vis;
    vec3 color = wetAlbedo * illum;

    // Wet surface water-film & mirror puddle specular + Fresnel sky reflection
    float aboveWaterFade = 1.0 - smoothstep(0.015,0.22,meanDepth) * connectedWater;
    float filmStrength = saturate(smoothstep(0.18, 0.95, effectiveWet) + puddleMask * 0.85) * aboveWaterFade;
    float baseRoughness = mix(0.86, 0.58, slateMask);
    float roughness = mix(baseRoughness, 0.065, filmStrength);
    float mineralSparkle = mix(0.45, 1.0, grain) * (0.55 + 0.45 * slateMask);

    vec3 H = safeNormalize(sunDir + V);
    float NoH = max(dot(N, H), 0.0);
    float NoV = max(dot(N, V), 1e-4);
    float specExp = mix(18.0, 150.0, filmStrength);
    float wetSpec = safePow(NoH, specExp) * mix(0.04, 0.95, filmStrength) * mix(mineralSparkle, 1.0, puddleMask) * vis;
    float fres = mix(0.02, 0.05, filmStrength) + mix(0.06, 0.65, filmStrength) * safePow(1.0 - NoV, 4.5);
    vec3 skyRefl = physicalSky(reflect(-V, N), sunDir, uTime, false);

    color += sunCol * wetSpec * (0.35 + 0.65 * (1.0 - reedMask * 0.7));
    color = mix(color, skyRefl * (0.45 + 0.55 * occ), fres * filmStrength * (1.0 - reedMask * 0.72));

    // Subtle sunlit shell/mineral sparkle on dry levee crown & dry slate
    float drySparkle = smoothstep(0.86, 0.98, valueNoise(q * 18.0)) * (1.0 - filmStrength) * (leveeMask + slateMask * 0.6);
    color += sunCol * safePow(NoH, 36.0) * drySparkle * vis * 0.25;

    // Backlit golden Spartina sward glow (08_tidal_marsh.glsl)
    float swardBack = reedMask * (1.0 - cutMask) * safePow(saturate(dot(-V, sunDir)), 3.2) * vis;
    color += wetAlbedo * vec3(1.45, 1.25, 0.48) * swardBack * 0.45;

    // Aerial perspective
    vec3 rd = safeNormalize(vWorldPos - uCameraPos);
    color = aerialPerspective(color, rd, distToCam, sunDir, uTime);

    // ------------------------------------------------------------------------
    // Debug Views (0..7)
    // ------------------------------------------------------------------------
    if (uDebugMode == 1) {
        // Elevation + contour lines + tide watermark
        vec3 eCol = elevationColorRamp(hNorm);
        float contour = abs(fract(hNorm * uHeightScale * 2.0 + 0.5) - 0.5);
        eCol *= 0.82 + 0.18 * smoothstep(0.04, 0.12, contour);
        float tideLine = 1.0 - smoothstep(0.002, 0.008, abs(hNorm - uTideLevel));
        eCol = mix(eCol, vec3(0.20, 0.92, 1.0), tideLine * 0.85);
        color = eCol * (0.65 + 0.35 * max(dot(N, sunDir), 0.0));
    } else if (uDebugMode == 2) {
        // World normals
        color = N * 0.5 + 0.5;
    } else if (uDebugMode == 3) {
        // Connected Water diagnostic: connected flooded in cyan-blue, blocked low terrain below tide in amber-orange
        vec3 dryBase = mix(vec3(0.16, 0.19, 0.15), vec3(0.34, 0.38, 0.26), hNorm) * (0.7 + 0.3 * max(N.y, 0.0));
        float belowTideBlocked = (hNorm < uTideLevel && connectedWater < 0.05) ? 1.0 : 0.0;
        dryBase = mix(dryBase, vec3(0.85, 0.42, 0.10), belowTideBlocked * 0.72);
        vec3 connCol = mix(vec3(0.06, 0.55, 0.82), vec3(0.12, 0.92, 0.98), saturate(floodDepthNorm * 3.0));
        color = mix(dryBase, connCol, smoothstep(0.02, 0.25, connectedWater));
    } else if (uDebugMode == 4) {
        // Wetness diagnostic
        vec3 dryW = vec3(0.11, 0.11, 0.13);
        vec3 dampW = vec3(0.55, 0.38, 0.14);
        vec3 soakW = vec3(0.12, 0.78, 0.95);
        vec3 wCol = mix(dryW, dampW, smoothstep(0.02, 0.45, wetness));
        wCol = mix(wCol, soakW, smoothstep(0.45, 0.95, wetness));
        color = wCol * (0.75 + 0.25 * occ);
    } else if (uDebugMode == 5) {
        // Wear (R), Deposit (G), Flow (B)
        color = vec3(wear, deposit, flow);
    } else if (uDebugMode == 6) {
        // Macro Aerial (public/assets/aerial.jpg)
        color = aerialLinear * (0.85 + 0.15 * max(dot(geomN, sunDir), 0.0));
        color = tonemapAgX(color * uExposure);
    } else if (uDebugMode == 7) {
        // Pure Lighting (neutral 0.42 grey + soft shadows + hemisphere + AO)
        vec3 greyIllum = mix(vec3(0.08), skyAmb, 0.45 + 0.55 * max(N.y, 0.0)) * occ + sunCol * nd * vis;
        color = tonemapAgX(vec3(0.42) * greyIllum * uExposure);
    } else {
        // Final (0): AgX tonemap
        color = tonemapAgX(color * uExposure);
    }

    // Interactive 3D brush ring overlay (projected onto terrain in UV space)
    if (uBrushActive > 0.5) {
        float dUV = length(vUV - uBrushUV);
        float ringDist = abs(dUV - uBrushRadiusUV);
        float ringWidth = max(uBrushRadiusUV * 0.10, 0.0022);
        float ring = 1.0 - smoothstep(ringWidth * 0.45, ringWidth, ringDist);
        float innerFill = (1.0 - smoothstep(uBrushRadiusUV * 0.85, uBrushRadiusUV, dUV)) * 0.18;
        float centerDot = 1.0 - smoothstep(0.0015, 0.0032, dUV);
        vec3 brushCol = (uBrushMode == 0) ? vec3(0.98, 0.56, 0.16) : vec3(0.22, 0.92, 0.58);
        color = mix(color, brushCol, saturate(ring * 0.92 + innerFill + centerDot * 0.85));
    }

    color = linearToSrgb(clamp(color, 0.0, 1.0));
    color += ditherTPDF(gl_FragCoord.xy, uFrame);
    fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`,Ge=`#version 300 es
// Credits: https://github.com/gokayfem/shader-skills (water.glsl, water-quality.md),
//          https://github.com/gokayfem/glsl-studies (08_tidal_marsh.glsl, 35_marsh_creek_fork.glsl)
precision highp float;
precision highp int;

//#include "common.glsl"

layout(location = 0) in vec2 aUV;

uniform sampler2D uHeightTex;
uniform sampler2D uHydroTex;
uniform float uWorldSize;
uniform float uHeightScale;
uniform float uTideLevel;
uniform float uTime;
uniform float uWindStrength;
uniform int uDebugMode;
uniform mat4 uViewProj;

out vec2 vUV;
out vec3 vWorldPos;
out float vDepthM;

void main() {
    float bedH = sampleHeight16(uHeightTex, aUV) * uHeightScale;
    float tideH = uTideLevel * uHeightScale;
    float depthM = tideH - bedH;
    vec4 hydro = texture(uHydroTex, aUV);
    float conn = hydro.b;

    vec2 xz = (aUV - 0.5) * uWorldSize;
    // Deep-channel motion gives way to a moving sheet of water at the bank.
    float shoal = smoothstep(0.10, 0.70, max(depthM, 0.0)) * smoothstep(0.08, 0.42, conn);
    float windAmp = 0.25 + 0.75 * clamp(uWindStrength, 0.0, 1.0);

    vec2 drift = vec2(uTime * 0.07, -uTime * 0.05);
    float eddyH = (fbmMarsh2(xz * 0.14 + drift) - 0.5) * 0.008
                + (fbmMarsh2(xz * 0.29 - drift * 1.4 + vec2(4.7, 9.2)) - 0.5) * 0.004;
    float waveY = uDebugMode == 0
        ? eddyH * windAmp * shoal + bankSwash(xz, depthM, uTime, uWindStrength) : 0.0;

    vec3 worldPos = vec3(xz.x, tideH + waveY, xz.y);
    vUV = aUV;
    vWorldPos = worldPos;
    vDepthM = depthM;

    gl_Position = uViewProj * vec4(worldPos, 1.0);
}
`,Ye=`#version 300 es
// Credits: https://github.com/gokayfem/shader-skills (water.glsl, water-quality.md, tonemap.glsl, post.glsl),
//          https://github.com/gokayfem/glsl-studies (08_tidal_marsh.glsl, 33_wet_slate_reed_bank.glsl, 35_marsh_creek_fork.glsl)
precision highp float;
precision highp int;

//#include "common.glsl"

in vec2 vUV;
in vec3 vWorldPos;
in float vDepthM;

uniform sampler2D uHeightTex;
uniform sampler2D uHydroTex;
uniform sampler2D uSwashTex;
uniform sampler2D uAerialTex;
uniform sampler2D uDerivedTex;
uniform sampler2D uHabitatTex;

uniform float uWorldSize;
uniform float uHeightScale;
uniform float uTideLevel;
uniform float uTime;
uniform float uWindStrength;
uniform float uExposure;
uniform vec3 uCameraPos;
uniform vec3 uSunDir;
uniform int uFrame;
uniform int uDebugMode;

out vec4 fragColor;

const vec2 COASTAL_WIND_DIR = vec2(0.86, 0.51);

// Fast single-tap height decode for coarse ray-march steps (4x faster than bilinear sampleHeight16)
float fastHeight16(vec2 uv, ivec2 texDim) {
    ivec2 c = clamp(ivec2(clamp(uv, 0.0, 1.0) * vec2(texDim)), ivec2(0), texDim - 1);
    return decodeHeight16(texelFetch(uHeightTex, c, 0));
}

float waterShadow(vec3 worldPos, vec3 sunDir) {
    if (sunDir.y <= 0.015) return 0.0;
    float vis = 1.0;
    float reach = 0.9;
    float invWorld = 1.0 / max(uWorldSize, 1.0);
    ivec2 hDim = textureSize(uHeightTex, 0);
    for (int i = 0; i < 10; i++) {
        vec3 p = worldPos + sunDir * reach;
        vec2 ruv = p.xz * invWorld + 0.5;
        if (ruv.x < 0.0 || ruv.x > 1.0 || ruv.y < 0.0 || ruv.y > 1.0) break;
        if (p.y > uHeightScale * 1.08) break;
        float h = fastHeight16(ruv, hDim) * uHeightScale;
        float g = p.y - h;
        vis = min(vis, saturate(0.5 + g / (0.14 + reach * 0.06)));
        if (vis < 0.005) break;
        reach += clamp(max(g * 0.65, 0.0), reach * 0.28 + 0.80, 22.0);
    }
    return saturate(vis);
}

// Compute smooth unsigned channel tangent from terrain contour gradient (perpendicular to slope)
vec2 computeChannelAxis(vec2 uv) {
    ivec2 dim = textureSize(uHeightTex, 0);
    vec2 stepUV = 3.0 / max(vec2(dim), vec2(1.0));
    float hL = sampleHeight16(uHeightTex, uv - vec2(stepUV.x, 0.0));
    float hR = sampleHeight16(uHeightTex, uv + vec2(stepUV.x, 0.0));
    float hD = sampleHeight16(uHeightTex, uv - vec2(0.0, stepUV.y));
    float hU = sampleHeight16(uHeightTex, uv + vec2(0.0, stepUV.y));
    vec2 grad = vec2(hR - hL, hU - hD);
    float gLen2 = dot(grad, grad);
    if (gLen2 < 1e-8) {
        return vec2(0.18, 0.9836);
    }
    return vec2(-grad.y, grad.x) * inversesqrt(gLen2);
}

// Evaluate one directionally footprint-filtered wavelet and track unresolved slope variance
void addBrackishWavelet(
    vec2 xz,
    float time,
    vec2 dir,
    float wavelength,
    float amplitude,
    float depth,
    vec2 dxzX,
    vec2 dxzY,
    inout vec4 waveSum,
    inout float lostSlopeVar
) {
    vec2 d = safeNormalize2(dir);
    float wl = max(wavelength, 0.04);
    float k = TAU / wl;
    // Directional pixel footprint along the wave propagation axis (preserves cross-view ripples at grazing angles)
    float fpX = dot(d, dxzX);
    float fpY = dot(d, dxzY);
    float dirFootprint = max(sqrt(max(fpX * fpX + fpY * fpY, 0.0)), 0.002);
    float keep = smoothstep(2.0, 6.0, wl / dirFootprint);
    vec4 w = waterWaveD(xz, time, d, wl, amplitude, depth, dirFootprint);
    waveSum += w;
    float maxSlope = k * amplitude;
    float lost = (1.0 - keep) * maxSlope;
    lostSlopeVar += 0.5 * lost * lost;
}

// Sample continuous terrain through the near field before widening the steps across the creek.
vec4 traceBankAndReedReflection(
    vec3 startPos,
    vec3 reflDir,
    vec3 sunDir,
    vec3 sunCol,
    vec3 skyAmb,
    float tideH,
    float invWorld,
    float distToCam
) {
    if (reflDir.y > 0.36 || distToCam > 180.0) {
        return vec4(0.0);
    }

    vec3 rDir = reflDir;
    if (rDir.y < 0.003) {
        rDir.y = 0.003 + abs(rDir.y) * 0.30;
        rDir = safeNormalize(rDir);
    }

    float t = 0.24;
    float dt = 0.52;
    float tPrev = 0.0;
    bool hit = false;
    vec2 hitUV = vec2(0.0);
    float hitTerrainH = 0.0;
    float hitCut = 0.0;
    float hitReedMask = 0.0;
    float bankCoverage = 0.0;

    for (int i = 0; i < 24; i++) {
        vec3 p = startPos + rDir * t;
        vec2 ruv = p.xz * invWorld + 0.5;
        if (ruv.x <= 0.002 || ruv.x >= 0.998 || ruv.y <= 0.002 || ruv.y >= 0.998) {
            break;
        }
        if (p.y > uHeightScale * 1.05 + 1.8) {
            break;
        }

        float terrainH = sampleHeight16(uHeightTex, ruv) * uHeightScale;
        float rMask = texture(uHabitatTex, ruv).r;
        float emergent = smoothstep(tideH - 0.06, tideH + 0.22, terrainH);
        float reedH = rMask * emergent * 0.82;
        float surfaceH = terrainH + reedH;

        if (p.y <= surfaceH && surfaceH > tideH + 0.012) {
            vec3 ahead = p + rDir * min(dt * 0.50 + 0.35, 2.2);
            vec2 aheadUV = clamp(ahead.xz * invWorld + 0.5, 0.0, 1.0);
            float aheadH = sampleHeight16(uHeightTex, aheadUV) * uHeightScale;
            aheadH += texture(uHabitatTex, aheadUV).r * 0.82 * smoothstep(tideH - 0.06, tideH + 0.22, aheadH);
            bankCoverage = smoothstep(0.0, 0.16 + 0.0035 * t, max(surfaceH - p.y, aheadH - ahead.y));
            hit = true;
            hitUV = ruv;
            hitTerrainH = terrainH;
            hitReedMask = rMask;
            break;
        }
        tPrev = t;
        dt = min(dt * 1.47, clamp(0.70 + (p.y - surfaceH) * 1.85, 0.70, 6.0));
        t += dt;
        if (t > 48.0) break;
    }

    if (!hit) {
        return vec4(0.0);
    }

    // Refine the contact toward the nearest visible bank.
    float lo = tPrev;
    float hi = t;
    for (int j = 0; j < 4; j++) {
        float mid = 0.5 * (lo + hi);
        vec3 pm = startPos + rDir * mid;
        vec2 muv = clamp(pm.xz * invWorld + 0.5, 0.001, 0.999);
        vec2 hc = sampleHeightAndCut16(uHeightTex, muv);
        float th = hc.x * uHeightScale;
        float cm = hc.y;
        float rm = texture(uHabitatTex, muv).r;
        float em = smoothstep(tideH - 0.06, tideH + 0.22, th);
        float cmMod = 0.72 + 0.45 * fbmMarsh2(pm.xz * 0.55);
        float rh = rm * (1.0 - smoothstep(0.05, 0.45, cm)) * em * 0.84 * cmMod;
        if (pm.y <= th + rh && (th + rh) > tideH + 0.012) {
            hi = mid;
            hitUV = muv;
            hitTerrainH = th;
            hitCut = cm;
            hitReedMask = rm;
        } else {
            lo = mid;
        }
    }

    vec3 hitPos = startPos + rDir * hi;
    vec3 hitN = computeTerrainNormal(uHeightTex, hitUV, uWorldSize, uHeightScale);
    vec4 hitHab = texture(uHabitatTex, hitUV);
    float leveeMask = hitHab.g;
    float bakedAO = hitHab.b;

    vec3 hitAerial = srgbToLinear(texture(uAerialTex, hitUV).rgb);
    float reedHeightAbove = max(hitPos.y - hitTerrainH, 0.0);
    float stalkTex = fbmMarsh2(vec2(hitPos.x * 1.65 + hitPos.z * 1.25, reedHeightAbove * 2.4));

    // Separate ochre reed-stand bounce from dark wet mud scarp & grassy levee slope
    float isReedHit = smoothstep(0.015, 0.14, reedHeightAbove) * smoothstep(0.20, 0.52, hitReedMask);
    float bankWet = 1.0 - smoothstep(tideH + 0.01, tideH + 0.48, hitTerrainH);
    vec3 darkScarp = vec3(0.042, 0.034, 0.025);
    vec3 dryBank = hitAerial * mix(vec3(0.55, 0.48, 0.36), vec3(0.84, 0.74, 0.56), smoothstep(tideH + 0.08, tideH + 0.65, hitTerrainH));
    vec3 mudScarpCol = mix(dryBank, darkScarp, bankWet * 0.78);

    // Rich vertical ochre/amber/olive reed gradient (dark rooted base -> warm straw/ochre tips)
    vec3 reedBase = vec3(0.065, 0.072, 0.028);
    vec3 reedTop = mix(vec3(0.36, 0.27, 0.085), vec3(0.54, 0.40, 0.135), stalkTex);
    vec3 reedStandCol = mix(reedBase, reedTop, smoothstep(0.0, 0.42, reedHeightAbove));
    reedStandCol = mix(reedStandCol, hitAerial * 1.15, 0.24);

    vec3 leveeSlopeCol = mix(mudScarpCol, hitAerial * vec3(0.95, 0.88, 0.70), leveeMask * 0.78);
    vec3 bankAlbedo = mix(leveeSlopeCol, reedStandCol, isReedHit);
    if (hitCut > 0.05) {
        bankAlbedo = mix(bankAlbedo, vec3(0.058, 0.046, 0.034), smoothstep(0.05, 0.45, hitCut));
    }

    // Fast 4-step sun visibility using single-tap height lookups
    float hitVis = 1.0;
    if (sunDir.y > 0.02) {
        float sr = 1.1;
        for (int s = 0; s < 4; s++) {
            vec3 sp = hitPos + sunDir * sr;
            vec2 suv = sp.xz * invWorld + 0.5;
            if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) break;
            float sh = sampleHeight16(uHeightTex, suv) * uHeightScale;
            float g = sp.y - sh;
            hitVis = min(hitVis, saturate(0.5 + g / (0.18 + sr * 0.08)));
            sr *= 2.2;
        }
    } else {
        hitVis = 0.0;
    }

    float occ = mix(0.22, 1.0, bakedAO);
    float ndl = isReedHit > 0.5
        ? saturate((dot(hitN, sunDir) + 0.45) / 1.45)
        : max(dot(hitN, sunDir), 0.0);
    vec3 hitLit = bankAlbedo * (skyAmb * (0.42 + 0.58 * max(hitN.y, 0.0)) * occ + sunCol * ndl * hitVis);

    // Subtle golden translucency when reflected reed stand is backlit toward sun
    float reedBacklit = isReedHit * safePow(saturate(dot(rDir, sunDir)), 2.2) * hitVis;
    hitLit += reedStandCol * vec3(1.35, 1.05, 0.40) * reedBacklit * 0.40;

    float distFade = 1.0 - smoothstep(28.0, 48.0, hi);
    float rayFade = 1.0 - smoothstep(0.22, 0.36, rDir.y);
    float camDistFade = 1.0 - smoothstep(135.0, 180.0, distToCam);
    return vec4(hitLit, bankCoverage * distFade * rayFade * camDistFade * 0.90);
}

void main() {
    // Derivatives MUST be outside branches/discards
    vec2 dxzX = dFdx(vWorldPos.xz);
    vec2 dxzY = dFdy(vWorldPos.xz);
    float footprint = max(max(length(dxzX), length(dxzY)), 0.002);
    float areaFootprint = max(sqrt(max(abs(dxzX.x * dxzY.y - dxzX.y * dxzY.x), 1e-6)), 0.002);

    vec4 hydro = texture(uHydroTex, vUV);
    float conn = hydro.b;
    float bedH = sampleHeight16(uHeightTex, vUV) * uHeightScale;
    float tideH = uTideLevel * uHeightScale;
    float meanDepth = tideH - bedH;
    float depthM = vWorldPos.y - bedH;
    float reach = uDebugMode == 0 ? texture(uSwashTex, vUV).r : conn;
    float pixelDepth = min(0.12, fwidth(depthM));
    // The terrain pass supplies the actual visible bed under millimetres of
    // water. Build opacity with optical depth, including at grazing angles.
    float shoreAlpha = reach * smoothstep(0.001, 0.046 + pixelDepth, depthM);
    if (uDebugMode != 0) shoreAlpha = smoothstep(0.02,0.13,conn) * smoothstep(0.002,0.036,meanDepth);
    if (shoreAlpha < 0.001) discard;
    if (uDebugMode == 1 || uDebugMode == 4 || uDebugMode == 5 || uDebugMode == 6) {
        if (uDebugMode == 6) discard;
        vec3 diagCol = (uDebugMode == 1) ? vec3(0.08, 0.55, 0.85) : vec3(0.10, 0.45, 0.65);
        fragColor = vec4(linearToSrgb(diagCol), shoreAlpha * 0.35);
        return;
    }

    vec3 V = safeNormalize(uCameraPos - vWorldPos);
    vec3 sunDir = safeNormalize(uSunDir);
    float distToCam = length(uCameraPos - vWorldPos);
    float invWorld = 1.0 / max(uWorldSize, 1.0);

    // Channel flow tangent & smooth downstream advection (no seams on bends)
    float flowMag = texture(uDerivedTex, vUV).b;
    vec2 flowAxis = computeChannelAxis(vUV);
    vec2 mouthDir = safeNormalize2(vec2(0.38, 0.94) - vUV);
    float dAlign = dot(flowAxis, mouthDir) * 3.5;
    float alignSign = dAlign / (1.0 + abs(dAlign));
    vec2 advectDir = safeNormalize2(mix(mouthDir, flowAxis * alignSign, 0.65));
    float advectSpeed = 0.07 + 0.24 * flowMag;
    // Only the wind drift may accumulate over time. Bound the local current
    // offset so adjacent depths and bends cannot tear wave fronts into lines.
    vec2 qFlow = vWorldPos.xz - COASTAL_WIND_DIR * (uTime * 0.085)
               + advectDir * advectSpeed * sin(uTime * 0.43 + dot(vWorldPos.xz,vec2(0.11,0.064)));

    // Multi-octave eddy domain warp to eliminate parallel straight rows
    vec2 eddy1 = vec2(
        fbmMarsh2(qFlow * 0.36 + vec2(3.1, 7.4) + uTime * vec2(0.025, 0.018)),
        fbmMarsh2(qFlow * 0.36 + vec2(11.7, 2.9) - uTime * vec2(0.020, 0.026))
    ) - 0.5;
    vec2 eddy2 = vec2(
        fbmMarsh2(qFlow * 1.15 + eddy1 * 1.35 - vec2(uTime * 0.055, uTime * 0.032)),
        fbmMarsh2(qFlow * 1.15 + eddy1 * 1.35 + vec2(5.2, 8.8) + uTime * vec2(0.042, -0.048))
    ) - 0.5;
    vec2 qWarped = qFlow + eddy1 * 1.50 + eddy2 * 0.42;

    // Organic wind-gust patches (catspaws): sheltered mirror pockets vs ruffled wind tongues
    float windAmp = 0.22 + 0.78 * clamp(uWindStrength, 0.0, 1.0);
    float shoalDamp = smoothstep(0.010, 0.30, depthM);
    // Short wind ripples share a phase clock. The long bank waves above
    // supply the local change in propagation speed through the shallows.
    float dEff = 0.85;

    vec2 windPerp = vec2(-COASTAL_WIND_DIR.y, COASTAL_WIND_DIR.x);
    vec2 qGust = vec2(dot(vWorldPos.xz, COASTAL_WIND_DIR) * 0.042, dot(vWorldPos.xz, windPerp) * 0.088);
    float gustMacro = fbmMarsh(qGust - vec2(uTime * 0.032, 0.0) + eddy1 * 0.32);
    float gustDetail = fbmMarsh2(vWorldPos.xz * 0.19 - COASTAL_WIND_DIR * (uTime * 0.38));
    float exposure = smoothstep(0.04, 0.52, depthM) * (0.45 + 0.55 * smoothstep(0.0, 0.32, flowMag + 0.22));
    float catspaw = smoothstep(0.32, 0.72, gustMacro * 0.72 + gustDetail * 0.28) * exposure;
    // Lee pockets stay calm (0.15) for crisp bank reflections while breaking up sun streak; catspaws reach 1.0
    float rippleMod = windAmp * shoalDamp * mix(0.15, 1.0, catspaw);

    // 6 non-collinear short-fetch brackish wavelets (0.19m .. 1.75m), directionally footprint-filtered
    vec4 waves = vec4(0.0);
    float lostSlopeVar = 0.0;
    addBrackishWavelet(qWarped, uTime,        vec2(0.91, 0.41),  1.75, 0.0028 * rippleMod, dEff, dxzX, dxzY, waves, lostSlopeVar);
    addBrackishWavelet(qWarped, uTime * 1.04, vec2(-0.48, 0.88), 1.18, 0.0021 * rippleMod, dEff, dxzX, dxzY, waves, lostSlopeVar);
    addBrackishWavelet(qWarped, uTime * 1.09, vec2(0.26, -0.97), 0.78, 0.0015 * rippleMod, dEff, dxzX, dxzY, waves, lostSlopeVar);
    addBrackishWavelet(qWarped, uTime * 1.15, vec2(-0.87, -0.49),0.48, 0.0010 * rippleMod, dEff, dxzX, dxzY, waves, lostSlopeVar);
    addBrackishWavelet(qWarped, uTime * 1.21, vec2(0.64, -0.77), 0.31, 0.00065 * rippleMod, dEff, dxzX, dxzY, waves, lostSlopeVar);
    addBrackishWavelet(qWarped, uTime * 1.28, vec2(-0.18, 0.98), 0.19, 0.00042 * rippleMod, dEff, dxzX, dxzY, waves, lostSlopeVar);

    // Irregular capillary noise perturbation (3-tap forward difference for speed)
    float capFoot = mix(areaFootprint, footprint, 0.35);
    float capKeep = smoothstep(2.0, 6.0, 0.26 / capFoot);
    float capEps = max(0.030, capFoot * 0.65);
    vec2 qCap = qWarped * 3.5 + vec2(uTime * 0.14, -uTime * 0.11);
    vec2 capSlope = vec2(0.0);
    if (capKeep > 0.005) {
        float capC = fbmMarsh2(qCap);
        float capX = (fbmMarsh2(qCap + vec2(capEps, 0.0)) - capC) / capEps;
        float capZ = (fbmMarsh2(qCap + vec2(0.0, capEps)) - capC) / capEps;
        capSlope = vec2(capX, capZ) * 0.015 * rippleMod * capKeep;
    }
    lostSlopeVar += (1.0 - capKeep) * 0.00045 * rippleMod * rippleMod;

    vec2 slopeXZ = waves.yz + capSlope;
    if (meanDepth < 2.0 && uDebugMode == 0) {
        vec3 bedNormal = computeTerrainNormal(uHeightTex, vUV, uWorldSize, uHeightScale);
        vec2 bedSlope = -bedNormal.xz / max(bedNormal.y, 0.28);
        float e = 0.13;
        float h = bankSwash(vWorldPos.xz, meanDepth, uTime, uWindStrength);
        slopeXZ += (vec2(bankSwash(vWorldPos.xz + vec2(e,0), meanDepth-e*bedSlope.x, uTime, uWindStrength),
                         bankSwash(vWorldPos.xz + vec2(0,e), meanDepth-e*bedSlope.y, uTime, uWindStrength)) - h) / e;
    }
    vec3 Nw = safeNormalize(vec3(-slopeXZ.x, 1.0, -slopeXZ.y));

    if (uDebugMode == 2) {
        fragColor = vec4(Nw * 0.5 + 0.5, shoreAlpha);
        return;
    }

    if (uDebugMode == 3) {
        vec3 cConn = mix(vec3(0.06, 0.62, 0.88), vec3(0.18, 0.94, 0.98), saturate(depthM * 1.4));
        fragColor = vec4(linearToSrgb(cConn), shoreAlpha * 0.82);
        return;
    }

    float vis = waterShadow(vWorldPos, sunDir);
    vec3 sunCol = sunColorLinear(sunDir);
    vec3 skyZenith = physicalSky(vec3(0.0, 1.0, 0.0), sunDir, uTime, false);
    vec3 skyHorizon = physicalSky(safeNormalize(vec3(-V.x, 0.12, -V.z)), sunDir, uTime, false);
    vec3 skyAmb = mix(skyHorizon, skyZenith, 0.45);

    // Exact unpolarized air-water Fresnel (1.0 -> 1.333)
    float NoV = clamp(dot(Nw, V), 0.001, 1.0);
    float F = fresnelDielectric(NoV, 1.0, 1.333);

    // Sky + true heightfield bank & reed reflection ray-march
    vec3 reflDir = reflect(-V, Nw);
    vec3 skyRefl = physicalSky(vec3(reflDir.x, max(reflDir.y, 0.004), reflDir.z), sunDir, uTime, true);
    skyRefl *= (0.84 + 0.16 * vis);

    vec4 bankRefl = traceBankAndReedReflection(
        vWorldPos + vec3(0.0, 0.015, 0.0),
        reflDir,
        sunDir,
        sunCol,
        skyAmb,
        tideH,
        invWorld,
        distToCam
    );
    float unresolvedRough = clamp(sqrt(max(lostSlopeVar, 0.0)) * 4.5 + areaFootprint * 0.12, 0.0, 0.45);
    float reflCrispness = 1.0 - smoothstep(0.14, 0.44, unresolvedRough);
    vec3 reflectedLight = mix(skyRefl, bankRefl.rgb, bankRefl.a * (0.68 + 0.32 * reflCrispness));

    // Dual-lobe sun glitter path across grazing water: crisp wavelet sparkles + subtle catspaw sheen
    vec3 H = safeNormalize(sunDir + V);
    float NoH = max(dot(Nw, H), 0.0);
    float roughMix = saturate(unresolvedRough * 1.15 + areaFootprint * 0.12);
    float coreExp = mix(1350.0, 230.0, roughMix);
    float sheenExp = mix(140.0, 36.0, roughMix);
    float coreGlint = safePow(NoH, coreExp) * mix(2.4, 0.42, roughMix);
    float catspawSheen = safePow(NoH, sheenExp) * mix(0.15, 0.09, roughMix) * (0.25 + 0.75 * catspaw);
    float spec = (coreGlint + catspawSheen) * (0.35 + 0.65 * saturate(F * 3.5)) * vis;

    // Refracted path to submerged marsh bed + brackish optical depth contrast
    float cosThetaT = sqrt(max(1.0 - (1.0 / (1.333 * 1.333)) * (1.0 - NoV * NoV), 0.05));
    float refractedPath = max(depthM, 0.0) / max(cosThetaT, 0.25);

    // Clear tea-brown/olive shallows (depthM < 0.35m) transitioning to deep cool blue-slate-teal
    const vec3 EXTINCTION = vec3(2.90, 1.85, 1.55);
    vec3 T = beerTransmittance(EXTINCTION, refractedPath);

    vec2 refractUV = clamp(vUV - Nw.xz * clamp(depthM * 0.025, 0.0, 0.012), 0.0, 1.0);
    vec3 bedAerial = srgbToLinear(texture(uAerialTex, refractUV).rgb);
    float bedFade = 1.0 - band(0.06, 0.45, capFoot);
    float siltDetail = 0.78 + 0.44 * (0.65 * fbmMarsh(vWorldPos.xz * 3.8) + 0.35 * valueNoise(vWorldPos.xz * 14.0));
    float siltDark = mix(0.66, 0.38, smoothstep(0.02, 0.30, depthM));
    vec3 bedLit = bedAerial * mix(1.0, siltDetail, bedFade) * vec3(0.48, 0.43, 0.31) * siltDark
                * (skyAmb * 0.50 + sunCol * max(sunDir.y, 0.12) * vis);

    // Organic shallow caustic shimmer (footprint-filtered, no periodic stripes)
    float caustPattern = ridgeNoise(qWarped * 2.1 - vec2(uTime * 0.22, uTime * 0.16));
    float caust = smoothstep(0.55, 0.92, caustPattern) * exp(-depthM * 4.2) * capKeep * vis;
    bedLit *= 1.0 + 0.26 * caust;

    vec3 shallowScatter = vec3(0.052, 0.058, 0.034) * (skyAmb * 0.48 + sunCol * 0.22 * (0.35 + 0.65 * vis));
    vec3 deepScatter    = vec3(0.029, 0.102, 0.168) * (skyAmb * 0.61 + sunCol * 0.19 * (0.35 + 0.65 * vis));
    vec3 scatterColor   = mix(shallowScatter, deepScatter, smoothstep(0.08, 0.58, depthM));

    vec3 transmittedLight = bedLit * T + scatterColor * (1.0 - T);
    vec3 waterCol = reflectedLight * F + transmittedLight * (1.0 - F) + sunCol * spec;

    // Occasional flecks on the incoming shoulder, broken up along each crest.
    float crest = smoothstep(0.034, 0.090, vWorldPos.y - tideH);
    float flecks = smoothstep(0.68, 0.82, fbmMarsh2(vWorldPos.xz * 1.75 - COASTAL_WIND_DIR * uTime * 0.19));
    float shoreFoam = crest * flecks * (1.0 - smoothstep(0.12, 0.38, depthM)) * 0.22;

    // Subtle wind-streaked micro-foam only in active flow/gusts
    vec2 streakCoord = vec2(dot(vWorldPos.xz, COASTAL_WIND_DIR) * 0.55 - uTime * 0.18,
                            dot(vWorldPos.xz, windPerp) * 2.8);
    float streakNoise = fbmMarsh2(streakCoord + eddy1 * 0.6);
    float activeGust = smoothstep(0.50, 0.92, uWindStrength) * smoothstep(0.48, 0.85, catspaw + flowMag * 0.45) * smoothstep(0.16, 0.45, depthM);
    float windStreakFoam = activeGust * smoothstep(0.69, 0.88, streakNoise) * 0.032;

    float foamMask = saturate(shoreFoam + windStreakFoam);
    vec3 foamCol = vec3(0.76, 0.72, 0.64) * (skyAmb * 0.58 + sunCol * max(sunDir.y, 0.15) * vis);
    waterCol = mix(waterCol, foamCol, foamMask);

    // Aerial perspective
    vec3 rd = safeNormalize(vWorldPos - uCameraPos);
    waterCol = aerialPerspective(waterCol, rd, distToCam, sunDir, uTime);

    if (uDebugMode == 7) {
        waterCol = vec3(0.18) * (skyAmb * 0.5 + sunCol * 0.4 * vis) + sunCol * spec * 0.5;
    }

    waterCol = tonemapAgX(waterCol * uExposure);
    waterCol = linearToSrgb(clamp(waterCol, 0.0, 1.0));
    waterCol += ditherTPDF(gl_FragCoord.xy, uFrame);

    fragColor = vec4(clamp(waterCol, 0.0, 1.0), shoreAlpha);
}
`,Ze=`#version 300 es
// Credits: https://github.com/gokayfem/shader-skills (foliage.glsl, hash.glsl),
//          https://github.com/gokayfem/glsl-studies (08_tidal_marsh.glsl, 33_wet_slate_reed_bank.glsl)
precision highp float;
precision highp int;

//#include "common.glsl"

// Per-vertex 3-strata clump template attributes (interleaved stride 6)
layout(location = 0) in vec3 aLocalPos;    // x: side [-1,1], y: heightFrac [0,1], z: partType (0=blade/thatch, 1=stem, 2=panicle)
layout(location = 1) in vec3 aBladeParam;  // x: azimuthRad, y: archAmount (>0.72 = basal thatch skirt), z: bladeSeed [0,1]

// Per-instance clump attributes
layout(location = 2) in vec4 aInstanceData; // xy: uv in [0,1], z: seed [0,1], w: baseScale (<0.50 = shoreline wrack/sedge micro-tuft)

uniform sampler2D uHeightTex;
uniform sampler2D uHydroTex;
uniform sampler2D uHabitatTex;

uniform vec3 uCameraPos;
uniform float uWorldSize;
uniform float uHeightScale;
uniform float uTideLevel;
uniform float uTime;
uniform float uWindStrength;
uniform vec2 uWindDir;
uniform mat4 uViewProj;
uniform int uDebugMode;

out vec2 vUV;
out vec3 vWorldPos;
out vec3 vNormal;
out float vHeightFrac;
out vec2 vPartLocal;
out float vPartType;
out float vIsBasal;
out float vWetness;
out float vSeed;
out float vSubmerged;
out float vAO;
out float vDistCam;

void main() {
    // Hide reeds on diagnostic map views (Elevation, Connected Water, Wetness, Wear/Dep/Flow, Macro Aerial)
    if (uDebugMode == 1 || uDebugMode == 3 || uDebugMode == 4 || uDebugMode == 5 || uDebugMode == 6) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
    }

    vec2 uv = aInstanceData.xy;
    float seed = aInstanceData.z;
    float baseScale = aInstanceData.w;
    bool isMicroTuft = baseScale < 0.50;

    vec2 hc = sampleHeightAndCut16(uHeightTex, uv);
    float hNorm = hc.x;
    float cutMask = hc.y;
    vec4 hydro = texture(uHydroTex, uv);
    float floodDepthM = hydro.r * 0.25 * uHeightScale;
    float wetness = hydro.g;
    float conn = hydro.b;
    vec4 habitat = texture(uHabitatTex, uv);
    float reedMask = habitat.r;
    float ao = habitat.b;

    float minHabitat = isMicroTuft ? 0.05 : 0.24;
    if (cutMask > 0.22 || reedMask < minHabitat || (conn > 0.25 && floodDepthM > 0.95)) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
    }

    vec3 rootWorld = vec3(
        (uv.x - 0.5) * uWorldSize,
        hNorm * uHeightScale - 0.03,
        (uv.y - 0.5) * uWorldSize
    );

    float distToCam = length(uCameraPos - rootWorld);

    // Smooth distance LOD culling (anti-shimmer): thin 78% of clumps gracefully over 110..195m
    float lodRand = hash12(vec2(seed * 419.2, baseScale * 83.7));
    float cullStart = isMicroTuft ? 32.0 : mix(110.0, 175.0, lodRand);
    float cullEnd = isMicroTuft ? 58.0 : (cullStart + 25.0);
    float lodScale = (!isMicroTuft && lodRand < 0.22)
        ? (1.0 - smoothstep(190.0, 245.0, distToCam))
        : (1.0 - smoothstep(cullStart, cullEnd, distToCam));
    float liveRange = 22.0 + 85.0 * seed * seed * seed;
    lodScale *= 1.0 - smoothstep(liveRange - 7.0, liveRange, distToCam);

    // Near-camera lens keep-out: never allow blades to stab the camera lens in any view
    vec2 camDeltaXZ = rootWorld.xz - uCameraPos.xz;
    float camDistXZ = length(camDeltaXZ);
    float lowCamMask = 1.0 - smoothstep(2.2, 4.5, abs(uCameraPos.y - rootWorld.y));
    float camClear = mix(1.0, smoothstep(1.30, 2.05, camDistXZ), lowCamMask);
    lodScale *= camClear;

    if (lodScale <= 0.01) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
    }

    float partType = aLocalPos.z;
    float hFrac = clamp(aLocalPos.y, 0.0, 1.0);
    float bladeSeed = aBladeParam.z;
    float archParam = aBladeParam.y;
    bool isBasal = (partType < 0.5 && archParam > 0.72);

    // Selective seed plumes: only ~34% of normal clumps carry nodding panicles (never on micro-tufts)
    float plumeKeep = hash12(vec2(seed * 503.1, bladeSeed * 17.7));
    bool showPlume = (!isMicroTuft) && (plumeKeep < 0.34);
    if (partType >= 1.5 && !showPlume) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
    }

    float rRand1 = hash12(vec2(seed * 127.1, 11.3));
    float rRand2 = hash12(vec2(seed * 311.7, 29.9));

    float effScale = isMicroTuft ? clamp(baseScale * 1.15, 0.30, 0.55) : clamp(baseScale, 0.68, 1.24);
    float habGrow = isMicroTuft ? 1.0 : smoothstep(0.22, 0.58, reedMask);
    float clumpH = mix(0.76, 1.24, rRand1)
                 * effScale
                 * habGrow
                 * (1.0 - smoothstep(0.08, 0.22, cutMask))
                 * lodScale;

    float az = aBladeParam.x + seed * TAU;
    vec2 bladeDir = vec2(cos(az), sin(az));
    vec2 sideDir = vec2(-bladeDir.y, bladeDir.x);

    // Tussock root spread: dense overlapping core (~0.04..0.14m radius)
    float radialSeed = hash12(vec2(seed * 89.3, bladeSeed * 137.1));
    float tangSeed = hash12(vec2(seed * 251.7, bladeSeed * 67.9)) - 0.5;
    float rootSpread = (partType > 0.5 ? 0.045 : (isBasal ? 0.095 : 0.085)) * (0.20 + 0.80 * radialSeed);
    vec2 rootXZ = bladeDir * rootSpread + sideDir * (tangSeed * 0.065);

    // Sub-pixel distance width stabilizer for surviving mid/far clumps
    float pxStabilize = 1.0 + smoothstep(28.0, 145.0, distToCam) * 0.85;

    float plantHFrac = hFrac;
    float localH = 0.0;
    float arch = 0.0;
    float droop = 0.0;
    float windFlex = 1.0;
    vec2 crossXZ = vec2(0.0);
    vec3 geomNormalHint = vec3(0.0);

    if (partType < 0.5 && isBasal) {
        // Stratum 1: Basal thatch & mud-stained skirt (0.14-0.40m, splayed 50-80 deg across the mud)
        float thatchTone = hash12(vec2(seed * 61.7, bladeSeed * 37.3));
        float thatchH = mix(0.14, 0.40, thatchTone) * clamp(effScale, 0.65, 1.15) * lodScale;
        float halfW = mix(0.007, 0.012, hash12(vec2(seed * 179.3, bladeSeed * 47.1)))
                    * clamp(effScale, 0.80, 1.15) * pxStabilize;
        float widthProfile = (1.0 - smoothstep(0.25, 1.0, hFrac)) * (0.65 + 0.35 * sin(min(hFrac * PI + 0.4, PI)));
        halfW *= max(widthProfile, 0.06);

        crossXZ = sideDir * (aLocalPos.x * halfW);
        localH = thatchH * hFrac * 0.68;
        arch = archParam * thatchH * safePow(hFrac, 1.28) * (isMicroTuft ? 1.25 : 1.0);
        droop = -0.34 * thatchH * safePow(hFrac, 1.85);
        windFlex = 0.24;
        geomNormalHint = vec3(sideDir.x * aLocalPos.x * 0.18, 0.25, sideDir.y * aLocalPos.x * 0.18);
    } else if (partType < 0.5) {
        // Stratum 2: Curved arching cordgrass blades (0.011-0.022m width, 0.45-1.05m height)
        float bladeTone = hash12(vec2(seed * 73.1, bladeSeed * 41.7));
        float bladeH = clumpH * mix(0.52, 0.96, bladeTone);
        float halfW = mix(0.0055, 0.011, hash12(vec2(seed * 197.3, bladeSeed * 53.1)))
                    * clamp(effScale, 0.78, 1.12) * pxStabilize;
        float widthProfile = (1.0 - smoothstep(0.18, 1.0, hFrac))
                           * (0.52 + 0.48 * sin(min(hFrac * PI + 0.35, PI)));
        halfW *= max(widthProfile, 0.04);

        crossXZ = sideDir * (aLocalPos.x * halfW);
        localH = bladeH * hFrac;
        float effArch = archParam * (isMicroTuft ? 1.35 : 1.0);
        arch = effArch * bladeH * safePow(hFrac, 1.65);
        droop = -0.18 * bladeH * safePow(hFrac, 2.70);
        windFlex = 1.0;
        geomNormalHint = vec3(sideDir.x * aLocalPos.x * 0.24, 0.0, sideDir.y * aLocalPos.x * 0.24);
    } else if (partType < 1.5) {
        // Slender culm / stem
        float stemScale = hash12(vec2(seed * 149.7, bladeSeed * 29.3));
        float stemH = clumpH * mix(0.76, 1.02, stemScale) * (showPlume ? 1.0 : 0.78);
        float halfW = mix(0.0038, 0.0055, hash12(vec2(seed * 211.9, bladeSeed * 17.3)))
                    * clamp(effScale, 0.80, 1.12) * pxStabilize;
        halfW *= mix(1.0, 0.45, hFrac);

        crossXZ = sideDir * (aLocalPos.x * halfW);
        localH = stemH * hFrac;
        arch = archParam * stemH * safePow(hFrac, 1.55);
        droop = -0.05 * stemH * safePow(hFrac, 2.4);
        windFlex = 0.58;
    } else {
        // Stratum 3: Slender, tapering, slightly nodding golden-amber seed plume (0.013-0.023m max width)
        float stemScale = hash12(vec2(seed * 149.7, bladeSeed * 29.3));
        float stemH = clumpH * mix(0.76, 1.02, stemScale);
        plantHFrac = mix(0.79, 1.03, hFrac);

        // Slender lanceolate plume profile (widest near lower-third, fine tapered wisp at apex)
        float plumeProfile = sin(safePow(hFrac, 0.62) * PI) * mix(1.0, 0.45, hFrac);
        float spikeSerration = 0.70 + 0.30 * cos(hFrac * 24.0 + bladeSeed * TAU);
        float halfW = mix(0.0065, 0.0115, rRand2)
                    * clamp(effScale, 0.80, 1.10)
                    * max(plumeProfile * spikeSerration, 0.05)
                    * pxStabilize;

        float twist = hFrac * 2.2 + bladeSeed * TAU;
        vec2 panSideDir = bladeDir * cos(twist) + sideDir * sin(twist);
        vec2 panDepthDir = vec2(-panSideDir.y, panSideDir.x);

        crossXZ = panSideDir * (aLocalPos.x * halfW)
                + panDepthDir * ((1.0 - abs(aLocalPos.x)) * halfW * 0.65);

        // Nodding arch & gentle downward droop along the plume
        float nodOut = 0.095 * clumpH * safePow(hFrac, 1.75);
        float nodDrop = -0.075 * clumpH * safePow(hFrac, 2.05);
        localH = stemH * plantHFrac;
        arch = archParam * stemH * safePow(plantHFrac, 1.55) + nodOut;
        droop = -0.05 * stemH * safePow(plantHFrac, 2.4) + nodDrop;
        windFlex = 0.58 + 0.28 * hFrac;
        geomNormalHint = vec3(
            panSideDir.x * aLocalPos.x * 0.40 + panDepthDir.x * (1.0 - abs(aLocalPos.x)) * 0.32,
            0.0,
            panSideDir.y * aLocalPos.x * 0.40 + panDepthDir.y * (1.0 - abs(aLocalPos.x)) * 0.32
        );
    }

    // Coherent traveling wind gust waves synced with uWindStrength / uWindDir
    vec2 windDir = safeNormalize2(uWindDir);
    float windAmp = clamp(uWindStrength, 0.0, 1.0);
    float gustWarp = (valueNoise(rootWorld.xz * 0.045) - 0.5) * 1.4;
    float wavePhase = dot(rootWorld.xz, windDir) * 0.072 + dot(rootWorld.xz, vec2(-windDir.y, windDir.x)) * 0.022 + gustWarp;
    float gustSec = uTime - wavePhase * 1.55;
    vec3 gust = foliageWindGust(gustSec, 4.6, windAmp, seed * TAU);

    // High-frequency tip flutter attenuates with distance to eliminate far shimmer
    float nearDetailFade = 1.0 - smoothstep(42.0, 115.0, distToCam);
    float microFlutter = sin(uTime * 5.6 + seed * 19.0 + bladeSeed * 8.3 + rootWorld.x * 0.65)
                       * (partType > 1.5 ? 0.070 : 0.040) * windAmp * nearDetailFade;

    vec2 bendDir = windDir * gust.x + vec2(-windDir.y, windDir.x) * (0.26 * gust.y + microFlutter);

    // Subtle outward camera parting in 1.30..2.10m ring
    if (lowCamMask > 0.01 && camDistXZ < 2.15 && camDistXZ > 0.01) {
        vec2 awayCam = safeNormalize2(camDeltaXZ);
        bendDir += awayCam * (1.0 - smoothstep(1.30, 2.15, camDistXZ)) * lowCamMask * 0.55;
    }

    float bendFactor = plantHFrac * plantHFrac * windFlex;
    vec2 windXZ = bendDir * (0.42 * clumpH) * bendFactor;
    float windDrop = -0.15 * dot(windXZ, windXZ) / max(clumpH, 0.25);

    vec3 localOffset = vec3(
        rootXZ.x + bladeDir.x * arch + crossXZ.x + windXZ.x,
        localH + droop + windDrop,
        rootXZ.y + bladeDir.y * arch + crossXZ.y + windXZ.y
    );

    vec3 worldPos = rootWorld + localOffset;

    vec3 upTangent = safeNormalize(vec3(
        bladeDir.x * archParam * 1.45 + bendDir.x * 0.85 * plantHFrac * windFlex,
        1.0,
        bladeDir.y * archParam * 1.45 + bendDir.y * 0.85 * plantHFrac * windFlex
    ));
    vec3 sideTangent = vec3(sideDir.x, 0.0, sideDir.y);
    vec3 n = safeNormalize(cross(sideTangent, upTangent) + geomNormalHint);
    if (n.y < 0.0) n = -n;

    vUV = uv;
    vWorldPos = worldPos;
    vNormal = n;
    vHeightFrac = clamp(plantHFrac, 0.0, 1.0);
    vPartLocal = vec2(aLocalPos.x, hFrac);
    vPartType = partType;
    vIsBasal = isBasal ? 1.0 : 0.0;
    vWetness = wetness;
    vSeed = seed + bladeSeed * 0.31;
    vSubmerged = (conn > 0.15 && worldPos.y < uTideLevel * uHeightScale) ? 1.0 : 0.0;
    vAO = ao;
    vDistCam = distToCam;

    gl_Position = uViewProj * vec4(worldPos, 1.0);
}
`,je=`#version 300 es
// Credits: https://github.com/gokayfem/shader-skills (shading.glsl, tonemap.glsl, post.glsl),
//          https://github.com/gokayfem/glsl-studies (08_tidal_marsh.glsl, 33_wet_slate_reed_bank.glsl)
precision highp float;
precision highp int;

//#include "common.glsl"

in vec2 vUV;
in vec3 vWorldPos;
in vec3 vNormal;
in float vHeightFrac;
in vec2 vPartLocal;
in float vPartType;
in float vIsBasal;
in float vWetness;
in float vSeed;
in float vSubmerged;
in float vAO;
in float vDistCam;

uniform sampler2D uAerialTex;

uniform vec3 uCameraPos;
uniform vec3 uSunDir;
uniform float uTime;
uniform float uExposure;
uniform int uFrame;
uniform int uDebugMode;

out vec4 fragColor;

void main() {
    vec3 N = safeNormalize(gl_FrontFacing ? vNormal : -vNormal);
    if (uDebugMode == 2) {
        fragColor = vec4(N * 0.5 + 0.5, 1.0);
        return;
    }

    vec3 V = safeNormalize(uCameraPos - vWorldPos);
    vec3 sunDir = safeNormalize(uSunDir);

    // Richer darker coastal palette: deep olive shoots, warm ochre/amber cordgrass, tawny straw & russet tips
    vec3 aerialCol = srgbToLinear(texture(uAerialTex, vUV).rgb);
    float ageSeed = hash12(vec2(vSeed * 193.0, 7.0));
    float tipVar = hash12(vec2(vSeed * 379.0, 23.0));

    vec3 youngRoot = vec3(0.028, 0.052, 0.012);
    vec3 youngMid  = vec3(0.095, 0.152, 0.032);
    vec3 youngTip  = vec3(0.205, 0.240, 0.058);

    vec3 ochreRoot = vec3(0.048, 0.054, 0.016);
    vec3 ochreMid  = mix(vec3(0.26, 0.175, 0.042), vec3(0.35, 0.225, 0.058), tipVar);
    vec3 ochreTip  = mix(vec3(0.44, 0.31, 0.095), vec3(0.35, 0.165, 0.052), smoothstep(0.42, 0.94, tipVar));

    vec3 strawRoot = vec3(0.058, 0.048, 0.022);
    vec3 strawMid  = vec3(0.34, 0.26, 0.110);
    vec3 strawTip  = vec3(0.47, 0.365, 0.170);

    float wYoung = 1.0 - smoothstep(0.16, 0.44, ageSeed);
    float wStraw = smoothstep(0.64, 0.90, ageSeed);
    float wOchre = max(1.0 - wYoung - wStraw, 0.0);

    vec3 rootCol = youngRoot * wYoung + ochreRoot * wOchre + strawRoot * wStraw;
    vec3 midCol  = youngMid  * wYoung + ochreMid  * wOchre + strawMid  * wStraw;
    vec3 tipCol  = youngTip  * wYoung + ochreTip  * wOchre + strawTip  * wStraw;

    vec3 reedCol = mix(rootCol, midCol, smoothstep(0.05, 0.50, vHeightFrac));
    reedCol = mix(reedCol, tipCol, smoothstep(0.55, 0.96, vHeightFrac));

    if (vIsBasal > 0.5) {
        // Stratum 1 basal thatch & mud-stained skirt: darker umber, dead straw litter & olive-brown
        vec3 thatchDark = mix(vec3(0.055, 0.042, 0.022), vec3(0.078, 0.068, 0.025), tipVar);
        vec3 thatchStraw = mix(vec3(0.21, 0.145, 0.052), vec3(0.16, 0.125, 0.042), ageSeed);
        reedCol = mix(thatchDark, thatchStraw, smoothstep(0.15, 0.85, vHeightFrac));
    } else if (vPartType > 0.5 && vPartType < 1.5) {
        // Upright culms / stems: waxy olive-amber with subtle node rings
        float nodeBand = smoothstep(0.88, 1.0, abs(cos(vHeightFrac * 22.0 + vSeed * 6.0)));
        reedCol = mix(reedCol, vec3(0.32, 0.24, 0.095), 0.35);
        reedCol *= mix(1.0, 0.68, nodeBand * 0.48);
    } else if (vPartType >= 1.5) {
        // Stratum 3 nodding seed plumes: warm tawny-amber chaff & bronze spikelets (never pale cream)
        float localY = vPartLocal.y;
        float localX = abs(vPartLocal.x);
        float spikeNoise = valueNoise(vec2(vPartLocal.x * 10.0 + vSeed * 31.0, localY * 28.0));
        float floret = 0.5 + 0.5 * cos((localY * 18.0 - localX * 4.5) * TAU + vSeed * 14.0);
        float chaffMask = saturate(0.55 * floret + 0.45 * spikeNoise);

        vec3 chaffDark = vec3(0.15, 0.088, 0.032);
        vec3 plumeAmber = mix(vec3(0.42, 0.28, 0.095), vec3(0.52, 0.37, 0.135), tipVar);
        reedCol = mix(chaffDark, plumeAmber, smoothstep(0.18, 0.85, chaffMask));
        float spine = 1.0 - smoothstep(0.0, 0.32, localX);
        reedCol *= mix(1.0, 0.72, spine * 0.55);
    } else {
        // Leaf blade midrib shading & subtle edge translucency
        float midrib = 1.0 - smoothstep(0.0, 0.22, abs(vPartLocal.x));
        float bladeEdge = smoothstep(0.55, 1.0, abs(vPartLocal.x));
        reedCol *= mix(1.0, 0.80, midrib * 0.38);
        reedCol *= mix(1.0, 1.10, bladeEdge * 0.32);
    }

    // Distance color stabilization: blend smoothly toward underlying aerial marsh sward at far distances
    float distBlend = smoothstep(70.0, 185.0, vDistCam);
    reedCol = mix(reedCol, aerialCol * 0.96, mix(0.10, 0.66, distBlend));

    // Dark wet mud-soaked bases from tidal wetness & capillary moisture
    float baseWet = smoothstep(0.42, 0.0, vHeightFrac) * saturate(vWetness + 0.32 * vSubmerged + 0.22);
    if (vIsBasal > 0.5) baseWet = max(baseWet, smoothstep(0.90, 0.15, vHeightFrac) * 0.48);
    reedCol = mix(reedCol, vec3(0.028, 0.024, 0.016), baseWet * 0.72);

    // Deepened basal sheath & interior tussock AO (0.16..1.0)
    float rootAO = mix(0.16, 1.0, smoothstep(0.0, 0.52, vHeightFrac)) * mix(0.32, 1.0, vAO);
    if (vIsBasal > 0.5) rootAO *= mix(0.62, 0.92, vHeightFrac);

    vec3 sunCol = sunColorLinear(sunDir);
    vec3 skyAmb = physicalSky(vec3(0.0, 1.0, 0.0), sunDir, uTime, false);
    float wrap = saturate((dot(N, sunDir) + 0.38) / 1.38);
    vec3 diff = reedCol * (skyAmb * (0.44 + 0.56 * max(N.y, 0.0)) + sunCol * wrap * 0.88) * rootAO;

    // Smooth anti-shimmer attenuation past 65..165m
    float shimmerDamp = 1.0 - smoothstep(65.0, 165.0, vDistCam);

    // Warm backlit golden-amber translucency (kept tawny on plumes so they never blow out pale)
    float viewSun = saturate(dot(-V, sunDir));
    float sssBoost = vPartType >= 1.5 ? 0.85 : (vIsBasal > 0.5 ? 0.42 : (vPartType < 0.5 ? 1.05 : 0.62));
    vec3 sssTint = vPartType >= 1.5 ? vec3(1.38, 0.98, 0.36) : vec3(1.45, 1.12, 0.40);
    vec3 sss = reedCol * sssTint * safePow(viewSun, 2.3) * 0.88 * sssBoost * (0.25 + 0.75 * vHeightFrac) * shimmerDamp * rootAO;

    // Grazing rim + wet base sheen
    vec3 rim = sunCol * safePow(1.0 - abs(dot(V, N)), 2.5) * safePow(viewSun, 1.5) * 0.26 * shimmerDamp * rootAO;
    vec3 wetSheen = sunCol * safePow(max(dot(N, safeNormalize(sunDir + V)), 0.0), 36.0) * baseWet * 0.28 * shimmerDamp;

    vec3 color = diff + sss + rim + wetSheen;
    if (uDebugMode == 7) {
        color = vec3(0.42) * (skyAmb * 0.5 + sunCol * wrap * 0.85) * rootAO;
    }

    vec3 rd = safeNormalize(vWorldPos - uCameraPos);
    color = aerialPerspective(color, rd, vDistCam, sunDir, uTime);
    color = tonemapAgX(color * uExposure);
    color = linearToSrgb(clamp(color, 0.0, 1.0));
    color += ditherTPDF(gl_FragCoord.xy, uFrame);

    fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;function De(s){let t=s>>>0;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function ue(s,t){let e=Math.imul(s,374761393)+Math.imul(t,668265263)+1369950691;return e=Math.imul(e^e>>>13,1274126177),((e^e>>>16)>>>0)/4294967296}function pe(s,t){const e=Math.floor(s),n=Math.floor(t),a=s-e,o=t-n,r=a*a*(3-2*a),i=o*o*(3-2*o),h=ue(e,n),m=ue(e+1,n),l=ue(e,n+1),u=ue(e+1,n+1);return h+(m-h)*r+(l-h)*i+(h-m-l+u)*r*i}function Te(s,t){const e=.8*s-.6*t,n=.6*s+.8*t;return .55*pe(s,t)+.3*pe(e*2.07+13.7,n*2.07+5.3)+.15*pe(s*4.19-7.1,t*4.19+19.4)}function Ke(){const t=[],e=[];let n=0;const a=(c,d,f,g,v,p)=>(t.push(c,d,f,g,v,p),n++),o=(c,d,f,g,v)=>{const p=n;for(let x=0;x<=c;x++){const b=x/c;a(-1,b,d,f,g,v),a(1,b,d,f,g,v)}for(let x=0;x<c;x++){const b=p+x*2,P=b+1,D=b+2,T=b+3;e.push(b,D,P,P,D,T)}},r=De(49734321),i=2.399963229728653,h=9;for(let c=0;c<h;c++){const d=((c/h*Math.PI*2+(r()-.5)*.42)%(Math.PI*2)+Math.PI*2)%(Math.PI*2),f=.85+.6*r(),g=(c+.25+.5*r())/h;o(3,0,d,f,g)}const m=16;for(let c=0;c<m;c++){const d=((c*i+.5+(r()-.5)*.32)%(Math.PI*2)+Math.PI*2)%(Math.PI*2),g=c<5?.18+.14*r():.3+.34*r(),v=(c+.2+.6*r())/m;o(4,0,d,g,v)}const l=2,u=4;for(let c=0;c<l;c++){const d=((c*Math.PI+.65+(r()-.5)*.55)%(Math.PI*2)+Math.PI*2)%(Math.PI*2),f=.07+.11*r(),g=.18+c*.48+.16*r();o(3,1,d,f,g);const v=n;for(let p=0;p<=u;p++){const x=p/u;a(-1,x,2,d,f,g),a(0,x,2,d,f,g),a(1,x,2,d,f,g)}for(let p=0;p<u;p++){const x=v+p*3,b=x+1,P=x+2,D=x+3,T=x+4,R=x+5;e.push(x,D,b,b,D,T),e.push(b,T,P,P,T,R)}}return{vertexData:new Float32Array(t),indices:new Uint16Array(e),strideFloats:6}}function ge(s,t){return s?Array.isArray(s)&&s.length>=2?[s[0],s[1]]:typeof s.u=="number"&&typeof s.v=="number"?[s.u,s.v]:t:t}function $e(s,t=34e3){var X,U,O,E;const e=s.N,n=((X=s.meta)==null?void 0:X.worldSizeM)??450,a=De(1369950691),o=ge((U=s.meta)==null?void 0:U.creekForkUV,[.44,.5]),r=[.398,.556],i=[.364,.486],h=ge((O=s.meta)==null?void 0:O.reedViewTargetUV,[.32,.48]),l=2.25/n,u=[r,i,h];if(Array.isArray((E=s.meta)==null?void 0:E.cameraKeepouts))for(const w of s.meta.cameraKeepouts)u.push(ge(w,i));const c=(w,y)=>{for(let k=0;k<u.length;k++)if(Math.hypot(w-u[k][0],y-u[k][1])<l)return!0;return!1},d=(w,y)=>w>.402&&w<.432&&y>.485&&y<.562,f=(w,y,k)=>{const H=Math.max(0,Math.min(e-1,Math.round(y*(e-1)))),z=Math.max(0,Math.min(e-1,Math.round(k*(e-1))));return w[z*e+H]},g=new Float32Array(e*e),v=[[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]],p=[],x=[],b=[],P=[];for(let w=2;w<e-2;w++){const y=w/(e-1),k=w*e;for(let H=2;H<e-2;H++){const z=k+H,N=s.reedMask[z],V=s.waterMask[z],I=s.leveeMask[z],L=s.height[z];if(V>.22||I>.74)continue;let G=0;for(let $=0;$<8;$++){const Se=Math.max(0,Math.min(e-1,Math.round(H+v[$][0]*3))),we=Math.max(0,Math.min(e-1,Math.round(w+v[$][1]*3)))*e+Se;(s.waterMask[we]>.35||s.height[we]<.25)&&(G+=1);const ke=Math.max(0,Math.min(e-1,Math.round(H+v[$][0]*7))),ye=Math.max(0,Math.min(e-1,Math.round(w+v[$][1]*7)))*e+ke;(s.waterMask[ye]>.35||s.height[ye]<.25)&&(G+=.5)}const Y=Math.min(1,G/5.5);if(g[z]=Y,Y>.45&&N>=.05&&N<=.54&&L>=.209&&L<=.41&&P.push(z),N<.28)continue;const Z=H/(e-1),K=Te(Z*17.5+3.1,y*17.5+7.4),ne=Te(Z*54+11.7,y*54+2.3),re=.64*K+.36*ne,ee=.5-.19*Y;if(re<ee)continue;const te=Math.min(1,(re-ee)/.24),ae=Math.hypot(Z-o[0],y-o[1]),oe=ae<.24?1+1.4*(1-ae/.24):1,me=1-Math.max(0,(I-.35)/.4)*.72,ie=(.3+1.75*Y+.85*N)*(.35+.65*te)*oe*me;ie>.08&&(p.push(z),x.push(ie),Y>.35&&ae<.28&&b.push(z))}}if(p.length<150)for(let w=2;w<e-2;w++){const y=w*e;for(let k=2;k<e-2;k++){const H=y+k;s.reedMask[H]>.16&&s.waterMask[H]<.32&&(p.push(H),x.push(1))}}if(p.length===0)return{instanceData:new Float32Array(0),count:0};const D=new Float64Array(x.length);let T=0;for(let w=0;w<x.length;w++)T+=x[w],D[w]=T;const R=()=>{const w=a()*T;let y=0,k=D.length-1;for(;y<k;){const H=y+k>>>1;D[H]<w?y=H+1:k=H}return p[y]},A=[],S=(w,y,k=1,H=!1)=>{if(w<.003||w>.997||y<.003||y>.997||c(w,y)||!H&&d(w,y))return!1;const z=f(s.waterMask,w,y),N=f(s.reedMask,w,y),V=f(s.leveeMask,w,y),I=H?.05:.24;if(z>.24||N<I||V>.78)return!1;const L=a();let G;if(H)G=.28+.17*a();else{const Y=f(g,w,y),Z=.72+.42*a(),K=(.82+.24*Y)*(1-Math.max(0,V-.4)*.35);G=Math.max(.56,Math.min(1.22,Z*K*k))}return A.push(w,y,L,G),!0},F=[];for(let w=Math.floor(.514*(e-1));w<=Math.ceil(.556*(e-1));w++)for(let y=Math.floor(.372*(e-1));y<=Math.ceil(.401*(e-1));y++){const k=y/(e-1),H=w/(e-1);if(c(k,H))continue;const z=k-r[0],N=H-r[1],V=z*.308+N*-.951,I=z*.951+N*.308;if(V>-.002&&I<.003){const L=w*e+y;s.reedMask[L]>.28&&s.waterMask[L]<.2&&F.push([k,H])}}for(let w=0;w<160&&F.length>0;w++){const[y,k]=F[Math.floor(a()*F.length)],H=5+Math.floor(a()*4),z=.22+.48*a();for(let N=0;N<H;N++){const V=a()*Math.PI*2,I=z*Math.sqrt(a());S(y+Math.cos(V)*I/n,k+Math.sin(V)*I/n,.96)}}const M=[],C=[[.345,.374,.455,.485],[.368,.396,.495,.53]];for(const[w,y,k,H]of C)for(let z=Math.floor(k*(e-1));z<=Math.ceil(H*(e-1));z++)for(let N=Math.floor(w*(e-1));N<=Math.ceil(y*(e-1));N++){const V=N/(e-1),I=z/(e-1);if(c(V,I))continue;const L=z*e+N;s.reedMask[L]>.28&&s.waterMask[L]<.2&&M.push([V,I])}for(let w=0;w<150&&M.length>0;w++){const[y,k]=M[Math.floor(a()*M.length)],H=5+Math.floor(a()*4),z=.22+.52*a();for(let N=0;N<H;N++){const V=a()*Math.PI*2,I=z*Math.sqrt(a());S(y+Math.cos(V)*I/n,k+Math.sin(V)*I/n,.95)}}const W=Math.min(2700,P.length*3);for(let w=0;w<W&&P.length>0;w++){const y=P[Math.floor(a()*P.length)],k=y%e,H=y/e|0,z=(k+a())/(e-1),N=(H+a())/(e-1);S(z,N,.4,!0)}const _=Math.max(29e3,Math.min(4e4,t));let q=0;for(;A.length/4<_&&q<_*3;){q++;const y=b.length>40&&a()<.24?b[Math.floor(a()*b.length)]:R(),k=y%e,H=y/e|0,z=(k+.15+.7*a())/(e-1),N=(H+.15+.7*a())/(e-1),V=4+Math.floor(a()*5),I=.3+.72*a(),L=.86+.24*a();for(let G=0;G<V&&A.length/4<_;G++){const Y=a()*Math.PI*2,Z=I*Math.sqrt(a()),K=z+Math.cos(Y)*Z/n,ne=N+Math.sin(Y)*Z/n;S(K,ne,L,!1)}}return{instanceData:new Float32Array(A),count:A.length/4}}function Q(s){return s.replace('//#include "common.glsl"',We).replace('//#include "marsh-horizon.glsl"',Ve).replace('//#include "strand-floor.glsl"',Be)}function Qe(s){return new Promise((t,e)=>{const n=new Image;n.crossOrigin="anonymous",n.onload=()=>t(n),n.onerror=a=>e(new Error(`Failed to load image ${s}: ${(a==null?void 0:a.message)||"load error"}`)),n.src=s})}function Je(s,t){const e=t+1,n=e*e,a=new Float32Array(n*2);let o=0;for(let c=0;c<e;c++){const d=c/t;for(let f=0;f<e;f++)a[o++]=f/t,a[o++]=d}const r=t*t*6,i=new Uint32Array(r);let h=0;for(let c=0;c<t;c++){const d=c*e,f=(c+1)*e;for(let g=0;g<t;g++){const v=d+g,p=v+1,x=f+g,b=x+1;i[h++]=v,i[h++]=x,i[h++]=p,i[h++]=p,i[h++]=x,i[h++]=b}}const m=s.createVertexArray();s.bindVertexArray(m);const l=s.createBuffer();s.bindBuffer(s.ARRAY_BUFFER,l),s.bufferData(s.ARRAY_BUFFER,a,s.STATIC_DRAW),s.enableVertexAttribArray(0),s.vertexAttribPointer(0,2,s.FLOAT,!1,0,0);const u=s.createBuffer();return s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,u),s.bufferData(s.ELEMENT_ARRAY_BUFFER,i,s.STATIC_DRAW),s.bindVertexArray(null),{vao:m,vbo:l,ibo:u,indexCount:r}}class et{constructor(t,e,n,a={}){var h,m,l;this.canvas=t,this.hydro=e,this.camera=n,this.errors=[];const o=t.getContext("webgl2",{antialias:!1,alpha:!1,powerPreference:"high-performance",preserveDrawingBuffer:!1});if(!o){const u="WebGL2 context unavailable";throw this.errors.push(u),new Error(u)}this.gl=o,this.worldSize=((h=e.meta)==null?void 0:h.worldSizeM)??450,this.heightScale=((m=e.meta)==null?void 0:m.heightScaleM)??14,this.tideLevel=((l=e.meta)==null?void 0:l.recommendedLowTide)??.14,this.sunAzimuthDeg=124,this.sunElevationDeg=18,this.windStrength=.55,this.windDir=[.86,.51],this.exposure=1.22,this.pixelBudget=1152e3,this.debugMode=0,this.frameCount=0;const r=o.getExtension("WEBGL_debug_renderer_info");this.gpuRenderer=r?o.getParameter(r.UNMASKED_RENDERER_WEBGL):o.getParameter(o.RENDERER),this.brushState={active:!1,u:.5,v:.5,radius:.036,mode:0};const i=e.N;this._heightRGBA=new Uint8Array(i*i*4),this._hydroRGBA=new Uint8Array(i*i*4),this._derivedRGBA=new Uint8Array(i*i*4),this._habitatRGBA=new Uint8Array(i*i*4),this.programs={},this.uniforms={},this.textures={},this.meshes={},this.ready=!1,this._aerialUrl=a.aerialUrl||"./assets/aerial.jpg"}async init(){const t=this.gl;this.programs.sky=this._createProgram("sky",Ue,Q(Le)),this.programs.driftwood=this._createProgram("driftwood",Q(Ie),Q(qe)),this.programs.terrain=this._createProgram("terrain",Q(Xe),Q(Oe)),this.programs.water=this._createProgram("water",Q(Ge),Q(Ye)),this.programs.reeds=this._createProgram("reeds",Q(Ze),Q(je));for(const[e,n]of Object.entries(this.programs)){if(!n)continue;const a=t.getProgramParameter(n,t.ACTIVE_UNIFORMS),o={};for(let r=0;r<a;r++){const i=t.getActiveUniform(n,r);i&&(o[i.name]=t.getUniformLocation(n,i.name))}this.uniforms[e]=o}this._buildSkyQuad(),this.meshes.driftwood=Ce(t,this.hydro),this.meshes.terrain=Je(t,256),this.meshes.water=this.meshes.terrain,this._buildReedsMesh(),this._initTextures(),await Promise.all([this._loadImageTexture(this._aerialUrl,this.textures.aerial,t.CLAMP_TO_EDGE),this._loadImageTexture("./assets/strand-surface.jpg",this.textures.strand,t.MIRRORED_REPEAT)]),this.syncHeightAndHydro(),this.ready=!0}_compileShader(t,e,n){const a=this.gl,o=a.createShader(e);if(a.shaderSource(o,n),a.compileShader(o),!a.getShaderParameter(o,a.COMPILE_STATUS)){const r=a.getShaderInfoLog(o)||"Unknown shader compile error",i=`[${t}] ${r}`;return this.errors.push(i),console.error(i),a.deleteShader(o),null}return o}_createProgram(t,e,n){const a=this.gl,o=this._compileShader(`${t}.vert`,a.VERTEX_SHADER,e),r=this._compileShader(`${t}.frag`,a.FRAGMENT_SHADER,n);if(!o||!r)return null;const i=a.createProgram();if(a.attachShader(i,o),a.attachShader(i,r),a.linkProgram(i),a.deleteShader(o),a.deleteShader(r),!a.getProgramParameter(i,a.LINK_STATUS)){const h=a.getProgramInfoLog(i)||"Unknown link error",m=`[${t}.program] ${h}`;return this.errors.push(m),console.error(m),a.deleteProgram(i),null}return i}_buildSkyQuad(){const t=this.gl,e=t.createVertexArray();t.bindVertexArray(e);const n=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,n),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),t.bindVertexArray(null),this.meshes.sky={vao:e,vbo:n}}_buildReedsMesh(){const t=this.gl,e=Ke(),{instanceData:n,count:a}=$e(this.hydro),o=e.strideFloats*4,r=t.createVertexArray();t.bindVertexArray(r);const i=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,i),t.bufferData(t.ARRAY_BUFFER,e.vertexData,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,3,t.FLOAT,!1,o,0),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,3,t.FLOAT,!1,o,12);const h=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,h),t.bufferData(t.ARRAY_BUFFER,n.byteLength,t.DYNAMIC_DRAW),t.enableVertexAttribArray(2),t.vertexAttribPointer(2,4,t.FLOAT,!1,0,0),t.vertexAttribDivisor(2,1);const m=t.createBuffer();t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,m),t.bufferData(t.ELEMENT_ARRAY_BUFFER,e.indices,t.STATIC_DRAW),t.bindVertexArray(null);const l=new Float32Array(a*3);for(let u=0;u<a;u++){const c=n[u*4],d=n[u*4+1];l.set([(c-.5)*this.worldSize,this.hydro.sampleHeight(c,d)*this.heightScale,(d-.5)*this.worldSize],u*3)}this.meshes.reeds={vao:r,vertVbo:i,instVbo:h,ibo:m,indexCount:e.indices.length,instanceCount:a,roots:l,instanceData:n,visibleData:new Float32Array(n.length),visibleCount:0,lastMatrix:new Float32Array(16)}}_updateVisibleReeds(t,e){const n=this.meshes.reeds;if(t.every((h,m)=>Math.abs(h-n.lastMatrix[m])<5e-5))return;n.lastMatrix.set(t);let a=0;const o=n.instanceData,r=n.visibleData,i=n.roots;for(let h=0;h<n.instanceCount;h++){const m=i[h*3],l=i[h*3+1],u=i[h*3+2],c=h*4,d=22+85*o[c+2]**3;if((m-e[0])**2+(l-e[1])**2+(u-e[2])**2>d*d)continue;const f=t[3]*m+t[7]*l+t[11]*u+t[15],g=t[0]*m+t[4]*l+t[8]*u+t[12],v=t[1]*m+t[5]*l+t[9]*u+t[13];if(f<-2||Math.abs(g)>f+4||Math.abs(v)>f+5)continue;const p=a++*4;r[p]=o[c],r[p+1]=o[c+1],r[p+2]=o[c+2],r[p+3]=o[c+3]}n.visibleCount=a,a&&(this.gl.bindBuffer(this.gl.ARRAY_BUFFER,n.instVbo),this.gl.bufferSubData(this.gl.ARRAY_BUFFER,0,r,0,a*4))}_createDataTexture(t,e,n=null,a=!1){const o=this.gl,r=o.createTexture();return o.bindTexture(o.TEXTURE_2D,r),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MIN_FILTER,e),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MAG_FILTER,e),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_S,o.CLAMP_TO_EDGE),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_T,o.CLAMP_TO_EDGE),o.texImage2D(o.TEXTURE_2D,0,a?o.R8:o.RGBA8,t,t,0,a?o.RED:o.RGBA,o.UNSIGNED_BYTE,n),r}_initTextures(){const t=this.hydro.N,e=t*t;for(let a=0;a<e;a++){const o=a*4;this._derivedRGBA[o]=Math.round(Math.min(1,Math.max(0,this.hydro.wear[a]))*255),this._derivedRGBA[o+1]=Math.round(Math.min(1,Math.max(0,this.hydro.deposit[a]))*255),this._derivedRGBA[o+2]=Math.round(Math.min(1,Math.max(0,this.hydro.flow[a]))*255),this._derivedRGBA[o+3]=255,this._habitatRGBA[o]=Math.round(Math.min(1,Math.max(0,this.hydro.reedMask[a]))*255),this._habitatRGBA[o+1]=Math.round(Math.min(1,Math.max(0,this.hydro.leveeMask[a]))*255),this._habitatRGBA[o+2]=Math.round(Math.min(1,Math.max(0,this.hydro.ao[a]))*255),this._habitatRGBA[o+3]=255}const n=this.gl;this.textures.height=this._createDataTexture(t,n.NEAREST,null),this.textures.hydro=this._createDataTexture(t,n.LINEAR,null),this.textures.swash=this._createDataTexture(t,n.LINEAR,null,!0),this.textures.derived=this._createDataTexture(t,n.LINEAR,this._derivedRGBA),this.textures.habitat=this._createDataTexture(t,n.LINEAR,this._habitatRGBA),this.textures.strand=n.createTexture(),this.textures.aerial=this._createDataTexture(2,n.LINEAR,new Uint8Array([128,128,100,255,128,128,100,255,128,128,100,255,128,128,100,255]))}async _loadImageTexture(t,e,n){const a=this.gl;try{const o=await Qe(t);a.bindTexture(a.TEXTURE_2D,e),a.pixelStorei(a.UNPACK_FLIP_Y_WEBGL,!1),a.texImage2D(a.TEXTURE_2D,0,a.RGBA8,a.RGBA,a.UNSIGNED_BYTE,o),a.generateMipmap(a.TEXTURE_2D),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,a.LINEAR_MIPMAP_LINEAR),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MAG_FILTER,a.LINEAR),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_S,n),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_T,n);const r=a.getExtension("EXT_texture_filter_anisotropic");if(r){const i=a.getParameter(r.MAX_TEXTURE_MAX_ANISOTROPY_EXT);a.texParameterf(a.TEXTURE_2D,r.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,i))}}catch(o){const r=`Texture load failed for ${t}: ${o.message}`;this.errors.push(r),console.error(r)}}syncHeightAndHydro(){const t=this.gl,e=this.hydro.N;this.hydro.packHeightTexture(this._heightRGBA),t.bindTexture(t.TEXTURE_2D,this.textures.height),t.texSubImage2D(t.TEXTURE_2D,0,0,0,e,e,t.RGBA,t.UNSIGNED_BYTE,this._heightRGBA),this.syncHydro()}syncHydro(){const t=this.gl,e=this.hydro.N;this.hydro.packHydroTexture(this._hydroRGBA),t.bindTexture(t.TEXTURE_2D,this.textures.hydro),t.texSubImage2D(t.TEXTURE_2D,0,0,0,e,e,t.RGBA,t.UNSIGNED_BYTE,this._hydroRGBA),this._swashRevision!==this.hydro.floodRevision&&(t.bindTexture(t.TEXTURE_2D,this.textures.swash),t.pixelStorei(t.UNPACK_ALIGNMENT,1),t.texSubImage2D(t.TEXTURE_2D,0,0,0,e,e,t.RED,t.UNSIGNED_BYTE,this.hydro.swashReach),t.pixelStorei(t.UNPACK_ALIGNMENT,4),this._swashRevision=this.hydro.floodRevision)}setTide(t){this.tideLevel=Math.max(0,Math.min(1,Number(t)||0)),this.hydro.updateFlood(this.tideLevel),this.syncHydro()}setSun(t,e){this.sunAzimuthDeg=((Number(t)||0)%360+360)%360,this.sunElevationDeg=Math.max(2,Math.min(88,Number(e)||18))}setWind(t){this.windStrength=Math.max(0,Math.min(1,Number(t)||0))}setDebugMode(t){this.debugMode=Math.max(0,Math.min(7,Math.round(Number(t)||0)))}setBrushState(t){Object.assign(this.brushState,t)}getSunDirection(){const t=this.sunAzimuthDeg*Math.PI/180,e=this.sunElevationDeg*Math.PI/180,n=Math.cos(e);return[n*Math.sin(t),Math.sin(e),n*Math.cos(t)]}resize(){const t=Math.max(1,this.canvas.clientWidth*this.canvas.clientHeight),e=Math.min(window.devicePixelRatio||1,1.6,Math.sqrt(this.pixelBudget/t)),n=Math.max(1,Math.floor(this.canvas.clientWidth*e)),a=Math.max(1,Math.floor(this.canvas.clientHeight*e));return(this.canvas.width!==n||this.canvas.height!==a)&&(this.canvas.width=n,this.canvas.height=a),{width:n,height:a}}_bindTextures(t){const e=this.gl,n=[["uHeightTex",this.textures.height,0],["uHydroTex",this.textures.hydro,1],["uAerialTex",this.textures.aerial,2],["uDerivedTex",this.textures.derived,3],["uHabitatTex",this.textures.habitat,4],["uStrandTex",this.textures.strand,5],["uSwashTex",this.textures.swash,6]];for(const[a,o,r]of n)t[a]!==void 0&&o&&(e.activeTexture(e.TEXTURE0+r),e.bindTexture(e.TEXTURE_2D,o),e.uniform1i(t[a],r))}render(t=0){if(!this.ready)return;const e=this.gl,{width:n,height:a}=this.resize(),o=n/Math.max(1,a),{eye:r,viewProj:i,invViewProj:h}=this.camera.getMatrices(o);this._updateVisibleReeds(i,r);const m=this.getSunDirection();if(this.frameCount++,e.viewport(0,0,n,a),e.clearColor(.08,.11,.14,1),e.clearDepth(1),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.enable(e.DEPTH_TEST),e.depthMask(!0),e.depthFunc(e.LESS),e.disable(e.BLEND),this.programs.terrain){const l=this.uniforms.terrain;e.useProgram(this.programs.terrain),e.uniform1f(l.uWindStrength,this.windStrength),e.enable(e.CULL_FACE),e.cullFace(e.BACK),this._bindTextures(l),e.uniformMatrix4fv(l.uViewProj,!1,i),e.uniform1f(l.uWorldSize,this.worldSize),e.uniform1f(l.uHeightScale,this.heightScale),e.uniform1f(l.uTideLevel,this.tideLevel),e.uniform1f(l.uTime,t),e.uniform1f(l.uExposure,this.exposure),e.uniform3fv(l.uCameraPos,r),e.uniform3fv(l.uSunDir,m),e.uniform1i(l.uFrame,this.frameCount),e.uniform1i(l.uDebugMode,this.debugMode),e.uniform1f(l.uBrushActive,this.brushState.active?1:0),e.uniform2f(l.uBrushUV,this.brushState.u,this.brushState.v),e.uniform1f(l.uBrushRadiusUV,this.brushState.radius),e.uniform1i(l.uBrushMode,this.brushState.mode),e.bindVertexArray(this.meshes.terrain.vao),e.drawElements(e.TRIANGLES,this.meshes.terrain.indexCount,e.UNSIGNED_INT,0)}if(this.programs.reeds&&this.meshes.reeds.instanceCount>0){const l=this.uniforms.reeds;e.useProgram(this.programs.reeds),e.disable(e.CULL_FACE),this._bindTextures(l),e.uniformMatrix4fv(l.uViewProj,!1,i),e.uniform1f(l.uWorldSize,this.worldSize),e.uniform1f(l.uHeightScale,this.heightScale),e.uniform1f(l.uTideLevel,this.tideLevel),e.uniform1f(l.uTime,t),e.uniform1f(l.uWindStrength,this.windStrength),e.uniform2fv(l.uWindDir,this.windDir),e.uniform1f(l.uExposure,this.exposure),e.uniform3fv(l.uCameraPos,r),e.uniform3fv(l.uSunDir,m),e.uniform1i(l.uFrame,this.frameCount),e.uniform1i(l.uDebugMode,this.debugMode),e.bindVertexArray(this.meshes.reeds.vao),e.drawElementsInstanced(e.TRIANGLES,this.meshes.reeds.indexCount,e.UNSIGNED_SHORT,0,this.meshes.reeds.visibleCount)}if(this.debugMode===0&&this.programs.driftwood){const l=this.uniforms.driftwood;e.useProgram(this.programs.driftwood),e.disable(e.CULL_FACE),this._bindTextures(l),e.uniformMatrix4fv(l.uViewProj,!1,i),e.uniform1f(l.uWorldSize,this.worldSize),e.uniform1f(l.uHeightScale,this.heightScale),e.uniform1f(l.uTideLevel,this.tideLevel),e.uniform1f(l.uExposure,this.exposure),e.uniform3fv(l.uCameraPos,r),e.uniform3fv(l.uSunDir,m),e.bindVertexArray(this.meshes.driftwood.vao),e.drawElements(e.TRIANGLES,this.meshes.driftwood.indexCount,e.UNSIGNED_INT,0)}if(this.programs.water){const l=this.uniforms.water;e.useProgram(this.programs.water),e.disable(e.CULL_FACE),e.depthFunc(e.LEQUAL),e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA),this._bindTextures(l),e.uniformMatrix4fv(l.uViewProj,!1,i),e.uniform1f(l.uWorldSize,this.worldSize),e.uniform1f(l.uHeightScale,this.heightScale),e.uniform1f(l.uTideLevel,this.tideLevel),e.uniform1f(l.uTime,t),e.uniform1f(l.uWindStrength,this.windStrength),e.uniform1f(l.uExposure,this.exposure),e.uniform3fv(l.uCameraPos,r),e.uniform3fv(l.uSunDir,m),e.uniform1i(l.uFrame,this.frameCount),e.uniform1i(l.uDebugMode,this.debugMode),e.bindVertexArray(this.meshes.water.vao),e.drawElements(e.TRIANGLES,this.meshes.water.indexCount,e.UNSIGNED_INT,0),e.disable(e.BLEND)}if(this.programs.sky){const l=this.uniforms.sky;e.useProgram(this.programs.sky),e.disable(e.CULL_FACE),e.depthFunc(e.LEQUAL),e.depthMask(!1),e.uniformMatrix4fv(l.uInvViewProj,!1,h),this._bindTextures(l),e.uniform3fv(l.uCameraPos,r),e.uniform1f(l.uWorldSize,this.worldSize),e.uniform1f(l.uHeightScale,this.heightScale),e.uniform1f(l.uTideLevel,this.tideLevel),e.uniform3fv(l.uSunDir,m),e.uniform1f(l.uTime,t),e.uniform1f(l.uExposure,this.exposure),e.uniform1i(l.uFrame,this.frameCount),e.uniform1i(l.uDebugMode,this.debugMode),e.uniform2f(l.uResolution,n,a),e.bindVertexArray(this.meshes.sky.vao),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.depthMask(!0)}e.bindVertexArray(null)}captureDataURL(t=0){return this.render(t),this.canvas.toDataURL("image/png")}getErrors(){return[...this.errors]}getGpuInfo(){var t;return{gpuRenderer:this.gpuRenderer||"WebGL2",reedInstanceCount:((t=this.meshes.reeds)==null?void 0:t.instanceCount)??0}}}const j=document.querySelector("canvas");function tt(s){const t=new Map,e=new Set;function n(){const[o,r]=t.values();return{x:(o.x+r.x)/2,y:(o.y+r.y)/2,span:Math.max(2,Math.hypot(r.x-o.x,r.y-o.y))}}j.addEventListener("contextmenu",o=>o.preventDefault()),j.addEventListener("pointerdown",o=>{j.focus({preventScroll:!0}),j.setPointerCapture(o.pointerId),t.set(o.pointerId,{x:o.clientX,y:o.clientY})}),j.addEventListener("pointermove",o=>{const r=t.get(o.pointerId);if(!r)return;const i=t.size===2?n():null,h=o.clientX,m=o.clientY;if(t.set(o.pointerId,{x:h,y:m}),i){const l=n();s.zoom(i.span/l.span),s.pan(i.x-l.x,l.y-i.y)}else if(t.size===1){const l=h-r.x,u=m-r.y;o.shiftKey||o.buttons&6?s.pan(-l,u):s.orbit(-l*.0045,u*.004)}});for(const o of["pointerup","pointercancel","lostpointercapture"])j.addEventListener(o,r=>t.delete(r.pointerId));j.addEventListener("wheel",o=>{o.preventDefault();const r=o.deltaMode===1?16:o.deltaMode===2?innerHeight:1;s.zoom(Math.exp(Math.max(-1,Math.min(1,o.deltaY*r*.0012))))},{passive:!1});const a=new Set(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyW","KeyA","KeyS","KeyD","Equal","Minus"]);return addEventListener("keydown",o=>{o.metaKey||o.ctrlKey||o.altKey||!a.has(o.code)||(e.add(o.code),o.preventDefault())}),addEventListener("keyup",o=>e.delete(o.code)),addEventListener("blur",()=>{e.clear(),t.clear()}),o=>{if(!e.size)return;const r=Number(e.has("ArrowRight")||e.has("KeyD"))-Number(e.has("ArrowLeft")||e.has("KeyA")),i=Number(e.has("ArrowUp")||e.has("KeyW"))-Number(e.has("ArrowDown")||e.has("KeyS"));(r||i)&&s.pan(r*o*245,i*o*245),e.has("Equal")&&s.zoom(Math.exp(-o)),e.has("Minus")&&s.zoom(Math.exp(o))}}async function nt(){const s=await be.load("./assets"),t=new Ee(s);t.setPreset("hero",!0),t.goalYaw=t.yaw+=.08,t.goalPitch=t.pitch+=.029,t.goalTarget[1]=t.target[1]+=.45;const e=.185;s.reset(e),s.step(1,e);const n=new et(j,s,t);if(n.tideLevel=e,n.setSun(134,16),n.setWind(.9),await n.init(),n.getErrors().length)throw Error(n.getErrors().join(" "));const a=tt(t);let o=0,r=16,i=0,h=0,m=0,l=0,u=-1/0;function c(d){requestAnimationFrame(c);const f=Math.min(.08,(d-(o||d))/1e3);if(o=d,!document.hidden){if(a(f),t.update(f),r+=f,n.render(r),!i){i=d;return}++h>=50&&(m=h*1e3/(d-i),m<54?(n.pixelBudget=Math.max(17e4,n.pixelBudget*.78),l=0,u=d):(l=m>58?l+1:0,l>=6&&d-u>8e3&&(n.pixelBudget=Math.min(19e5,n.pixelBudget*1.08),l=0)),h=0,i=d)}}document.addEventListener("visibilitychange",()=>{o=0,i=0,h=0}),j.dataset.ready="true",window.marshStatus=()=>({fps:m,width:j.width,height:j.height,frames:n.frameCount,clumps:n.meshes.reeds.visibleCount,yaw:t.yaw,distance:t.distance,target:[...t.target]}),requestAnimationFrame(c)}j.addEventListener("webglcontextrestored",()=>location.reload());j.addEventListener("webglcontextlost",s=>s.preventDefault());nt().catch(s=>{console.error(s);const t=document.createElement("p");t.id="issue",t.role="alert",t.textContent="The marsh could not start. Enable WebGL 2 and reload this page.",document.body.append(t)});
