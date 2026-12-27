import{THREE as a,studioEnv as I,mkCanvas as P,tex as R,normalFrom as G,rnd as H,clamp as L}from"./core.js";import T from"./shirt-data.js";import x from"./hd-data.js";const k=r=>{const e=Uint8Array.from(atob(r),o=>o.charCodeAt(0));return new Int16Array(e.buffer)},g=r=>Float32Array.from(k(r),e=>e/2e4),z=.345;function S(r,e,o){const t=new a.BufferGeometry,c=k(r.i);return t.setIndex(new a.BufferAttribute(new Uint16Array(c.buffer),1)),t.setAttribute("position",new a.BufferAttribute(e,3)),t.setAttribute("uv",new a.BufferAttribute(g(r.uv),2)),t.setAttribute("trim",new a.BufferAttribute(g(r.s),3)),t.setAttribute("ex",new a.BufferAttribute(o?g(o):new Float32Array(e.length).fill(1),3)),t.computeVertexNormals(),t}const O=S(x,g(x.p[0]),x.x[0]),b=S(x,g(x.p[1]),x.x[1]);{const r=b.attributes.ex.array;for(let e=0;e<r.length;e+=3)r[e]=.62+.38*r[e]}const j=S(T.lo,g(T.lo.p[0]));function W(r,e,o){const t=b.attributes.uv,c=b.attributes.trim,s=t.count,u=new Float32Array(s*3),l=Math.cos(-o),v=Math.sin(-o),y=.178,U=.24,w=.022;for(let n=0;n<s;n++){const m=t.getX(n)-r,K=t.getY(n)-e;let d=m*l-K*v,p=m*v+K*l,B=c.getX(n)*2,A=B*.012+(B>0?.0012:-.0012);const C=Math.max(Math.abs(d)-y,0),E=Math.max(Math.abs(p)-U,0),i=Math.hypot(C,E);if(i>0){const _=C/i*Math.sign(d),F=E/i*Math.sign(p),h=Math.min(i/w,1.45),D=.012*Math.sin((d-p)*46)*L((i-.04)*9),N=w*Math.sin(h)+Math.max(0,i-h*w)*.12+D+A*Math.sin(h),V=w*(1-Math.cos(h))+Math.max(0,i-h*w)*.985;d=d-_*i+_*N,p=p-F*i+F*N,A=A*Math.cos(h)-V}u[n*3]=d,u[n*3+1]=p+z,u[n*3+2]=A}const f=new a.BufferGeometry;f.setIndex(b.index),f.setAttribute("position",new a.BufferAttribute(u,3)),f.setAttribute("uv",t),f.setAttribute("trim",c);{const n=b.attributes.ex.array.slice();for(let m=0;m<n.length;m+=3)n[m]=1;f.setAttribute("ex",new a.BufferAttribute(n,3))}return f.computeVertexNormals(),f}const $=(()=>{const r=P(256),e=r.getContext("2d");e.fillStyle="#000",e.fillRect(0,0,256,256);const o=16,t=256/o;e.lineCap="round";for(let c=-1;c<=o;c++)for(let s=0;s<o;s++)for(const u of[-1,1]){const l=(s+.5)*t,v=c*t;e.lineWidth=t*.44;const y=150+H()*90|0;e.strokeStyle=`rgb(${y},${y},${y})`,e.beginPath(),e.moveTo(l+u*t*.42,v),e.quadraticCurveTo(l+u*t*.3,v+t*.6,l+u*t*.06,v+t*1.02),e.stroke()}return r})(),q=R(G($,1.5),{srgb:!1,repeat:[1,1]}),M=R(P(4),{srgb:!1,premul:!0,mip:!1}),X=`
uniform sampler2D uA, uB, uNext; uniform vec3 uRectA, uRectB; uniform vec4 uRev; uniform vec4 uKind; uniform vec4 uKindB; uniform float uAct, uFlip, uHeat, uWet;
varying vec3 vTrim; varying vec3 vEx; varying vec2 vPat;
float h21(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
vec3 toLin(vec3 c){ return mix(c/12.92, pow((c+0.055)/1.055, vec3(2.4)), step(0.04045, c)); }
vec2 artUv(vec3 r){ return (vPat*vec2(sign(vTrim.x+0.0001),1.0)-r.xy)/(2.0*r.z)+0.5; }
vec4 smp(sampler2D t, vec2 u){ if(u.x<0.0||u.y<0.0||u.x>1.0||u.y>1.0) return vec4(0.0); return texture2D(t,u); }
vec4 art(vec2 off, bool front){
  vec3 r = front ? uRectA : uRectB; vec2 u = artUv(r)+off; vec4 a = front ? smp(uA,u) : smp(uB,u);
  if((uAct>0.5&&front)||(uAct<-0.5&&!front)){ vec4 b = smp(uNext,u); float e = dot(u-0.5, uRev.xy)+0.5; float k = 1.0-smoothstep(uRev.z-uRev.w, uRev.z+0.0001, e); a = mix(a,b,k); }
  return a; }
float hgt(vec2 off, bool front, vec4 K){ vec4 c = art(off,front); float l = c.a>0.0 ? dot(c.rgb/c.a, vec3(.3,.59,.11)) : 0.0; return c.a*K.x + c.a*l*K.y; }
`;function Y(r="#ffffff"){const e={uA:{value:M},uB:{value:M},uNext:{value:M},uRectA:{value:new a.Vector3(0,.36,.16)},uRectB:{value:new a.Vector3(0,.36,.16)},uRev:{value:new a.Vector4(0,-1,0,.01)},uKind:{value:new a.Vector4(0,0,.8,0)},uKindB:{value:new a.Vector4(0,0,.8,0)},uAct:{value:0},uFlip:{value:1},uHeat:{value:0},uWet:{value:0}},o=new a.MeshPhysicalMaterial({color:r,roughness:.88,side:a.DoubleSide,normalMap:q,normalScale:new a.Vector2(.7,.7),specularIntensity:.28,sheen:.3,sheenRoughness:.55,sheenColor:new a.Color("#ffffff"),envMap:I,envMapIntensity:.85});return o.userData.U=e,o.customProgramCacheKey=()=>"shirt",o.onBeforeCompile=t=>{Object.assign(t.uniforms,e),t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
attribute vec3 trim; attribute vec3 ex; varying vec3 vTrim; varying vec3 vEx; varying vec2 vPat;`).replace("#include <uv_vertex>",`#include <uv_vertex>
vTrim=trim; vEx=ex; vPat=uv;
#ifdef USE_NORMALMAP
vNormalMapUv=uv*30.0;
#endif`),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
`+X).replace("#include <color_fragment>",`
        diffuseColor.rgb = diffuseColor.rgb*.972+vec3(.0125,.0127,.0134); // even black cotton is not pure black
        bool outside = gl_FrontFacing; bool frontSide = vTrim.x*uFlip>0.0; vec4 K = frontSide ? uKind : uKindB; vec4 pr = vec4(0.0);
        float seam = 0.0; // stitching on collar and hems
        float sd = min(abs(vTrim.y-.0205), abs(vTrim.z-.021)); float fw = max(length(fwidth(vPat)),1e-5); float ln = min(1.0,.0009/fw); float st = (1.0-smoothstep(.0004,.0004+fw*1.3,sd))*ln;
        diffuseColor.rgb *= (1.0-.13*st)*(.93+.07*texture2D(normalMap,vNormalMapUv).b);
        float sj = (1.0-smoothstep(.0005,.0005+fw*1.4,min(vEx.y,vEx.z)))*min(1.0,.0014/fw); float s2 = (1.0-smoothstep(.0003,.0003+fw*1.3,min(abs(vTrim.z-.0165),abs(vEx.z-.0062))))*ln; diffuseColor.rgb *= (1.0-.22*sj)*(1.0-.09*s2)*(.955+.07*vn(vPat*2600.0)+.03*vn(vPat*vec2(300.0,90.0)));
        float collar = smoothstep(.0205,.0195,vTrim.y); float rib = .5+.5*sin(atan(vPat.x, vPat.y-.70+(vTrim.x>0.0?0.0:-.1))*230.0); diffuseColor.rgb *= 1.0-collar*.13*(1.0-rib);
        if(outside){ pr = art(vec2(0.0), frontSide); if(pr.a>0.002){ vec3 ink = toLin(clamp(pr.rgb/pr.a,0.0,1.0)); float a = pr.a;
          vec3 over = mix(diffuseColor.rgb, ink, a); vec3 dye = diffuseColor.rgb*mix(vec3(1.0), ink, a); diffuseColor.rgb = mix(over, dye, K.w); } }
        else diffuseColor.rgb *= .72;`).replace("#include <roughnessmap_fragment>","float roughnessFactor = roughness; roughnessFactor = mix(roughnessFactor, mix(K.z,.16,uWet), pr.a);").replace("#include <normal_fragment_maps>",`
        vec3 baseN = normal;
        #include <normal_fragment_maps>
        float flatK = outside ? pr.a*clamp(K.x*1.4,0.0,.92) : 0.0; normal = normalize(mix(normal, baseN, flatK));
        { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float h0=0.0,hx=0.0,hy=0.0;
          if(outside && (K.x+K.y)>0.0){ vec3 r = frontSide?uRectA:uRectB; vec2 a0 = artUv(r); vec2 ax = dFdx(a0), ay = dFdy(a0); h0 = hgt(vec2(0.0),frontSide,K); hx = hgt(ax,frontSide,K)-h0; hy = hgt(ay,frontSide,K)-h0; hx*=.00085; hy*=.00085; }
          float pk = exp(-min(vEx.y,vEx.z)*160.0)*(vn(vPat*vec2(210.0,210.0))-.5) + exp(-abs(vTrim.z-.021)*130.0)*(vn(vPat*vec2(230.0,40.0))-.5); float gb = -.0011*sj -.0005*s2 + .0011*pk -.0007*st + collar*(.0006+.0005*rib); hx += dFdx(gb); hy += dFdy(gb);
          vec3 R1 = cross(dpy, baseN), R2 = cross(baseN, dpx); float det = dot(dpx,R1)*faceDirection; vec3 grad = sign(det)*(hx*R1+hy*R2); normal = normalize(abs(det)*normal - grad); }`).replace("#include <lights_physical_fragment>",`#include <lights_physical_fragment>
 #ifdef USE_SHEEN
 material.sheenColor *= 1.0-.92*pr.a; // ink has no cotton fuzz
 #endif`).replace("#include <aomap_fragment>",`float ao = pow(clamp(vEx.x,0.0,1.0),1.7); if(!outside) ao *= .8; reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; reflectedLight.directDiffuse *= mix(.55,1.0,ao);
 #ifdef USE_SHEEN
 sheenSpecularIndirect *= ao;
 #endif`).replace("#include <emissivemap_fragment>","totalEmissiveRadiance += vec3(1.0,.16,.03)*uHeat*(.18+.5*pr.a);")},o}function J(r,e){const o=new a.Mesh(r,e);return o.castShadow=o.receiveShadow=!0,o}const Q={screen:[.55,0,.62,0],dtf:[.8,0,.36,0],dtfht:[.35,0,.55,0],dtg:[.03,0,.86,0],sub:[0,0,.8,1],vinyl:[1,0,.3,0],emb:[1.4,2.6,.5,0],raw:[.1,0,.75,0]};function Z(r){return R(r,{srgb:!1,premul:!0})}const ee=M;export{z as BOARD_Y,Q as KIND,ee as NOART,Z as artTexture,W as drapeGeo,j as lowGeo,b as platenGeo,Y as shirtMaterial,J as shirtMesh,O as wornGeo};
