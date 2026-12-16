const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./scope-broadcast-BRNIjLKq.js","./three.core-BQbykuMo.js","./video-broadcasts-Cgu9f5Kj.js","./skill-reader-DynfgqrY.js","./index-2Ndkexn_.js","./index-Co7YmPRY.css","./workshop-b0Q0727V.js","./pc-desktop-3vbfZZWJ.js","./interior-CRsUGQVN.js","./pc-desktop-CMdJudZ7.css","./video-receiver-BekRiFMQ.js","./video-receiver-MfIFPNuW.css"])))=>i.map(i=>d[i]);
import{_ as e,a as t,b as n,c as r,d as i,f as a,g as o,h as s,i as c,l,m as u,n as d,o as f,p,r as m,s as h,t as g,u as _,v,x as y,y as b}from"./workshop-b0Q0727V.js";import{$ as x,$n as S,A as C,An as w,B as T,Bn as E,C as D,Cn as O,Ct as k,D as A,Dt as j,E as M,En as N,Et as P,F,G as I,H as L,Hn as R,I as z,In as ee,J as B,Jn as V,Ln as H,M as U,Mn as te,Mt as ne,N as re,Nn as ie,Nt as ae,O as W,On as oe,Ot as se,P as ce,Pn as G,Q as le,Qn as ue,R as K,Rn as de,S as fe,Sn as pe,St as me,T as he,Tn as ge,Tt as _e,U as ve,V as ye,Vn as be,W as xe,Wn as Se,X as Ce,Xn as we,Y as Te,Yn as q,Zn as Ee,_ as De,_n as Oe,_t as ke,a as Ae,ar as je,b as Me,bt as Ne,cr as Pe,ct as Fe,d as Ie,dr as Le,dt as Re,er as ze,et as Be,f as Ve,fn as He,ft as Ue,g as We,gt as Ge,h as J,hn as Ke,ht as Y,i as qe,ir as Je,it as Ye,j as Xe,k as Ze,kn as Qe,kt as $e,l as et,lr as tt,lt as nt,m as rt,mn as it,mt as at,n as ot,nr as st,nt as ct,o as lt,or as ut,pn as dt,pt as ft,q as pt,r as mt,rr as ht,rt as gt,s as _t,sr as vt,st as X,tr as yt,tt as bt,u as xt,un as St,ur as Ct,ut as Z,v as wt,vn as Tt,vt as Et,w as Dt,wn as Ot,wt as kt,x as At,xn as jt,xt as Mt,y as Nt,yt as Pt,z as Ft,zn as It}from"./three.core-BQbykuMo.js";import{a as Lt,c as Rt,d as zt,i as Bt,l as Vt,n as Ht,o as Ut,r as Wt,s as Gt,t as Kt,u as qt}from"./index-2Ndkexn_.js";import{a as Jt,c as Yt,i as Xt,l as Zt,n as Qt,o as $t,r as en,s as tn,t as nn,u as rn,v as an}from"./interior-CRsUGQVN.js";var on=Object.defineProperty,sn=(e,t)=>{let n={};for(var r in e)on(n,r,{get:e[r],enumerable:!0});return t||on(n,Symbol.toStringTag,{value:`Module`}),n};function cn(){let e=null,t=!1,n=null,r=null;function i(t,a){n(t,a),r=e.requestAnimationFrame(i)}return{start:function(){t!==!0&&n!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function ln(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var un={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,cube_uv_reflection_fragment:`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distanceRGBA_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distanceRGBA_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},Q={common:{diffuse:{value:new J(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Fe},alphaMap:{value:null},alphaMapTransform:{value:new Fe},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Fe}},envmap:{envMap:{value:null},envMapRotation:{value:new Fe},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Fe}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Fe}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Fe},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Fe},normalScale:{value:new V(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Fe},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Fe}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Fe}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Fe}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new J(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new J(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Fe},alphaTest:{value:0},uvTransform:{value:new Fe}},sprite:{diffuse:{value:new J(16777215)},opacity:{value:1},center:{value:new V(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Fe},alphaMap:{value:null},alphaMapTransform:{value:new Fe},alphaTest:{value:0}}},dn={basic:{uniforms:vt([Q.common,Q.specularmap,Q.envmap,Q.aomap,Q.lightmap,Q.fog]),vertexShader:un.meshbasic_vert,fragmentShader:un.meshbasic_frag},lambert:{uniforms:vt([Q.common,Q.specularmap,Q.envmap,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.fog,Q.lights,{emissive:{value:new J(0)}}]),vertexShader:un.meshlambert_vert,fragmentShader:un.meshlambert_frag},phong:{uniforms:vt([Q.common,Q.specularmap,Q.envmap,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.fog,Q.lights,{emissive:{value:new J(0)},specular:{value:new J(1118481)},shininess:{value:30}}]),vertexShader:un.meshphong_vert,fragmentShader:un.meshphong_frag},standard:{uniforms:vt([Q.common,Q.envmap,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.roughnessmap,Q.metalnessmap,Q.fog,Q.lights,{emissive:{value:new J(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:un.meshphysical_vert,fragmentShader:un.meshphysical_frag},toon:{uniforms:vt([Q.common,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.gradientmap,Q.fog,Q.lights,{emissive:{value:new J(0)}}]),vertexShader:un.meshtoon_vert,fragmentShader:un.meshtoon_frag},matcap:{uniforms:vt([Q.common,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.fog,{matcap:{value:null}}]),vertexShader:un.meshmatcap_vert,fragmentShader:un.meshmatcap_frag},points:{uniforms:vt([Q.points,Q.fog]),vertexShader:un.points_vert,fragmentShader:un.points_frag},dashed:{uniforms:vt([Q.common,Q.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:un.linedashed_vert,fragmentShader:un.linedashed_frag},depth:{uniforms:vt([Q.common,Q.displacementmap]),vertexShader:un.depth_vert,fragmentShader:un.depth_frag},normal:{uniforms:vt([Q.common,Q.bumpmap,Q.normalmap,Q.displacementmap,{opacity:{value:1}}]),vertexShader:un.meshnormal_vert,fragmentShader:un.meshnormal_frag},sprite:{uniforms:vt([Q.sprite,Q.fog]),vertexShader:un.sprite_vert,fragmentShader:un.sprite_frag},background:{uniforms:{uvTransform:{value:new Fe},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:un.background_vert,fragmentShader:un.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Fe}},vertexShader:un.backgroundCube_vert,fragmentShader:un.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:un.cube_vert,fragmentShader:un.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:un.equirect_vert,fragmentShader:un.equirect_frag},distanceRGBA:{uniforms:vt([Q.common,Q.displacementmap,{referencePosition:{value:new q},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:un.distanceRGBA_vert,fragmentShader:un.distanceRGBA_frag},shadow:{uniforms:vt([Q.lights,Q.fog,{color:{value:new J(0)},opacity:{value:1}}]),vertexShader:un.shadow_vert,fragmentShader:un.shadow_frag}};dn.physical={uniforms:vt([dn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Fe},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Fe},clearcoatNormalScale:{value:new V(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Fe},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Fe},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Fe},sheen:{value:0},sheenColor:{value:new J(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Fe},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Fe},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Fe},transmissionSamplerSize:{value:new V},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Fe},attenuationDistance:{value:0},attenuationColor:{value:new J(0)},specularColor:{value:new J(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Fe},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Fe},anisotropyVector:{value:new V},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Fe}}]),vertexShader:un.meshphysical_vert,fragmentShader:un.meshphysical_frag};var fn={r:0,b:0,g:0},pn=new Ze,mn=new nt;function hn(e,t,n,r,i,a,o){let s=new J(0),c=a===!0?0:1,l,u,d=null,f=0,p=null;function m(e){let r=e.isScene===!0?e.background:null;return r&&r.isTexture&&(r=(e.backgroundBlurriness>0?n:t).get(r)),r}function h(t){let n=!1,i=m(t);i===null?_(s,c):i&&i.isColor&&(_(i,1),n=!0);let a=e.xr.getEnvironmentBlendMode();a===`additive`?r.buffers.color.setClear(0,0,0,1,o):a===`alpha-blend`&&r.buffers.color.setClear(0,0,0,0,o),(e.autoClear||n)&&(r.buffers.depth.setTest(!0),r.buffers.depth.setMask(!0),r.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function g(t,n){let r=m(n);r&&(r.isCubeTexture||r.mapping===306)?(u===void 0&&(u=new Z(new Ae(1,1,1),new Ot({name:`BackgroundCubeMaterial`,uniforms:st(dn.backgroundCube.uniforms),vertexShader:dn.backgroundCube.vertexShader,fragmentShader:dn.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1})),u.geometry.deleteAttribute(`normal`),u.geometry.deleteAttribute(`uv`),u.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(u.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(u)),pn.copy(n.backgroundRotation),pn.x*=-1,pn.y*=-1,pn.z*=-1,r.isCubeTexture&&r.isRenderTargetTexture===!1&&(pn.y*=-1,pn.z*=-1),u.material.uniforms.envMap.value=r,u.material.uniforms.flipEnvMap.value=r.isCubeTexture&&r.isRenderTargetTexture===!1?-1:1,u.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,u.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,u.material.uniforms.backgroundRotation.value.setFromMatrix4(mn.makeRotationFromEuler(pn)),u.material.toneMapped=We.getTransfer(r.colorSpace)!==pe,(d!==r||f!==r.version||p!==e.toneMapping)&&(u.material.needsUpdate=!0,d=r,f=r.version,p=e.toneMapping),u.layers.enableAll(),t.unshift(u,u.geometry,u.material,0,0,null)):r&&r.isTexture&&(l===void 0&&(l=new Z(new _e(2,2),new Ot({name:`BackgroundMaterial`,uniforms:st(dn.background.uniforms),vertexShader:dn.background.vertexShader,fragmentShader:dn.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1})),l.geometry.deleteAttribute(`normal`),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(l)),l.material.uniforms.t2D.value=r,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.toneMapped=We.getTransfer(r.colorSpace)!==pe,r.matrixAutoUpdate===!0&&r.updateMatrix(),l.material.uniforms.uvTransform.value.copy(r.matrix),(d!==r||f!==r.version||p!==e.toneMapping)&&(l.material.needsUpdate=!0,d=r,f=r.version,p=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null))}function _(t,n){t.getRGB(fn,ut(e)),r.buffers.color.setClear(fn.r,fn.g,fn.b,n,o)}function v(){u!==void 0&&(u.geometry.dispose(),u.material.dispose()),l!==void 0&&(l.geometry.dispose(),l.material.dispose())}return{getClearColor:function(){return s},setClearColor:function(e,t=1){s.set(e),c=t,_(s,c)},getClearAlpha:function(){return c},setClearAlpha:function(e){c=e,_(s,c)},render:h,addToRenderList:g,dispose:v}}function gn(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n){let i=n.wireframe===!0,a=r[e.id];a===void 0&&(a={},r[e.id]=a);let o=a[t.id];o===void 0&&(o={},a[t.id]=o);let s=o[i];return s===void 0&&(s=f(c()),o[i]=s),s}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.stride,p=s.offset;if(t.isInstancedInterleavedBuffer){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){w();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n)u(n[e].object),delete n[e];delete t[e]}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n)u(n[e].object),delete n[e];delete t[e]}delete r[e.id]}function C(e){for(let t in r){let n=r[t];if(n[e.id]===void 0)continue;let i=n[e.id];for(let e in i)u(i[e].object),delete i[e];delete n[e.id]}}function w(){T(),o=!0,a!==i&&(a=i,l(a.object))}function T(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:w,resetDefaultState:T,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function _n(e,t,n){let r;function i(e){r=e}function a(t,i){e.drawArrays(r,t,i),n.update(i,r,1)}function o(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))}function s(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}function c(e,i,a,s){if(a===0)return;let c=t.get(`WEBGL_multi_draw`);if(c===null)for(let t=0;t<e.length;t++)o(e[t],i[t],s[t]);else{c.multiDrawArraysInstancedWEBGL(r,e,0,i,0,s,0,a);let t=0;for(let e=0;e<a;e++)t+=i[e]*s[e];n.update(t,r,1)}}this.setMode=i,this.render=a,this.renderInstances=o,this.renderMultiDraw=s,this.renderMultiDrawInstances=c}function vn(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE)&&n!==1015&&!i)}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(console.warn(`THREE.WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.logarithmicDepthBuffer===!0,f=n.reverseDepthBuffer===!0&&t.has(`EXT_clip_control`),p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=m>0,S=e.getParameter(e.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:d,reverseDepthBuffer:f,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,vertexTextures:x,maxSamples:S}}function yn(e){let t=this,n=null,r=0,i=!1,a=!1,o=new kt,s=new Fe,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}function bn(e){let t=new WeakMap;function n(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function r(r){if(r&&r.isTexture){let a=r.mapping;if(a===303||a===304){if(t.has(r)){let e=t.get(r).texture;return n(e,r.mapping)}{let a=r.image;if(a&&a.height>0){let o=new S(a.height);return o.fromEquirectangularTexture(e,r),t.set(r,o),r.addEventListener(`dispose`,i),n(o.texture,r.mapping)}return null}}}return r}function i(e){let n=e.target;n.removeEventListener(`dispose`,i);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function a(){t=new WeakMap}return{get:r,dispose:a}}var xn=4,Sn=[.125,.215,.35,.446,.526,.582],Cn=20,wn=new Mt,Tn=new J,En=null,Dn=0,On=0,kn=!1,An=(1+Math.sqrt(5))/2,jn=1/An,Mn=[new q(-An,jn,0),new q(An,jn,0),new q(-jn,0,An),new q(jn,0,An),new q(0,An,-jn),new q(0,An,jn),new q(-1,1,-1),new q(1,1,-1),new q(-1,1,1),new q(1,1,1)],Nn=class{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(e,t=0,n=.1,r=100){En=this._renderer.getRenderTarget(),Dn=this._renderer.getActiveCubeFace(),On=this._renderer.getActiveMipmapLevel(),kn=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);let i=this._allocateTargets();return i.depthBuffer=!0,this._sceneToCubeUV(e,n,r,i),t>0&&this._blur(i,0,0,t),this._applyPMREM(i),this._cleanup(i),i}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=zn(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Rn(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=2**this._lodMax}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodPlanes.length;e++)this._lodPlanes[e].dispose()}_cleanup(e){this._renderer.setRenderTarget(En,Dn,On),this._renderer.xr.enabled=kn,e.scissorTest=!1,In(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),En=this._renderer.getRenderTarget(),Dn=this._renderer.getActiveCubeFace(),On=this._renderer.getActiveMipmapLevel(),kn=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let n=t||this._allocateTargets();return this._textureToCubeUV(e,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){let e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,n={magFilter:x,minFilter:x,generateMipmaps:!1,type:Ft,format:ae,colorSpace:ct,depthBuffer:!1},r=Fn(e,t,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Fn(e,t,n);let{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=Pn(r)),this._blurMaterial=Ln(r,e,t)}return r}_compileMaterial(e){let t=new Z(this._lodPlanes[0],e);this._renderer.compile(t,wn)}_sceneToCubeUV(e,t,n,r){let i=new k(90,1,t,n),a=[1,-1,1,1,1,1],o=[1,1,1,-1,-1,-1],s=this._renderer,c=s.autoClear,l=s.toneMapping;s.getClearColor(Tn),s.toneMapping=0,s.autoClear=!1;let u=new Re({name:`PMREM.Background`,side:1,depthWrite:!1,depthTest:!1}),d=new Z(new Ae,u),f=!1,p=e.background;p?p.isColor&&(u.color.copy(p),e.background=null,f=!0):(u.color.copy(Tn),f=!0);for(let t=0;t<6;t++){let n=t%3;n===0?(i.up.set(0,a[t],0),i.lookAt(o[t],0,0)):n===1?(i.up.set(0,0,a[t]),i.lookAt(0,o[t],0)):(i.up.set(0,a[t],0),i.lookAt(0,0,o[t]));let c=this._cubeSize;In(r,n*c,t>2?c:0,c,c),s.setRenderTarget(r),f&&s.render(d,i),s.render(e,i)}d.geometry.dispose(),d.material.dispose(),s.toneMapping=l,s.autoClear=c,e.background=p}_textureToCubeUV(e,t){let n=this._renderer,r=e.mapping===301||e.mapping===302;r?(this._cubemapMaterial===null&&(this._cubemapMaterial=zn()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Rn());let i=r?this._cubemapMaterial:this._equirectMaterial,a=new Z(this._lodPlanes[0],i),o=i.uniforms;o.envMap.value=e;let s=this._cubeSize;In(t,0,0,3*s,2*s),n.setRenderTarget(t),n.render(a,wn)}_applyPMREM(e){let t=this._renderer,n=t.autoClear;t.autoClear=!1;let r=this._lodPlanes.length;for(let t=1;t<r;t++){let n=Math.sqrt(this._sigmas[t]*this._sigmas[t]-this._sigmas[t-1]*this._sigmas[t-1]),i=Mn[(r-t-1)%Mn.length];this._blur(e,t-1,t,n,i)}t.autoClear=n}_blur(e,t,n,r,i){let a=this._pingPongRenderTarget;this._halfBlur(e,a,t,n,r,`latitudinal`,i),this._halfBlur(a,e,n,n,r,`longitudinal`,i)}_halfBlur(e,t,n,r,i,a,o){let s=this._renderer,c=this._blurMaterial;a!==`latitudinal`&&a!==`longitudinal`&&console.error(`blur direction must be either latitudinal or longitudinal!`);let l=new Z(this._lodPlanes[r],c),u=c.uniforms,d=this._sizeLods[n]-1,f=isFinite(i)?Math.PI/(2*d):2*Math.PI/39,p=i/f,m=isFinite(i)?1+Math.floor(3*p):Cn;m>Cn&&console.warn(`sigmaRadians, ${i}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${Cn}`);let h=[],g=0;for(let e=0;e<Cn;++e){let t=e/p,n=Math.exp(-t*t/2);h.push(n),e===0?g+=n:e<m&&(g+=2*n)}for(let e=0;e<h.length;e++)h[e]=h[e]/g;u.envMap.value=e.texture,u.samples.value=m,u.weights.value=h,u.latitudinal.value=a===`latitudinal`,o&&(u.poleAxis.value=o);let{_lodMax:_}=this;u.dTheta.value=f,u.mipInt.value=_-n;let v=this._sizeLods[r];In(t,3*v*(r>_-xn?r-_+xn:0),4*(this._cubeSize-v),3*v,2*v),s.setRenderTarget(t),s.render(l,wn)}};function Pn(e){let t=[],n=[],r=[],i=e,a=e-xn+1+Sn.length;for(let o=0;o<a;o++){let a=2**i;n.push(a);let s=1/a;o>e-xn?s=Sn[o-e+xn-1]:o===0&&(s=0),r.push(s);let c=1/(a-2),l=-c,u=1+c,d=[l,l,u,l,u,u,l,l,u,u,l,u],f=new Float32Array(108),p=new Float32Array(72),m=new Float32Array(36);for(let e=0;e<6;e++){let t=e%3*2/3-1,n=e>2?0:-1,r=[t,n,0,t+2/3,n,0,t+2/3,n+1,0,t,n,0,t+2/3,n+1,0,t,n+1,0];f.set(r,18*e),p.set(d,12*e);let i=[e,e,e,e,e,e];m.set(i,6*e)}let h=new _t;h.setAttribute(`position`,new lt(f,3)),h.setAttribute(`uv`,new lt(p,2)),h.setAttribute(`faceIndex`,new lt(m,1)),t.push(h),i>xn&&i--}return{lodPlanes:t,sizeLods:n,sigmas:r}}function Fn(e,t,n){let r=new ze(e,t,n);return r.texture.mapping=306,r.texture.name=`PMREM.cubeUv`,r.scissorTest=!0,r}function In(e,t,n,r,i){e.viewport.set(t,n,r,i),e.scissor.set(t,n,r,i)}function Ln(e,t,n){let r=new Float32Array(Cn),i=new q(0,1,0);return new Ot({name:`SphericalGaussianBlur`,defines:{n:Cn,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:r},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:i}},vertexShader:Bn(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function Rn(){return new Ot({name:`EquirectangularToCubeUV`,uniforms:{envMap:{value:null}},vertexShader:Bn(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function zn(){return new Ot({name:`CubemapToCubeUV`,uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Bn(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function Bn(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function Vn(e){let t=new WeakMap,n=null;function r(r){if(r&&r.isTexture){let o=r.mapping,s=o===303||o===304,c=o===301||o===302;if(s||c){let o=t.get(r),l=o===void 0?0:o.texture.pmremVersion;if(r.isRenderTargetTexture&&r.pmremVersion!==l)return n===null&&(n=new Nn(e)),o=s?n.fromEquirectangular(r,o):n.fromCubemap(r,o),o.texture.pmremVersion=r.pmremVersion,t.set(r,o),o.texture;if(o!==void 0)return o.texture;{let l=r.image;return s&&l&&l.height>0||c&&l&&i(l)?(n===null&&(n=new Nn(e)),o=s?n.fromEquirectangular(r):n.fromCubemap(r),o.texture.pmremVersion=r.pmremVersion,t.set(r,o),r.addEventListener(`dispose`,a),o.texture):null}}}return r}function i(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function a(e){let n=e.target;n.removeEventListener(`dispose`,a);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function o(){t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:r,dispose:o}}function Hn(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r;switch(n){case`WEBGL_depth_texture`:r=e.getExtension(`WEBGL_depth_texture`)||e.getExtension(`MOZ_WEBGL_depth_texture`)||e.getExtension(`WEBKIT_WEBGL_depth_texture`);break;case`EXT_texture_filter_anisotropic`:r=e.getExtension(`EXT_texture_filter_anisotropic`)||e.getExtension(`MOZ_EXT_texture_filter_anisotropic`)||e.getExtension(`WEBKIT_EXT_texture_filter_anisotropic`);break;case`WEBGL_compressed_texture_s3tc`:r=e.getExtension(`WEBGL_compressed_texture_s3tc`)||e.getExtension(`MOZ_WEBGL_compressed_texture_s3tc`)||e.getExtension(`WEBKIT_WEBGL_compressed_texture_s3tc`);break;case`WEBGL_compressed_texture_pvrtc`:r=e.getExtension(`WEBGL_compressed_texture_pvrtc`)||e.getExtension(`WEBKIT_WEBGL_compressed_texture_pvrtc`);break;default:r=e.getExtension(n)}return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&Le(`THREE.WebGLRenderer: `+e+` extension not supported.`),t}}}function Un(e,t,n,r){let i={},a=new WeakMap;function o(e){let s=e.target;s.index!==null&&t.remove(s.index);for(let e in s.attributes)t.remove(s.attributes[e]);s.removeEventListener(`dispose`,o),delete i[s.id];let c=a.get(s);c&&(t.remove(c),a.delete(s)),r.releaseStatesOfGeometry(s),s.isInstancedBufferGeometry===!0&&delete s._maxInstanceCount,n.memory.geometries--}function s(e,t){return i[t.id]===!0||(t.addEventListener(`dispose`,o),i[t.id]=!0,n.memory.geometries++),t}function c(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function l(e){let n=[],r=e.index,i=e.attributes.position,o=0;if(r!==null){let e=r.array;o=r.version;for(let t=0,r=e.length;t<r;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];n.push(r,i,i,a,a,r)}}else if(i!==void 0){let e=i.array;o=i.version;for(let t=0,r=e.length/3-1;t<r;t+=3){let e=t+0,r=t+1,i=t+2;n.push(e,r,r,i,i,e)}}else return;let s=new(yt(n)?de:H)(n,1);s.version=o;let c=a.get(e);c&&t.remove(c),a.set(e,s)}function u(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)}return{get:s,update:c,getWireframeAttribute:u}}function Wn(e,t,n){let r;function i(e){r=e}let a,o;function s(e){a=e.type,o=e.bytesPerElement}function c(t,i){e.drawElements(r,i,a,t*o),n.update(i,r,1)}function l(t,i,s){s!==0&&(e.drawElementsInstanced(r,i,a,t*o,s),n.update(i,r,s))}function u(e,i,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,i,0,a,e,0,o);let s=0;for(let e=0;e<o;e++)s+=i[e];n.update(s,r,1)}function d(e,i,s,c){if(s===0)return;let u=t.get(`WEBGL_multi_draw`);if(u===null)for(let t=0;t<e.length;t++)l(e[t]/o,i[t],c[t]);else{u.multiDrawElementsInstancedWEBGL(r,i,0,a,e,0,c,0,s);let t=0;for(let e=0;e<s;e++)t+=i[e]*c[e];n.update(t,r,1)}}this.setMode=i,this.setIndex=s,this.render=c,this.renderInstances=l,this.renderMultiDraw=u,this.renderMultiDrawInstances=d}function Gn(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:console.error(`THREE.WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function Kn(e,t,n){let r=new WeakMap,i=new we;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new At(h,p,m,u);g.type=re,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new V(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function qn(e,t,n,r){let i=new WeakMap;function a(a){let o=r.render.frame,c=a.geometry,l=t.get(a,c);if(i.get(l)!==o&&(t.update(l),i.set(l,o)),a.isInstancedMesh&&(a.hasEventListener(`dispose`,s)===!1&&a.addEventListener(`dispose`,s),i.get(a)!==o&&(n.update(a.instanceMatrix,e.ARRAY_BUFFER),a.instanceColor!==null&&n.update(a.instanceColor,e.ARRAY_BUFFER),i.set(a,o))),a.isSkinnedMesh){let e=a.skeleton;i.get(e)!==o&&(e.update(),i.set(e,o))}return l}function o(){i=new WeakMap}function s(e){let t=e.target;t.removeEventListener(`dispose`,s),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:a,dispose:o}}var Jn=new te,Yn=new M(1,1),Xn=new At,Zn=new Me,Qn=new wt,$n=[],er=[],tr=new Float32Array(16),nr=new Float32Array(9),rr=new Float32Array(4);function ir(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=$n[i];if(a===void 0&&(a=new Float32Array(i),$n[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function ar(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function or(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function sr(e,t){let n=er[t];n===void 0&&(n=new Int32Array(t),er[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function cr(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function lr(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(ar(n,t))return;e.uniform2fv(this.addr,t),or(n,t)}}function ur(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(ar(n,t))return;e.uniform3fv(this.addr,t),or(n,t)}}function dr(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(ar(n,t))return;e.uniform4fv(this.addr,t),or(n,t)}}function fr(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(ar(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),or(n,t)}else{if(ar(n,r))return;rr.set(r),e.uniformMatrix2fv(this.addr,!1,rr),or(n,r)}}function pr(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(ar(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),or(n,t)}else{if(ar(n,r))return;nr.set(r),e.uniformMatrix3fv(this.addr,!1,nr),or(n,r)}}function mr(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(ar(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),or(n,t)}else{if(ar(n,r))return;tr.set(r),e.uniformMatrix4fv(this.addr,!1,tr),or(n,r)}}function hr(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function gr(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(ar(n,t))return;e.uniform2iv(this.addr,t),or(n,t)}}function _r(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(ar(n,t))return;e.uniform3iv(this.addr,t),or(n,t)}}function vr(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(ar(n,t))return;e.uniform4iv(this.addr,t),or(n,t)}}function yr(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function br(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(ar(n,t))return;e.uniform2uiv(this.addr,t),or(n,t)}}function xr(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(ar(n,t))return;e.uniform3uiv(this.addr,t),or(n,t)}}function Sr(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(ar(n,t))return;e.uniform4uiv(this.addr,t),or(n,t)}}function Cr(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;this.type===e.SAMPLER_2D_SHADOW?(Yn.compareFunction=515,a=Yn):a=Jn,n.setTexture2D(t||a,i)}function wr(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||Zn,i)}function Tr(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTextureCube(t||Qn,i)}function Er(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||Xn,i)}function Dr(e){switch(e){case 5126:return cr;case 35664:return lr;case 35665:return ur;case 35666:return dr;case 35674:return fr;case 35675:return pr;case 35676:return mr;case 5124:case 35670:return hr;case 35667:case 35671:return gr;case 35668:case 35672:return _r;case 35669:case 35673:return vr;case 5125:return yr;case 36294:return br;case 36295:return xr;case 36296:return Sr;case 35678:case 36198:case 36298:case 36306:case 35682:return Cr;case 35679:case 36299:case 36307:return wr;case 35680:case 36300:case 36308:case 36293:return Tr;case 36289:case 36303:case 36311:case 36292:return Er}}function Or(e,t){e.uniform1fv(this.addr,t)}function kr(e,t){let n=ir(t,this.size,2);e.uniform2fv(this.addr,n)}function Ar(e,t){let n=ir(t,this.size,3);e.uniform3fv(this.addr,n)}function jr(e,t){let n=ir(t,this.size,4);e.uniform4fv(this.addr,n)}function Mr(e,t){let n=ir(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function Nr(e,t){let n=ir(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function Pr(e,t){let n=ir(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function Fr(e,t){e.uniform1iv(this.addr,t)}function Ir(e,t){e.uniform2iv(this.addr,t)}function Lr(e,t){e.uniform3iv(this.addr,t)}function Rr(e,t){e.uniform4iv(this.addr,t)}function zr(e,t){e.uniform1uiv(this.addr,t)}function Br(e,t){e.uniform2uiv(this.addr,t)}function Vr(e,t){e.uniform3uiv(this.addr,t)}function Hr(e,t){e.uniform4uiv(this.addr,t)}function Ur(e,t,n){let r=this.cache,i=t.length,a=sr(n,i);ar(r,a)||(e.uniform1iv(this.addr,a),or(r,a));for(let e=0;e!==i;++e)n.setTexture2D(t[e]||Jn,a[e])}function Wr(e,t,n){let r=this.cache,i=t.length,a=sr(n,i);ar(r,a)||(e.uniform1iv(this.addr,a),or(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||Zn,a[e])}function Gr(e,t,n){let r=this.cache,i=t.length,a=sr(n,i);ar(r,a)||(e.uniform1iv(this.addr,a),or(r,a));for(let e=0;e!==i;++e)n.setTextureCube(t[e]||Qn,a[e])}function Kr(e,t,n){let r=this.cache,i=t.length,a=sr(n,i);ar(r,a)||(e.uniform1iv(this.addr,a),or(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||Xn,a[e])}function qr(e){switch(e){case 5126:return Or;case 35664:return kr;case 35665:return Ar;case 35666:return jr;case 35674:return Mr;case 35675:return Nr;case 35676:return Pr;case 5124:case 35670:return Fr;case 35667:case 35671:return Ir;case 35668:case 35672:return Lr;case 35669:case 35673:return Rr;case 5125:return zr;case 36294:return Br;case 36295:return Vr;case 36296:return Hr;case 35678:case 36198:case 36298:case 36306:case 35682:return Ur;case 35679:case 36299:case 36307:return Wr;case 35680:case 36300:case 36308:case 36293:return Gr;case 36289:case 36303:case 36311:case 36292:return Kr}}var Jr=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Dr(t.type)}},Yr=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=qr(t.type)}},Xr=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},Zr=/(\w+)(\])?(\[|\.)?/g;function Qr(e,t){e.seq.push(t),e.map[t.id]=t}function $r(e,t,n){let r=e.name,i=r.length;for(Zr.lastIndex=0;;){let a=Zr.exec(r),o=Zr.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){Qr(n,l===void 0?new Jr(s,e,t):new Yr(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new Xr(s),Qr(n,e)),n=e}}}var ei=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);$r(n,e.getUniformLocation(t,n.name),this)}}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function ti(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var ni=37297,ri=0;function ii(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var ai=new Fe;function oi(e){We._getMatrix(ai,We.workingColorSpace,e);let t=`mat3( ${ai.elements.map(e=>e.toFixed(4))} )`;switch(We.getTransfer(e)){case gt:return[t,`LinearTransferOETF`];case pe:return[t,`sRGBTransferOETF`];default:return console.warn(`THREE.WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function si(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=e.getShaderInfoLog(t).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+ii(e.getShaderSource(t),r)}return i}function ci(e,t){let n=oi(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( value.rgb * ${n[0]}, value.a ) );`,`}`].join(`
`)}function li(e,t){let n;switch(t){case 1:n=`Linear`;break;case 2:n=`Reinhard`;break;case 3:n=`Cineon`;break;case 4:n=`ACESFilmic`;break;case 6:n=`AgX`;break;case 7:n=`Neutral`;break;case 5:n=`Custom`;break;default:console.warn(`THREE.WebGLProgram: Unsupported toneMapping:`,t),n=`Linear`}return`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var ui=new q;function di(){return We.getLuminanceCoefficients(ui),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${ui.x.toFixed(4)}, ${ui.y.toFixed(4)}, ${ui.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function fi(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(hi).join(`
`)}function pi(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function mi(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function hi(e){return e!==``}function gi(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function _i(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var vi=/^[ \t]*#include +<([\w\d./]+)>/gm;function yi(e){return e.replace(vi,xi)}var bi=new Map;function xi(e,t){let n=un[t];if(n===void 0){let e=bi.get(t);if(e!==void 0)n=un[e],console.warn(`THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.`,t,e);else throw Error(`Can not resolve #include <`+t+`>`)}return yi(n)}var Si=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Ci(e){return e.replace(Si,wi)}function wi(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function Ti(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}function Ei(e){let t=`SHADOWMAP_TYPE_BASIC`;return e.shadowMapType===1?t=`SHADOWMAP_TYPE_PCF`:e.shadowMapType===2?t=`SHADOWMAP_TYPE_PCF_SOFT`:e.shadowMapType===3&&(t=`SHADOWMAP_TYPE_VSM`),t}function Di(e){let t=`ENVMAP_TYPE_CUBE`;if(e.envMap)switch(e.envMapMode){case 301:case 302:t=`ENVMAP_TYPE_CUBE`;break;case 306:t=`ENVMAP_TYPE_CUBE_UV`}return t}function Oi(e){let t=`ENVMAP_MODE_REFLECTION`;if(e.envMap)switch(e.envMapMode){case 302:t=`ENVMAP_MODE_REFRACTION`}return t}function ki(e){let t=`ENVMAP_BLENDING_NONE`;if(e.envMap)switch(e.combine){case 0:t=`ENVMAP_BLENDING_MULTIPLY`;break;case 1:t=`ENVMAP_BLENDING_MIX`;break;case 2:t=`ENVMAP_BLENDING_ADD`}return t}function Ai(e){let t=e.envMapCubeUVHeight;if(t===null)return null;let n=Math.log2(t)-2,r=1/t;return{texelWidth:1/(3*Math.max(2**n,112)),texelHeight:r,maxMip:n}}function ji(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=Ei(n),l=Di(n),u=Oi(n),d=ki(n),f=Ai(n),p=fi(n),m=pi(a),h=i.createProgram(),g,_,v=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m].filter(hi).join(`
`),g.length>0&&(g+=`
`),_=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m].filter(hi).join(`
`),_.length>0&&(_+=`
`)):(g=[Ti(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGDEPTHBUF`:``,n.reverseDepthBuffer?`#define USE_REVERSEDEPTHBUF`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(hi).join(`
`),_=[Ti(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,f?`#define CUBEUV_TEXEL_WIDTH `+f.texelWidth:``,f?`#define CUBEUV_TEXEL_HEIGHT `+f.texelHeight:``,f?`#define CUBEUV_MAX_MIP `+f.maxMip+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor||n.batchingColor?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGDEPTHBUF`:``,n.reverseDepthBuffer?`#define USE_REVERSEDEPTHBUF`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:un.tonemapping_pars_fragment,n.toneMapping===0?``:li(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,un.colorspace_pars_fragment,ci(`linearToOutputTexel`,n.outputColorSpace),di(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(hi).join(`
`)),o=yi(o),o=gi(o,n),o=_i(o,n),s=yi(s),s=gi(s,n),s=_i(s,n),o=Ci(o),s=Ci(s),n.isRawShaderMaterial!==!0&&(v=`#version 300 es
`,g=[p,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+g,_=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+_);let y=v+g+o,b=v+_+s,x=ti(i,i.VERTEX_SHADER,y),S=ti(i,i.FRAGMENT_SHADER,b);i.attachShader(h,x),i.attachShader(h,S),n.index0AttributeName===void 0?n.morphTargets===!0&&i.bindAttribLocation(h,0,`position`):i.bindAttribLocation(h,0,n.index0AttributeName),i.linkProgram(h);function C(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(h).trim(),r=i.getShaderInfoLog(x).trim(),a=i.getShaderInfoLog(S).trim(),o=!0,s=!0;if(i.getProgramParameter(h,i.LINK_STATUS)===!1){if(o=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,h,x,S);else{let e=si(i,x,`vertex`),r=si(i,S,`fragment`);console.error(`THREE.WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(h,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+n+`
`+e+`
`+r)}}else n===``?(r===``||a===``)&&(s=!1):console.warn(`THREE.WebGLProgram: Program Info Log:`,n);s&&(t.diagnostics={runnable:o,programLog:n,vertexShader:{log:r,prefix:g},fragmentShader:{log:a,prefix:_}})}i.deleteShader(x),i.deleteShader(S),w=new ei(i,h),T=mi(i,h)}let w;this.getUniforms=function(){return w===void 0&&C(this),w};let T;this.getAttributes=function(){return T===void 0&&C(this),T};let E=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return E===!1&&(E=i.getProgramParameter(h,ni)),E},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(h),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=ri++,this.cacheKey=t,this.usedTimes=1,this.program=h,this.vertexShader=x,this.fragmentShader=S,this}var Mi=0,Ni=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){let t=e.vertexShader,n=e.fragmentShader,r=this._getShaderStage(t),i=this._getShaderStage(n),a=this._getShaderCacheForMaterial(e);return a.has(r)===!1&&(a.add(r),r.usedTimes++),a.has(i)===!1&&(a.add(i),i.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new Pi(e),t.set(e,n)),n}},Pi=class{constructor(e){this.id=Mi++,this.code=e,this.usedTimes=0}};function Fi(e,t,n,r,i,a,o){let s=new Ce,c=new Ni,l=new Set,u=[],d=i.logarithmicDepthBuffer,f=i.vertexTextures,p=i.precision,m={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distanceRGBA`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function h(e){return l.add(e),e===0?`uv`:`uv${e}`}function g(a,s,u,g,_){let v=g.fog,y=_.geometry,b=a.isMeshStandardMaterial?g.environment:null,x=(a.isMeshStandardMaterial?n:t).get(a.envMap||b),S=x&&x.mapping===306?x.image.height:null,C=m[a.type];a.precision!==null&&(p=i.getMaxPrecision(a.precision),p!==a.precision&&console.warn(`THREE.WebGLProgram.getParameters:`,a.precision,`not supported, using`,p,`instead.`));let w=y.morphAttributes.position||y.morphAttributes.normal||y.morphAttributes.color,T=w===void 0?0:w.length,E=0;y.morphAttributes.position!==void 0&&(E=1),y.morphAttributes.normal!==void 0&&(E=2),y.morphAttributes.color!==void 0&&(E=3);let D,O,k,A;if(C){let e=dn[C];D=e.vertexShader,O=e.fragmentShader}else D=a.vertexShader,O=a.fragmentShader,c.update(a),k=c.getVertexShaderID(a),A=c.getFragmentShaderID(a);let j=e.getRenderTarget(),M=e.state.buffers.depth.getReversed(),N=_.isInstancedMesh===!0,P=_.isBatchedMesh===!0,F=!!a.map,I=!!a.matcap,L=!!x,R=!!a.aoMap,z=!!a.lightMap,ee=!!a.bumpMap,B=!!a.normalMap,V=!!a.displacementMap,H=!!a.emissiveMap,U=!!a.metalnessMap,te=!!a.roughnessMap,ne=a.anisotropy>0,re=a.clearcoat>0,ie=a.dispersion>0,ae=a.iridescence>0,W=a.sheen>0,oe=a.transmission>0,se=ne&&!!a.anisotropyMap,ce=re&&!!a.clearcoatMap,G=re&&!!a.clearcoatNormalMap,le=re&&!!a.clearcoatRoughnessMap,ue=ae&&!!a.iridescenceMap,K=ae&&!!a.iridescenceThicknessMap,de=W&&!!a.sheenColorMap,fe=W&&!!a.sheenRoughnessMap,pe=!!a.specularMap,me=!!a.specularColorMap,he=!!a.specularIntensityMap,ge=oe&&!!a.transmissionMap,_e=oe&&!!a.thicknessMap,ve=!!a.gradientMap,ye=!!a.alphaMap,be=a.alphaTest>0,xe=!!a.alphaHash,Se=!!a.extensions,Ce=0;a.toneMapped&&(j===null||j.isXRRenderTarget===!0)&&(Ce=e.toneMapping);let we={shaderID:C,shaderType:a.type,shaderName:a.name,vertexShader:D,fragmentShader:O,defines:a.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:a.isRawShaderMaterial===!0,glslVersion:a.glslVersion,precision:p,batching:P,batchingColor:P&&_._colorsTexture!==null,instancing:N,instancingColor:N&&_.instanceColor!==null,instancingMorph:N&&_.morphTexture!==null,supportsVertexTextures:f,outputColorSpace:j===null?e.outputColorSpace:j.isXRRenderTarget===!0?j.texture.colorSpace:ct,alphaToCoverage:!!a.alphaToCoverage,map:F,matcap:I,envMap:L,envMapMode:L&&x.mapping,envMapCubeUVHeight:S,aoMap:R,lightMap:z,bumpMap:ee,normalMap:B,displacementMap:f&&V,emissiveMap:H,normalMapObjectSpace:B&&a.normalMapType===1,normalMapTangentSpace:B&&a.normalMapType===0,metalnessMap:U,roughnessMap:te,anisotropy:ne,anisotropyMap:se,clearcoat:re,clearcoatMap:ce,clearcoatNormalMap:G,clearcoatRoughnessMap:le,dispersion:ie,iridescence:ae,iridescenceMap:ue,iridescenceThicknessMap:K,sheen:W,sheenColorMap:de,sheenRoughnessMap:fe,specularMap:pe,specularColorMap:me,specularIntensityMap:he,transmission:oe,transmissionMap:ge,thicknessMap:_e,gradientMap:ve,opaque:a.transparent===!1&&a.blending===1&&a.alphaToCoverage===!1,alphaMap:ye,alphaTest:be,alphaHash:xe,combine:a.combine,mapUv:F&&h(a.map.channel),aoMapUv:R&&h(a.aoMap.channel),lightMapUv:z&&h(a.lightMap.channel),bumpMapUv:ee&&h(a.bumpMap.channel),normalMapUv:B&&h(a.normalMap.channel),displacementMapUv:V&&h(a.displacementMap.channel),emissiveMapUv:H&&h(a.emissiveMap.channel),metalnessMapUv:U&&h(a.metalnessMap.channel),roughnessMapUv:te&&h(a.roughnessMap.channel),anisotropyMapUv:se&&h(a.anisotropyMap.channel),clearcoatMapUv:ce&&h(a.clearcoatMap.channel),clearcoatNormalMapUv:G&&h(a.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:le&&h(a.clearcoatRoughnessMap.channel),iridescenceMapUv:ue&&h(a.iridescenceMap.channel),iridescenceThicknessMapUv:K&&h(a.iridescenceThicknessMap.channel),sheenColorMapUv:de&&h(a.sheenColorMap.channel),sheenRoughnessMapUv:fe&&h(a.sheenRoughnessMap.channel),specularMapUv:pe&&h(a.specularMap.channel),specularColorMapUv:me&&h(a.specularColorMap.channel),specularIntensityMapUv:he&&h(a.specularIntensityMap.channel),transmissionMapUv:ge&&h(a.transmissionMap.channel),thicknessMapUv:_e&&h(a.thicknessMap.channel),alphaMapUv:ye&&h(a.alphaMap.channel),vertexTangents:!!y.attributes.tangent&&(B||ne),vertexColors:a.vertexColors,vertexAlphas:a.vertexColors===!0&&!!y.attributes.color&&y.attributes.color.itemSize===4,pointsUvs:_.isPoints===!0&&!!y.attributes.uv&&(F||ye),fog:!!v,useFog:a.fog===!0,fogExp2:!!v&&v.isFogExp2,flatShading:a.flatShading===!0,sizeAttenuation:a.sizeAttenuation===!0,logarithmicDepthBuffer:d,reverseDepthBuffer:M,skinning:_.isSkinnedMesh===!0,morphTargets:y.morphAttributes.position!==void 0,morphNormals:y.morphAttributes.normal!==void 0,morphColors:y.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numDirLights:s.directional.length,numPointLights:s.point.length,numSpotLights:s.spot.length,numSpotLightMaps:s.spotLightMap.length,numRectAreaLights:s.rectArea.length,numHemiLights:s.hemi.length,numDirLightShadows:s.directionalShadowMap.length,numPointLightShadows:s.pointShadowMap.length,numSpotLightShadows:s.spotShadowMap.length,numSpotLightShadowsWithMaps:s.numSpotLightShadowsWithMaps,numLightProbes:s.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:a.dithering,shadowMapEnabled:e.shadowMap.enabled&&u.length>0,shadowMapType:e.shadowMap.type,toneMapping:Ce,decodeVideoTexture:F&&a.map.isVideoTexture===!0&&We.getTransfer(a.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:H&&a.emissiveMap.isVideoTexture===!0&&We.getTransfer(a.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:a.premultipliedAlpha,doubleSided:a.side===2,flipSided:a.side===1,useDepthPacking:a.depthPacking>=0,depthPacking:a.depthPacking||0,index0AttributeName:a.index0AttributeName,extensionClipCullDistance:Se&&a.extensions.clipCullDistance===!0&&r.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(Se&&a.extensions.multiDraw===!0||P)&&r.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:r.has(`KHR_parallel_shader_compile`),customProgramCacheKey:a.customProgramCacheKey()};return we.vertexUv1s=l.has(1),we.vertexUv2s=l.has(2),we.vertexUv3s=l.has(3),l.clear(),we}function _(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(v(n,t),y(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function v(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapCubeUVHeight),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.morphAttributeCount),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function y(e,t){s.disableAll(),t.supportsVertexTextures&&s.enable(0),t.instancing&&s.enable(1),t.instancingColor&&s.enable(2),t.instancingMorph&&s.enable(3),t.matcap&&s.enable(4),t.envMap&&s.enable(5),t.normalMapObjectSpace&&s.enable(6),t.normalMapTangentSpace&&s.enable(7),t.clearcoat&&s.enable(8),t.iridescence&&s.enable(9),t.alphaTest&&s.enable(10),t.vertexColors&&s.enable(11),t.vertexAlphas&&s.enable(12),t.vertexUv1s&&s.enable(13),t.vertexUv2s&&s.enable(14),t.vertexUv3s&&s.enable(15),t.vertexTangents&&s.enable(16),t.anisotropy&&s.enable(17),t.alphaHash&&s.enable(18),t.batching&&s.enable(19),t.dispersion&&s.enable(20),t.batchingColor&&s.enable(21),e.push(s.mask),s.disableAll(),t.fog&&s.enable(0),t.useFog&&s.enable(1),t.flatShading&&s.enable(2),t.logarithmicDepthBuffer&&s.enable(3),t.reverseDepthBuffer&&s.enable(4),t.skinning&&s.enable(5),t.morphTargets&&s.enable(6),t.morphNormals&&s.enable(7),t.morphColors&&s.enable(8),t.premultipliedAlpha&&s.enable(9),t.shadowMapEnabled&&s.enable(10),t.doubleSided&&s.enable(11),t.flipSided&&s.enable(12),t.useDepthPacking&&s.enable(13),t.dithering&&s.enable(14),t.transmission&&s.enable(15),t.sheen&&s.enable(16),t.opaque&&s.enable(17),t.pointsUvs&&s.enable(18),t.decodeVideoTexture&&s.enable(19),t.decodeVideoTextureEmissive&&s.enable(20),t.alphaToCoverage&&s.enable(21),e.push(s.mask)}function b(e){let t=m[e.type],n;if(t){let e=dn[t];n=E.clone(e.uniforms)}else n=e.uniforms;return n}function x(t,n){let r;for(let e=0,t=u.length;e<t;e++){let t=u[e];if(t.cacheKey===n){r=t,++r.usedTimes;break}}return r===void 0&&(r=new ji(e,n,t,a),u.push(r)),r}function S(e){if(--e.usedTimes===0){let t=u.indexOf(e);u[t]=u[u.length-1],u.pop(),e.destroy()}}function C(e){c.remove(e)}function w(){c.dispose()}return{getParameters:g,getProgramCacheKey:_,getUniforms:b,acquireProgram:x,releaseProgram:S,releaseShaderCache:C,programs:u,dispose:w}}function Ii(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function Li(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.z===t.z?e.id-t.id:e.z-t.z:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Ri(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function zi(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(n,r,i,a,o,s){let c=e[t];return c===void 0?(c={id:n.id,object:n,geometry:r,material:i,groupOrder:a,renderOrder:n.renderOrder,z:o,group:s},e[t]=c):(c.id=n.id,c.object=n,c.geometry=r,c.material=i,c.groupOrder=a,c.renderOrder=n.renderOrder,c.z=o,c.group=s),t++,c}function s(e,t,a,s,c,l){let u=o(e,t,a,s,c,l);a.transmission>0?r.push(u):a.transparent===!0?i.push(u):n.push(u)}function c(e,t,a,s,c,l){let u=o(e,t,a,s,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function l(e,t){n.length>1&&n.sort(e||Li),r.length>1&&r.sort(t||Ri),i.length>1&&i.sort(t||Ri)}function u(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:s,unshift:c,finish:u,sort:l}}function Bi(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new zi,e.set(t,[i])):n>=r.length?(i=new zi,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function Vi(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`DirectionalLight`:n={direction:new q,color:new J};break;case`SpotLight`:n={position:new q,direction:new q,color:new J,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new q,color:new J,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new q,skyColor:new J,groundColor:new J};break;case`RectAreaLight`:n={color:new J,position:new q,halfWidth:new q,halfHeight:new q}}return e[t.id]=n,n}}}function Hi(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`DirectionalLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new V};break;case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new V};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new V,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var Ui=0;function Wi(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function Gi(e){let t=new Vi,n=Hi(),r={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new q);let i=new q,a=new nt,o=new nt;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0;i.sort(Wi);for(let e=0,y=i.length;e<y;e++){let y=i[e],b=y.color,x=y.intensity,S=y.distance,C=y.shadow&&y.shadow.map?y.shadow.map.texture:null;if(y.isAmbientLight)a+=b.r*x,o+=b.g*x,s+=b.b*x;else if(y.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(y.sh.coefficients[e],x);v++}else if(y.isDirectionalLight){let e=t.get(y);if(e.color.copy(y.color).multiplyScalar(y.intensity),y.castShadow){let e=y.shadow,t=n.get(y);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[c]=t,r.directionalShadowMap[c]=C,r.directionalShadowMatrix[c]=y.shadow.matrix,p++}r.directional[c]=e,c++}else if(y.isSpotLight){let e=t.get(y);e.position.setFromMatrixPosition(y.matrixWorld),e.color.copy(b).multiplyScalar(x),e.distance=S,e.coneCos=Math.cos(y.angle),e.penumbraCos=Math.cos(y.angle*(1-y.penumbra)),e.decay=y.decay,r.spot[u]=e;let i=y.shadow;if(y.map&&(r.spotLightMap[g]=y.map,g++,i.updateMatrices(y),y.castShadow&&_++),r.spotLightMatrix[u]=i.matrix,y.castShadow){let e=n.get(y);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[u]=e,r.spotShadowMap[u]=C,h++}u++}else if(y.isRectAreaLight){let e=t.get(y);e.color.copy(b).multiplyScalar(x),e.halfWidth.set(y.width*.5,0,0),e.halfHeight.set(0,y.height*.5,0),r.rectArea[d]=e,d++}else if(y.isPointLight){let e=t.get(y);if(e.color.copy(y.color).multiplyScalar(y.intensity),e.distance=y.distance,e.decay=y.decay,y.castShadow){let e=y.shadow,t=n.get(y);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[l]=t,r.pointShadowMap[l]=C,r.pointShadowMatrix[l]=y.shadow.matrix,m++}r.point[l]=e,l++}else if(y.isHemisphereLight){let e=t.get(y);e.skyColor.copy(y.color).multiplyScalar(x),e.groundColor.copy(y.groundColor).multiplyScalar(x),r.hemi[f]=e,f++}}d>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=Q.LTC_FLOAT_1,r.rectAreaLTC2=Q.LTC_FLOAT_2):(r.rectAreaLTC1=Q.LTC_HALF_1,r.rectAreaLTC2=Q.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let y=r.hash;(y.directionalLength!==c||y.pointLength!==l||y.spotLength!==u||y.rectAreaLength!==d||y.hemiLength!==f||y.numDirectionalShadows!==p||y.numPointShadows!==m||y.numSpotShadows!==h||y.numSpotMaps!==g||y.numLightProbes!==v)&&(r.directional.length=c,r.spot.length=u,r.rectArea.length=d,r.point.length=l,r.hemi.length=f,r.directionalShadow.length=p,r.directionalShadowMap.length=p,r.pointShadow.length=m,r.pointShadowMap.length=m,r.spotShadow.length=h,r.spotShadowMap.length=h,r.directionalShadowMatrix.length=p,r.pointShadowMatrix.length=m,r.spotLightMatrix.length=h+g-_,r.spotLightMap.length=g,r.numSpotLightShadowsWithMaps=_,r.numLightProbes=v,y.directionalLength=c,y.pointLength=l,y.spotLength=u,y.rectAreaLength=d,y.hemiLength=f,y.numDirectionalShadows=p,y.numPointShadows=m,y.numSpotShadows=h,y.numSpotMaps=g,y.numLightProbes=v,r.version=Ui++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=t.matrixWorldInverse;for(let t=0,f=e.length;t<f;t++){let f=e[t];if(f.isDirectionalLight){let e=r.directional[n];e.direction.setFromMatrixPosition(f.matrixWorld),i.setFromMatrixPosition(f.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(d),n++}else if(f.isSpotLight){let e=r.spot[c];e.position.setFromMatrixPosition(f.matrixWorld),e.position.applyMatrix4(d),e.direction.setFromMatrixPosition(f.matrixWorld),i.setFromMatrixPosition(f.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(d),c++}else if(f.isRectAreaLight){let e=r.rectArea[l];e.position.setFromMatrixPosition(f.matrixWorld),e.position.applyMatrix4(d),o.identity(),a.copy(f.matrixWorld),a.premultiply(d),o.extractRotation(a),e.halfWidth.set(f.width*.5,0,0),e.halfHeight.set(0,f.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),l++}else if(f.isPointLight){let e=r.point[s];e.position.setFromMatrixPosition(f.matrixWorld),e.position.applyMatrix4(d),s++}else if(f.isHemisphereLight){let e=r.hemi[u];e.direction.setFromMatrixPosition(f.matrixWorld),e.direction.transformDirection(d),u++}}}return{setup:s,setupView:c,state:r}}function Ki(e){let t=new Gi(e),n=[],r=[];function i(e){l.camera=e,n.length=0,r.length=0}function a(e){n.push(e)}function o(e){r.push(e)}function s(){t.setup(n)}function c(e){t.setupView(n,e)}let l={lightsArray:n,shadowsArray:r,camera:null,lights:t,transmissionRenderTarget:{}};return{init:i,state:l,setupLights:s,setupLightsView:c,pushLight:a,pushShadow:o}}function qi(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new Ki(e),t.set(n,[a])):r>=i.length?(a=new Ki(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var Ji=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Yi=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function Xi(e,t,n){let r=new z,i=new V,a=new V,o=new we,s=new Ue({depthPacking:ne}),c=new ft,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new Ot({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new V},radius:{value:4}},vertexShader:Ji,fragmentShader:Yi}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new _t;m.setAttribute(`position`,new lt(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new Z(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let _=this.type;this.render=function(t,n,s){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||t.length===0)return;let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=_!==3&&this.type===3,m=_===3&&this.type!==3;for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){console.warn(`THREE.WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let h=d.getFrameExtents();if(i.multiply(h),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/h.x),i.x=a.x*h.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/h.y),i.y=a.y*h.y,d.mapSize.y=a.y)),d.map===null||p===!0||m===!0){let e=this.type===3?{}:{minFilter:ke,magFilter:ke};d.map!==null&&d.map.dispose(),d.map=new ze(i.x,i.y,e),d.map.texture.name=l.name+`.shadowMap`,d.camera.updateProjectionMatrix()}e.setRenderTarget(d.map),e.clear();let g=d.getViewportCount();for(let e=0;e<g;e++){let t=d.getViewport(e);o.set(a.x*t.x,a.y*t.y,a.x*t.z,a.y*t.w),f.viewport(o),d.updateMatrices(l,e),r=d.getFrustum(),b(n,s,d.camera,l,this.type)}d.isPointLightShadow!==!0&&this.type===3&&v(d,s),d.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(c,l,d)};function v(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null&&(n.mapPass=new ze(i.x,i.y)),f.uniforms.shadow_pass.value=n.map.texture,f.uniforms.resolution.value=n.mapSize,f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value=n.mapSize,p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function y(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,x)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function b(n,i,a,o,s){if(n.visible===!1)return;if(n.layers.test(i.layers)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&s===3)&&(!n.frustumCulled||r.intersectsObject(n))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),c=n.material;if(Array.isArray(c)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=c[u.materialIndex];if(d&&d.visible){let t=y(n,d,o,s);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(c.visible){let t=y(n,c,o,s);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let c=n.children;for(let e=0,t=c.length;e<t;e++)b(c[e],i,a,o,s)}function x(e){e.target.removeEventListener(`dispose`,x);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}var Zi={0:1,2:6,4:7,3:5,1:0,6:2,7:4,5:3};function Qi(e,t){function n(){let t=!1,n=new we,r=null,i=new we(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let e=t.get(`EXT_clip_control`);r?e.clipControlEXT(e.LOWER_LEFT_EXT,e.ZERO_TO_ONE_EXT):e.clipControlEXT(e.LOWER_LEFT_EXT,e.NEGATIVE_ONE_TO_ONE_EXT);let n=o;o=null,this.setClear(n)}r=e},getReversed:function(){return r},setTest:function(t){t?H(e.DEPTH_TEST):U(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=Zi[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(r&&(t=1-t),e.clearDepth(t),o=t)},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?H(e.STENCIL_TEST):U(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c=new WeakMap,l=new WeakMap,u={},d={},f=new WeakMap,p=[],m=null,h=!1,g=null,_=null,v=null,y=null,b=null,x=null,S=null,C=new J(0,0,0),w=0,T=!1,E=null,D=null,O=null,k=null,A=null,j=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),M=!1,N=0,P=e.getParameter(e.VERSION);P.indexOf(`WebGL`)===-1?P.indexOf(`OpenGL ES`)!==-1&&(N=parseFloat(/^OpenGL ES (\d)/.exec(P)[1]),M=N>=2):(N=parseFloat(/^WebGL (\d)/.exec(P)[1]),M=N>=1);let F=null,I={},L=e.getParameter(e.SCISSOR_BOX),R=e.getParameter(e.VIEWPORT),z=new we().fromArray(L),ee=new we().fromArray(R);function B(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let V={};V[e.TEXTURE_2D]=B(e.TEXTURE_2D,e.TEXTURE_2D,1),V[e.TEXTURE_CUBE_MAP]=B(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),V[e.TEXTURE_2D_ARRAY]=B(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),V[e.TEXTURE_3D]=B(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),H(e.DEPTH_TEST),o.setFunc(3),se(!1),ce(1),H(e.CULL_FACE),W(0);function H(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function U(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function te(t,n){return d[t]!==n&&(e.bindFramebuffer(t,n),d[t]=n,t===e.DRAW_FRAMEBUFFER&&(d[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(d[e.DRAW_FRAMEBUFFER]=n),!0)}function ne(t,n){let r=p,i=!1;if(t){r=f.get(n),r===void 0&&(r=[],f.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function re(t){return m!==t&&(e.useProgram(t),m=t,!0)}let ie={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};ie[103]=e.MIN,ie[104]=e.MAX;let ae={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function W(t,n,r,i,a,o,s,c,l,u){if(t===0)h===!0&&(U(e.BLEND),h=!1);else if(h===!1&&(H(e.BLEND),h=!0),t!==5){if(t!==g||u!==T){if((_!==100||b!==100)&&(e.blendEquation(e.FUNC_ADD),_=100,b=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.ZERO,e.SRC_COLOR,e.ZERO,e.SRC_ALPHA);break;default:console.error(`THREE.WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.SRC_ALPHA,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFunc(e.ZERO,e.SRC_COLOR);break;default:console.error(`THREE.WebGLState: Invalid blending: `,t)}v=null,y=null,x=null,S=null,C.set(0,0,0),w=0,g=t,T=u}}else a||=n,o||=r,s||=i,(n!==_||a!==b)&&(e.blendEquationSeparate(ie[n],ie[a]),_=n,b=a),(r!==v||i!==y||o!==x||s!==S)&&(e.blendFuncSeparate(ae[r],ae[i],ae[o],ae[s]),v=r,y=i,x=o,S=s),(c.equals(C)===!1||l!==w)&&(e.blendColor(c.r,c.g,c.b,l),C.copy(c),w=l),g=t,T=!1}function oe(t,n){t.side===2?U(e.CULL_FACE):H(e.CULL_FACE);let r=t.side===1;n&&(r=!r),se(r),t.blending===1&&t.transparent===!1?W(0):W(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),le(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?H(e.SAMPLE_ALPHA_TO_COVERAGE):U(e.SAMPLE_ALPHA_TO_COVERAGE)}function se(t){E!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),E=t)}function ce(t){t===0?U(e.CULL_FACE):(H(e.CULL_FACE),t!==D&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),D=t}function G(t){t!==O&&(M&&e.lineWidth(t),O=t)}function le(t,n,r){t?(H(e.POLYGON_OFFSET_FILL),(k!==n||A!==r)&&(e.polygonOffset(n,r),k=n,A=r)):U(e.POLYGON_OFFSET_FILL)}function ue(t){t?H(e.SCISSOR_TEST):U(e.SCISSOR_TEST)}function K(t){t===void 0&&(t=e.TEXTURE0+j-1),F!==t&&(e.activeTexture(t),F=t)}function de(t,n,r){r===void 0&&(r=F===null?e.TEXTURE0+j-1:F);let i=I[r];i===void 0&&(i={type:void 0,texture:void 0},I[r]=i),(i.type!==t||i.texture!==n)&&(F!==r&&(e.activeTexture(r),F=r),e.bindTexture(t,n||V[t]),i.type=t,i.texture=n)}function fe(){let t=I[F];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function pe(){try{e.compressedTexImage2D.apply(e,arguments)}catch(e){console.error(`THREE.WebGLState:`,e)}}function me(){try{e.compressedTexImage3D.apply(e,arguments)}catch(e){console.error(`THREE.WebGLState:`,e)}}function he(){try{e.texSubImage2D.apply(e,arguments)}catch(e){console.error(`THREE.WebGLState:`,e)}}function ge(){try{e.texSubImage3D.apply(e,arguments)}catch(e){console.error(`THREE.WebGLState:`,e)}}function _e(){try{e.compressedTexSubImage2D.apply(e,arguments)}catch(e){console.error(`THREE.WebGLState:`,e)}}function ve(){try{e.compressedTexSubImage3D.apply(e,arguments)}catch(e){console.error(`THREE.WebGLState:`,e)}}function ye(){try{e.texStorage2D.apply(e,arguments)}catch(e){console.error(`THREE.WebGLState:`,e)}}function be(){try{e.texStorage3D.apply(e,arguments)}catch(e){console.error(`THREE.WebGLState:`,e)}}function xe(){try{e.texImage2D.apply(e,arguments)}catch(e){console.error(`THREE.WebGLState:`,e)}}function Se(){try{e.texImage3D.apply(e,arguments)}catch(e){console.error(`THREE.WebGLState:`,e)}}function Ce(t){z.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),z.copy(t))}function Te(t){ee.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ee.copy(t))}function q(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),r.set(t,i))}function Ee(t,n){let r=l.get(n).get(t);c.get(n)!==r&&(e.uniformBlockBinding(n,r,t.__bindingPointIndex),c.set(n,r))}function De(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),u={},F=null,I={},d={},f=new WeakMap,p=[],m=null,h=!1,g=null,_=null,v=null,y=null,b=null,x=null,S=null,C=new J(0,0,0),w=0,T=!1,E=null,D=null,O=null,k=null,A=null,z.set(0,0,e.canvas.width,e.canvas.height),ee.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:H,disable:U,bindFramebuffer:te,drawBuffers:ne,useProgram:re,setBlending:W,setMaterial:oe,setFlipSided:se,setCullFace:ce,setLineWidth:G,setPolygonOffset:le,setScissorTest:ue,activeTexture:K,bindTexture:de,unbindTexture:fe,compressedTexImage2D:pe,compressedTexImage3D:me,texImage2D:xe,texImage3D:Se,updateUBOMapping:q,uniformBlockBinding:Ee,texStorage2D:ye,texStorage3D:be,texSubImage2D:he,texSubImage3D:ge,compressedTexSubImage2D:_e,compressedTexSubImage3D:ve,scissor:Ce,viewport:Te,reset:De}}function $i(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new V,u=new WeakMap,d,f=new WeakMap,p=!1;try{p=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function m(e,t){return p?new OffscreenCanvas(e,t):Je(`canvas`)}function h(e,t,n){let r=1,i=de(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);d===void 0&&(d=m(n,a));let o=t?m(n,a):d;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),console.warn(`THREE.WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&console.warn(`THREE.WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function g(e){return e.generateMipmaps}function _(t){e.generateMipmap(t)}function v(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function y(n,r,i,a,o=!1){if(n!==null){if(e[n]!==void 0)return e[n];console.warn(`THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let s=r;if(r===e.RED&&(i===e.FLOAT&&(s=e.R32F),i===e.HALF_FLOAT&&(s=e.R16F),i===e.UNSIGNED_BYTE&&(s=e.R8)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(s=e.R8UI),i===e.UNSIGNED_SHORT&&(s=e.R16UI),i===e.UNSIGNED_INT&&(s=e.R32UI),i===e.BYTE&&(s=e.R8I),i===e.SHORT&&(s=e.R16I),i===e.INT&&(s=e.R32I)),r===e.RG&&(i===e.FLOAT&&(s=e.RG32F),i===e.HALF_FLOAT&&(s=e.RG16F),i===e.UNSIGNED_BYTE&&(s=e.RG8)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(s=e.RG8UI),i===e.UNSIGNED_SHORT&&(s=e.RG16UI),i===e.UNSIGNED_INT&&(s=e.RG32UI),i===e.BYTE&&(s=e.RG8I),i===e.SHORT&&(s=e.RG16I),i===e.INT&&(s=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(s=e.RGB8UI),i===e.UNSIGNED_SHORT&&(s=e.RGB16UI),i===e.UNSIGNED_INT&&(s=e.RGB32UI),i===e.BYTE&&(s=e.RGB8I),i===e.SHORT&&(s=e.RGB16I),i===e.INT&&(s=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(s=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(s=e.RGBA16UI),i===e.UNSIGNED_INT&&(s=e.RGBA32UI),i===e.BYTE&&(s=e.RGBA8I),i===e.SHORT&&(s=e.RGBA16I),i===e.INT&&(s=e.RGBA32I)),r===e.RGB&&i===e.UNSIGNED_INT_5_9_9_9_REV&&(s=e.RGB9_E5),r===e.RGBA){let t=o?gt:We.getTransfer(a);i===e.FLOAT&&(s=e.RGBA32F),i===e.HALF_FLOAT&&(s=e.RGBA16F),i===e.UNSIGNED_BYTE&&(s=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT_4_4_4_4&&(s=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(s=e.RGB5_A1)}return(s===e.R16F||s===e.R32F||s===e.RG16F||s===e.RG32F||s===e.RGBA16F||s===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),s}function b(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,console.warn(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function S(e,t){return g(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps!==void 0&&e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function C(e){let t=e.target;t.removeEventListener(`dispose`,C),T(t),t.isVideoTexture&&u.delete(t)}function w(e){let t=e.target;t.removeEventListener(`dispose`,w),D(t)}function T(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=f.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&E(e),Object.keys(i).length===0&&f.delete(n)}r.remove(e)}function E(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=f.get(i);delete a[n.__cacheKey],o.memory.textures--}function D(t){let n=r.get(t);if(t.depthTexture&&(t.depthTexture.dispose(),r.remove(t.depthTexture)),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let i=t.textures;for(let t=0,n=i.length;t<n;t++){let n=r.get(i[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(i[t])}r.remove(t)}let O=0;function k(){O=0}function A(){let e=O;return e>=i.maxTextures&&console.warn(`THREE.WebGLTextures: Trying to use `+e+` texture units while this GPU supports only `+i.maxTextures),O+=1,e}function j(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function M(t,i){let a=r.get(t);if(t.isVideoTexture&&ue(t),t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)console.warn(`THREE.WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)console.warn(`THREE.WebGLRenderer: Texture marked for update but image is incomplete`);else{B(a,t,i);return}}n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function N(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?B(a,t,i):n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i)}function P(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?B(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)}function F(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?H(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let I={[Oe]:e.REPEAT,[rt]:e.CLAMP_TO_EDGE,[Ge]:e.MIRRORED_REPEAT},L={[ke]:e.NEAREST,[Pt]:e.NEAREST_MIPMAP_NEAREST,[Et]:e.NEAREST_MIPMAP_LINEAR,[x]:e.LINEAR,[bt]:e.LINEAR_MIPMAP_NEAREST,[Be]:e.LINEAR_MIPMAP_LINEAR},R={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function z(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&console.warn(`THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,I[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,I[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,I[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,L[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,L[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,R[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function ee(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,C));let i=n.source,a=f.get(i);a===void 0&&(a={},f.set(i,a));let s=j(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&E(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function B(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=ee(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let d=r.get(u);if(u.version!==d.__version||l===!0){n.activeTexture(e.TEXTURE0+s);let t=We.getPrimaries(We.workingColorSpace),r=o.colorSpace===``?null:We.getPrimaries(o.colorSpace),f=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),e.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,f);let p=h(o.image,!1,i.maxTextureSize);p=K(o,p);let m=a.convert(o.format,o.colorSpace),v=a.convert(o.type),x=y(o.internalFormat,m,v,o.colorSpace,o.isVideoTexture);z(c,o);let C,w=o.mipmaps,T=o.isVideoTexture!==!0,E=d.__version===void 0||l===!0,D=u.dataReady,O=S(o,p);if(o.isDepthTexture)x=b(o.format===he,o.type),E&&(T?n.texStorage2D(e.TEXTURE_2D,1,x,p.width,p.height):n.texImage2D(e.TEXTURE_2D,0,x,p.width,p.height,0,m,v,null));else if(o.isDataTexture){if(w.length>0){T&&E&&n.texStorage2D(e.TEXTURE_2D,O,x,w[0].width,w[0].height);for(let t=0,r=w.length;t<r;t++)C=w[t],T?D&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,C.width,C.height,m,v,C.data):n.texImage2D(e.TEXTURE_2D,t,x,C.width,C.height,0,m,v,C.data);o.generateMipmaps=!1}else T?(E&&n.texStorage2D(e.TEXTURE_2D,O,x,p.width,p.height),D&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,p.width,p.height,m,v,p.data)):n.texImage2D(e.TEXTURE_2D,0,x,p.width,p.height,0,m,v,p.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){T&&E&&n.texStorage3D(e.TEXTURE_2D_ARRAY,O,x,w[0].width,w[0].height,p.depth);for(let t=0,r=w.length;t<r;t++)if(C=w[t],o.format!==1023){if(m!==null){if(T){if(D){if(o.layerUpdates.size>0){let r=je(C.width,C.height,o.format,o.type);for(let i of o.layerUpdates){let a=C.data.subarray(i*r/C.data.BYTES_PER_ELEMENT,(i+1)*r/C.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,i,C.width,C.height,1,m,a)}o.clearLayerUpdates()}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,C.width,C.height,p.depth,m,C.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,t,x,C.width,C.height,p.depth,0,C.data,0,0)}else console.warn(`THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else T?D&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,C.width,C.height,p.depth,m,v,C.data):n.texImage3D(e.TEXTURE_2D_ARRAY,t,x,C.width,C.height,p.depth,0,m,v,C.data)}else{T&&E&&n.texStorage2D(e.TEXTURE_2D,O,x,w[0].width,w[0].height);for(let t=0,r=w.length;t<r;t++)C=w[t],o.format===1023?T?D&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,C.width,C.height,m,v,C.data):n.texImage2D(e.TEXTURE_2D,t,x,C.width,C.height,0,m,v,C.data):m===null?console.warn(`THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):T?D&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,C.width,C.height,m,C.data):n.compressedTexImage2D(e.TEXTURE_2D,t,x,C.width,C.height,0,C.data)}}else if(o.isDataArrayTexture){if(T){if(E&&n.texStorage3D(e.TEXTURE_2D_ARRAY,O,x,p.width,p.height,p.depth),D){if(o.layerUpdates.size>0){let t=je(p.width,p.height,o.format,o.type);for(let r of o.layerUpdates){let i=p.data.subarray(r*t/p.data.BYTES_PER_ELEMENT,(r+1)*t/p.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,r,p.width,p.height,1,m,v,i)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,p.width,p.height,p.depth,m,v,p.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,x,p.width,p.height,p.depth,0,m,v,p.data)}else if(o.isData3DTexture)T?(E&&n.texStorage3D(e.TEXTURE_3D,O,x,p.width,p.height,p.depth),D&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,p.width,p.height,p.depth,m,v,p.data)):n.texImage3D(e.TEXTURE_3D,0,x,p.width,p.height,p.depth,0,m,v,p.data);else if(o.isFramebufferTexture){if(E){if(T)n.texStorage2D(e.TEXTURE_2D,O,x,p.width,p.height);else{let t=p.width,r=p.height;for(let i=0;i<O;i++)n.texImage2D(e.TEXTURE_2D,i,x,t,r,0,m,v,null),t>>=1,r>>=1}}}else if(w.length>0){if(T&&E){let t=de(w[0]);n.texStorage2D(e.TEXTURE_2D,O,x,t.width,t.height)}for(let t=0,r=w.length;t<r;t++)C=w[t],T?D&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,m,v,C):n.texImage2D(e.TEXTURE_2D,t,x,m,v,C);o.generateMipmaps=!1}else if(T){if(E){let t=de(p);n.texStorage2D(e.TEXTURE_2D,O,x,t.width,t.height)}D&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,m,v,p)}else n.texImage2D(e.TEXTURE_2D,0,x,m,v,p);g(o)&&_(c),d.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function H(t,o,s){if(o.image.length!==6)return;let c=ee(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=We.getPrimaries(We.workingColorSpace),r=o.colorSpace===``?null:We.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),e.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=h(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=K(o,m[e]);let v=m[0],b=a.convert(o.format,o.colorSpace),x=a.convert(o.type),C=y(o.internalFormat,b,x,o.colorSpace),w=o.isVideoTexture!==!0,T=u.__version===void 0||c===!0,E=l.dataReady,D=S(o,v);z(e.TEXTURE_CUBE_MAP,o);let O;if(f){w&&T&&n.texStorage2D(e.TEXTURE_CUBE_MAP,D,C,v.width,v.height);for(let t=0;t<6;t++){O=m[t].mipmaps;for(let r=0;r<O.length;r++){let i=O[r];o.format===1023?w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,b,x,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,C,i.width,i.height,0,b,x,i.data):b===null?console.warn(`THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):w?E&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,b,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,C,i.width,i.height,0,i.data)}}}else{if(O=o.mipmaps,w&&T){O.length>0&&D++;let t=de(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,D,C,t.width,t.height)}for(let t=0;t<6;t++)if(p){w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,b,x,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,C,m[t].width,m[t].height,0,b,x,m[t].data);for(let r=0;r<O.length;r++){let i=O[r].image[t].image;w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,b,x,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,C,i.width,i.height,0,b,x,i.data)}}else{w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,b,x,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,C,b,x,m[t]);for(let r=0;r<O.length;r++){let i=O[r];w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,b,x,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,C,b,x,i.image[t])}}}g(o)&&_(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function U(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=y(o.internalFormat,d,f,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),le(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,G(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function te(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=b(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,l=G(n);le(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,l,o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,l,o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=y(o.internalFormat,c,l,o.colorSpace),d=G(n);r&&le(n)===!1?e.renderbufferStorageMultisample(e.RENDERBUFFER,d,u,n.width,n.height):le(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,d,u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function ne(t,i){if(i&&i.isWebGLCubeRenderTarget)throw Error(`Depth Texture with cube render targets is not supported`);if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`renderTarget.depthTexture must be an instance of THREE.DepthTexture`);let a=r.get(i.depthTexture);a.__renderTarget=i,a.__webglTexture&&i.depthTexture.image.width===i.width&&i.depthTexture.image.height===i.height||(i.depthTexture.image.width=i.width,i.depthTexture.image.height=i.height,i.depthTexture.needsUpdate=!0),M(i.depthTexture,0);let o=a.__webglTexture,c=G(i);if(i.depthTexture.format===1026)le(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,o,0,c):e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,o,0);else if(i.depthTexture.format===1027)le(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.TEXTURE_2D,o,0,c):e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.TEXTURE_2D,o,0);else throw Error(`Unknown depthTexture format`)}function re(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)throw Error(`target.depthTexture not supported in Cube render targets`);ne(i.__webglFramebuffer,t)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),te(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),te(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}function ie(t,n,i){let a=r.get(t);n!==void 0&&U(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&re(t)}function ae(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,w);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps&&i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps&&i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&le(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=y(r.internalFormat,i,o,r.colorSpace,t.isXRRenderTarget===!0),u=G(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),te(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),z(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps&&i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)U(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else U(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);g(i)&&_(e.TEXTURE_CUBE_MAP),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a);n.bindTexture(e.TEXTURE_2D,o.__webglTexture),z(e.TEXTURE_2D,a),U(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,e.TEXTURE_2D,0),g(a)&&_(e.TEXTURE_2D)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),z(r,i),i.mipmaps&&i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)U(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else U(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);g(i)&&_(r),n.unbindTexture()}t.depthBuffer&&re(t)}function W(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(g(a)){let t=v(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),_(t),n.unbindTexture()}}}let oe=[],se=[];function ce(t){if(t.samples>0){if(le(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(oe.length=0,se.length=0,oe.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.resolveDepthBuffer===!1&&(oe.push(l),se.push(l),e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,se)),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,oe))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.resolveDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}}function G(e){return Math.min(i.maxSamples,e.samples)}function le(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function ue(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}function K(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(We.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&console.warn(`THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):console.error(`THREE.WebGLTextures: Unsupported texture color space:`,n)),t}function de(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=A,this.resetTextureUnits=k,this.setTexture2D=M,this.setTexture2DArray=N,this.setTexture3D=P,this.setTextureCube=F,this.rebindTextures=ie,this.setupRenderTarget=ae,this.updateRenderTargetMipmap=W,this.updateMultisampleRenderTarget=ce,this.setupDepthRenderbuffer=re,this.setupFrameBufferTexture=U,this.useMultisampledRTT=le}function ea(e,t){function n(n,r=``){let i,a=We.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1024)return e.LUMINANCE;if(n===1025)return e.LUMINANCE_ALPHA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496){if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36492)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var ta={type:`move`},na=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new K,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new K,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new q,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new q),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new K,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new q,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new q),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.rotation,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n),i!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.rotation,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1));o!==null&&(r=t.getPose(e.targetRaySpace,n),r===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(ta)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new K;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},ra=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,ia=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,aa=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t,n){if(this.texture===null){let r=new te,i=e.properties.get(r);i.__webglTexture=t.texture,(t.depthNear!==n.depthNear||t.depthFar!==n.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=r}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new Ot({vertexShader:ra,fragmentShader:ia,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Z(new _e(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},oa=class extends C{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=new aa,h=t.getContextAttributes(),g=null,_=null,v=[],y=[],b=new V,x=null,S=new k;S.viewport=new we;let C=new k;C.viewport=new we;let w=[S,C],T=new ot,E=null,D=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=v[e];return t===void 0&&(t=new na,v[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=v[e];return t===void 0&&(t=new na,v[e]=t),t.getGripSpace()},this.getHand=function(e){let t=v[e];return t===void 0&&(t=new na,v[e]=t),t.getHandSpace()};function O(e){let t=y.indexOf(e.inputSource);if(t===-1)return;let n=v[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function A(){r.removeEventListener(`select`,O),r.removeEventListener(`selectstart`,O),r.removeEventListener(`selectend`,O),r.removeEventListener(`squeeze`,O),r.removeEventListener(`squeezestart`,O),r.removeEventListener(`squeezeend`,O),r.removeEventListener(`end`,A),r.removeEventListener(`inputsourceschange`,j);for(let e=0;e<v.length;e++){let t=y[e];t!==null&&(y[e]=null,v[e].disconnect(t))}E=null,D=null,m.reset(),e.setRenderTarget(g),f=null,d=null,u=null,r=null,_=null,B.stop(),n.isPresenting=!1,e.setPixelRatio(x),e.setSize(b.width,b.height,!1),n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&console.warn(`THREE.WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&console.warn(`THREE.WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if(r=l,r!==null){if(g=e.getRenderTarget(),r.addEventListener(`select`,O),r.addEventListener(`selectstart`,O),r.addEventListener(`selectend`,O),r.addEventListener(`squeeze`,O),r.addEventListener(`squeezestart`,O),r.addEventListener(`squeezeend`,O),r.addEventListener(`end`,A),r.addEventListener(`inputsourceschange`,j),h.xrCompatible!==!0&&await t.makeXRCompatible(),x=e.getPixelRatio(),e.getSize(b),r.enabledFeatures!==void 0&&r.enabledFeatures.includes(`layers`)){let n=null,a=null,o=null;h.depth&&(o=h.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=h.stencil?he:Dt,a=h.stencil?R:Se);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=new XRWebGLBinding(r,t),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),_=new ze(d.textureWidth,d.textureHeight,{format:ae,type:be,depthTexture:new M(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:h.stencil,colorSpace:e.outputColorSpace,samples:h.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:h.antialias,alpha:!0,depth:h.depth,stencil:h.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),_=new ze(f.framebufferWidth,f.framebufferHeight,{format:ae,type:be,colorSpace:e.outputColorSpace,stencilBuffer:h.stencil})}_.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),B.setContext(r),B.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function j(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=y.indexOf(n);r>=0&&(y[r]=null,v[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=y.indexOf(n);if(r===-1){for(let e=0;e<v.length;e++)if(e>=y.length){y.push(n),r=e;break}else if(y[e]===null){y[e]=n,r=e;break}if(r===-1)break}let i=v[r];i&&i.connect(n)}}let N=new q,P=new q;function F(e,t,n){N.setFromMatrixPosition(t.matrixWorld),P.setFromMatrixPosition(n.matrixWorld);let r=N.distanceTo(P),i=t.projectionMatrix.elements,a=n.projectionMatrix.elements,o=i[14]/(i[10]-1),s=i[14]/(i[10]+1),c=(i[9]+1)/i[5],l=(i[9]-1)/i[5],u=(i[8]-1)/i[0],d=(a[8]+1)/a[0],f=o*u,p=o*d,m=r/(-u+d),h=m*-u;if(t.matrixWorld.decompose(e.position,e.quaternion,e.scale),e.translateX(h),e.translateZ(m),e.matrixWorld.compose(e.position,e.quaternion,e.scale),e.matrixWorldInverse.copy(e.matrixWorld).invert(),i[10]===-1)e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse);else{let t=o+m,n=s+m,i=f-h,a=p+(r-h),u=c*s/n*t,d=l*s/n*t;e.projectionMatrix.makePerspective(i,a,u,d,t,n),e.projectionMatrixInverse.copy(e.projectionMatrix).invert()}}function I(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;m.texture!==null&&(m.depthNear>0&&(t=m.depthNear),m.depthFar>0&&(n=m.depthFar)),T.near=C.near=S.near=t,T.far=C.far=S.far=n,(E!==T.near||D!==T.far)&&(r.updateRenderState({depthNear:T.near,depthFar:T.far}),E=T.near,D=T.far),S.layers.mask=e.layers.mask|2,C.layers.mask=e.layers.mask|4,T.layers.mask=S.layers.mask|C.layers.mask;let i=e.parent,a=T.cameras;I(T,i);for(let e=0;e<a.length;e++)I(a[e],i);a.length===2?F(T,S,C):T.projectionMatrix.copy(S.projectionMatrix),L(e,T,i)};function L(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=$e*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return T},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(T)};let z=null;function ee(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(_,f.framebuffer),e.setRenderTarget(_));let n=!1;t.length!==T.cameras.length&&(T.cameras.length=0,n=!0);for(let r=0;r<t.length;r++){let i=t[r],a=null;if(f!==null)a=f.getViewport(i);else{let t=u.getViewSubImage(d,i);a=t.viewport,r===0&&(e.setRenderTargetTextures(_,t.colorTexture,d.ignoreDepthValues?void 0:t.depthStencilTexture),e.setRenderTarget(_))}let o=w[r];o===void 0&&(o=new k,o.layers.enable(r),o.viewport=new we,w[r]=o),o.matrix.fromArray(i.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(i.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),r===0&&(T.matrix.copy(o.matrix),T.matrix.decompose(T.position,T.quaternion,T.scale)),n===!0&&T.cameras.push(o)}let i=r.enabledFeatures;if(i&&i.includes(`depth-sensing`)){let n=u.getDepthInformation(t[0]);n&&n.isValid&&n.texture&&m.init(e,n,r.renderState)}}for(let e=0;e<v.length;e++){let t=y[e],n=v[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}z&&z(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}let B=new cn;B.setAnimationLoop(ee),this.setAnimationLoop=function(e){z=e},this.dispose=function(){}}},sa=new Ze,ca=new nt;function la(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,ut(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isMeshBasicMaterial||t.isMeshLambertMaterial?a(e,t):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,sa.copy(o),sa.x*=-1,sa.y*=-1,sa.z*=-1,a.isCubeTexture&&a.isRenderTargetTexture===!1&&(sa.y*=-1,sa.z*=-1),e.envMapRotation.value.setFromMatrix4(ca.makeRotationFromEuler(sa)),e.flipEnvMap.value=a.isCubeTexture&&a.isRenderTargetTexture===!1?-1:1,e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessRange[0],e.iridescenceThicknessMaximum.value=t.iridescenceThicknessRange[1],t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function ua(e,t,n,r){let i={},a={},o=[],s=e.getParameter(e.MAX_UNIFORM_BUFFER_BINDINGS);function c(e,t){let n=t.program;r.uniformBlockBinding(e,n)}function l(e,n){let o=i[e.id];o===void 0&&(m(e),o=u(e),i[e.id]=o,e.addEventListener(`dispose`,g));let s=n.program;r.updateUBOMapping(e,s);let c=t.render.frame;a[e.id]!==c&&(f(e),a[e.id]=c)}function u(t){let n=d();t.__bindingPointIndex=n;let r=e.createBuffer(),i=t.__size,a=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,r),e.bufferData(e.UNIFORM_BUFFER,i,a),e.bindBuffer(e.UNIFORM_BUFFER,null),e.bindBufferBase(e.UNIFORM_BUFFER,n,r),r}function d(){for(let e=0;e<s;e++)if(o.indexOf(e)===-1)return o.push(e),e;return console.error(`THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached.`),0}function f(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let t=0,n=r.length;t<n;t++){let n=Array.isArray(r[t])?r[t]:[r[t]];for(let r=0,i=n.length;r<i;r++){let i=n[r];if(p(i,t,r,a)===!0){let t=i.__offset,n=Array.isArray(i.value)?i.value:[i.value],r=0;for(let a=0;a<n.length;a++){let o=n[a],s=h(o);typeof o==`number`||typeof o==`boolean`?(i.__data[0]=o,e.bufferSubData(e.UNIFORM_BUFFER,t+r,i.__data)):o.isMatrix3?(i.__data[0]=o.elements[0],i.__data[1]=o.elements[1],i.__data[2]=o.elements[2],i.__data[3]=0,i.__data[4]=o.elements[3],i.__data[5]=o.elements[4],i.__data[6]=o.elements[5],i.__data[7]=0,i.__data[8]=o.elements[6],i.__data[9]=o.elements[7],i.__data[10]=o.elements[8],i.__data[11]=0):(o.toArray(i.__data,r),r+=s.storage/Float32Array.BYTES_PER_ELEMENT)}e.bufferSubData(e.UNIFORM_BUFFER,t,i.__data)}}}e.bindBuffer(e.UNIFORM_BUFFER,null)}function p(e,t,n,r){let i=e.value,a=t+`_`+n;if(r[a]===void 0)return r[a]=typeof i==`number`||typeof i==`boolean`?i:i.clone(),!0;{let e=r[a];if(typeof i==`number`||typeof i==`boolean`){if(e!==i)return r[a]=i,!0}else if(e.equals(i)===!1)return e.copy(i),!0}return!1}function m(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let e=0,t=r.length;e<t;e++){let t=r[e],i=Array.isArray(t.value)?t.value:[t.value];for(let e=0,r=i.length;e<r;e++){let r=i[e],a=h(r),o=n%16,s=o%a.boundary,c=o+s;n+=s,c!==0&&16-c<a.storage&&(n+=16-c),t.__data=new Float32Array(a.storage/Float32Array.BYTES_PER_ELEMENT),t.__offset=n,n+=a.storage}}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function h(e){let t={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(t.boundary=4,t.storage=4):e.isVector2?(t.boundary=8,t.storage=8):e.isVector3||e.isColor?(t.boundary=16,t.storage=12):e.isVector4?(t.boundary=16,t.storage=16):e.isMatrix3?(t.boundary=48,t.storage=48):e.isMatrix4?(t.boundary=64,t.storage=64):e.isTexture?console.warn(`THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group.`):console.warn(`THREE.WebGLRenderer: Unsupported uniform value type.`,e),t}function g(t){let n=t.target;n.removeEventListener(`dispose`,g);let r=o.indexOf(n.__bindingPointIndex);o.splice(r,1),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function _(){for(let t in i)e.deleteBuffer(i[t]);o=[],i={},a={}}return{bind:c,update:l,dispose:_}}var da=class{constructor(e={}){let{canvas:t=ht(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reverseDepthBuffer:d=!1}=e;this.isWebGLRenderer=!0;let f;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);f=n.getContextAttributes().alpha}else f=a;let p=new Uint32Array(4),m=new Int32Array(4),h=null,g=null,_=[],v=[];this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=jt,this.toneMapping=0,this.toneMappingExposure=1;let y=this,b=!1,x=0,S=0,C=null,w=-1,T=null,E=new we,D=new we,O=null,k=new J(0),A=0,j=t.width,M=t.height,N=1,P=null,F=null,I=new we(0,0,j,M),L=new we(0,0,j,M),R=!1,ee=new z,B=!1,V=!1;this.transmissionResolutionScale=1;let H=new nt,U=new nt,te=new q,ne=new we,re={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ie=!1;function ae(){return C===null?N:1}let W=n;function oe(e,n){return t.getContext(e,n)}try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r172`),t.addEventListener(`webglcontextlost`,Ne,!1),t.addEventListener(`webglcontextrestored`,Fe,!1),t.addEventListener(`webglcontextcreationerror`,Ie,!1),W===null){let t=`webgl2`;if(W=oe(t,e),W===null)throw oe(t)?Error(`Error creating WebGL context with your selected attributes.`):Error(`Error creating WebGL context.`)}}catch(e){throw console.error(`THREE.WebGLRenderer: `+e.message),e}let se,ce,G,le,ue,K,de,fe,pe,me,he,ge,_e,ve,ye,xe,Se,Ce,Te,Ee,De,Oe,ke,Ae;function je(){se=new Hn(W),se.init(),Oe=new ea(W,se),ce=new vn(W,se,e,Oe),G=new Qi(W,se),ce.reverseDepthBuffer&&d&&G.buffers.depth.setReversed(!0),le=new Gn(W),ue=new Ii,K=new $i(W,se,G,ue,ce,Oe,le),de=new bn(y),fe=new Vn(y),pe=new ln(W),ke=new gn(W,pe),me=new Un(W,pe,le,ke),he=new qn(W,me,pe,le),Te=new Kn(W,ce,K),xe=new yn(ue),ge=new Fi(y,de,fe,se,ce,ke,xe),_e=new la(y,ue),ve=new Bi,ye=new qi(se),Ce=new hn(y,de,fe,G,he,f,s),Se=new Xi(y,he,ce),Ae=new ua(W,le,ce,G),Ee=new _n(W,se,le),De=new Wn(W,se,le),le.programs=ge.programs,y.capabilities=ce,y.extensions=se,y.properties=ue,y.renderLists=ve,y.shadowMap=Se,y.state=G,y.info=le}je();let Me=new oa(y,W);this.xr=Me,this.getContext=function(){return W},this.getContextAttributes=function(){return W.getContextAttributes()},this.forceContextLoss=function(){let e=se.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=se.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return N},this.setPixelRatio=function(e){e!==void 0&&(N=e,this.setSize(j,M,!1))},this.getSize=function(e){return e.set(j,M)},this.setSize=function(e,n,r=!0){Me.isPresenting?console.warn(`THREE.WebGLRenderer: Can't change size while VR device is presenting.`):(j=e,M=n,t.width=Math.floor(e*N),t.height=Math.floor(n*N),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(j*N,M*N).floor()},this.setDrawingBufferSize=function(e,n,r){j=e,M=n,N=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.getCurrentViewport=function(e){return e.copy(E)},this.getViewport=function(e){return e.copy(I)},this.setViewport=function(e,t,n,r){e.isVector4?I.set(e.x,e.y,e.z,e.w):I.set(e,t,n,r),G.viewport(E.copy(I).multiplyScalar(N).round())},this.getScissor=function(e){return e.copy(L)},this.setScissor=function(e,t,n,r){e.isVector4?L.set(e.x,e.y,e.z,e.w):L.set(e,t,n,r),G.scissor(D.copy(L).multiplyScalar(N).round())},this.getScissorTest=function(){return R},this.setScissorTest=function(e){G.setScissorTest(R=e)},this.setOpaqueSort=function(e){P=e},this.setTransparentSort=function(e){F=e},this.getClearColor=function(e){return e.copy(Ce.getClearColor())},this.setClearColor=function(){Ce.setClearColor.apply(Ce,arguments)},this.getClearAlpha=function(){return Ce.getClearAlpha()},this.setClearAlpha=function(){Ce.setClearAlpha.apply(Ce,arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(C!==null){let t=C.texture.format;e=t===1033||t===1031||t===1029}if(e){let e=C.texture.type,t=e===1009||e===1014||e===1012||e===1020||e===1017||e===1018,n=Ce.getClearColor(),r=Ce.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(p[0]=i,p[1]=a,p[2]=o,p[3]=r,W.clearBufferuiv(W.COLOR,0,p)):(m[0]=i,m[1]=a,m[2]=o,m[3]=r,W.clearBufferiv(W.COLOR,0,m))}else r|=W.COLOR_BUFFER_BIT}t&&(r|=W.DEPTH_BUFFER_BIT),n&&(r|=W.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),W.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){t.removeEventListener(`webglcontextlost`,Ne,!1),t.removeEventListener(`webglcontextrestored`,Fe,!1),t.removeEventListener(`webglcontextcreationerror`,Ie,!1),Ce.dispose(),ve.dispose(),ye.dispose(),ue.dispose(),de.dispose(),fe.dispose(),he.dispose(),ke.dispose(),Ae.dispose(),ge.dispose(),Me.dispose(),Me.removeEventListener(`sessionstart`,Y),Me.removeEventListener(`sessionend`,qe),Je.stop()};function Ne(e){e.preventDefault(),console.log(`THREE.WebGLRenderer: Context Lost.`),b=!0}function Fe(){console.log(`THREE.WebGLRenderer: Context Restored.`),b=!1;let e=le.autoReset,t=Se.enabled,n=Se.autoUpdate,r=Se.needsUpdate,i=Se.type;je(),le.autoReset=e,Se.enabled=t,Se.autoUpdate=n,Se.needsUpdate=r,Se.type=i}function Ie(e){console.error(`THREE.WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function Re(e){let t=e.target;t.removeEventListener(`dispose`,Re),Ve(t)}function Ve(e){He(e),ue.remove(e)}function He(e){let t=ue.get(e).programs;t!==void 0&&(t.forEach(function(e){ge.releaseProgram(e)}),e.isShaderMaterial&&ge.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=re);let o=i.isMesh&&i.matrixWorld.determinant()<0,s=at(e,t,n,r,i);G.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=me.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;ke.setup(i,r,s,n,c);let h,g=Ee;if(c!==null&&(h=pe.get(c),g=De,g.setIndex(h)),i.isMesh)r.wireframe===!0?(G.setLineWidth(r.wireframeLinewidth*ae()),g.setMode(W.LINES)):g.setMode(W.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),G.setLineWidth(e*ae()),i.isLineSegments?g.setMode(W.LINES):i.isLineLoop?g.setMode(W.LINE_LOOP):g.setMode(W.LINE_STRIP)}else i.isPoints?g.setMode(W.POINTS):i.isSprite&&g.setMode(W.TRIANGLES);if(i.isBatchedMesh){if(i._multiDrawInstances!==null)g.renderMultiDrawInstances(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount,i._multiDrawInstances);else if(se.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?pe.get(c).bytesPerElement:1,o=ue.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(W,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function Ue(e,t,n){e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,et(e,t,n),e.side=0,e.needsUpdate=!0,et(e,t,n),e.side=2):et(e,t,n)}this.compile=function(e,t,n=null){n===null&&(n=e),g=ye.get(n),g.init(t),v.push(g),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(g.pushLight(e),e.castShadow&&g.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(g.pushLight(e),e.castShadow&&g.pushShadow(e))}),g.setupLights();let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let t=e.material;if(t){if(Array.isArray(t))for(let i=0;i<t.length;i++){let a=t[i];Ue(a,n,e),r.add(a)}else Ue(t,n,e),r.add(t)}}),v.pop(),g=null,r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){ue.get(e).currentProgram.isReady()&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}se.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let Ge=null;function Ke(e){Ge&&Ge(e)}function Y(){Je.stop()}function qe(){Je.start()}let Je=new cn;Je.setAnimationLoop(Ke),typeof self<`u`&&Je.setContext(self),this.setAnimationLoop=function(e){Ge=e,Me.setAnimationLoop(e),e===null?Je.stop():Je.start()},Me.addEventListener(`sessionstart`,Y),Me.addEventListener(`sessionend`,qe),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){console.error(`THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(b===!0)return;if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),Me.enabled===!0&&Me.isPresenting===!0&&(Me.cameraAutoUpdate===!0&&Me.updateCamera(t),t=Me.getCamera()),e.isScene===!0&&e.onBeforeRender(y,e,t,C),g=ye.get(e,v.length),g.init(t),v.push(g),U.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),ee.setFromProjectionMatrix(U),V=this.localClippingEnabled,B=xe.init(this.clippingPlanes,V),h=ve.get(e,_.length),h.init(),_.push(h),Me.enabled===!0&&Me.isPresenting===!0){let e=y.xr.getDepthSensingMesh();e!==null&&Ye(e,t,-1/0,y.sortObjects)}Ye(e,t,0,y.sortObjects),h.finish(),y.sortObjects===!0&&h.sort(P,F),ie=Me.enabled===!1||Me.isPresenting===!1||Me.hasDepthSensing()===!1,ie&&Ce.addToRenderList(h,e),this.info.render.frame++,B===!0&&xe.beginShadows();let n=g.state.shadowsArray;Se.render(n,e,t),B===!0&&xe.endShadows(),this.info.autoReset===!0&&this.info.reset();let r=h.opaque,i=h.transmissive;if(g.setupLights(),t.isArrayCamera){let n=t.cameras;if(i.length>0)for(let t=0,a=n.length;t<a;t++){let a=n[t];Ze(r,i,e,a)}ie&&Ce.render(e);for(let t=0,r=n.length;t<r;t++){let r=n[t];Xe(h,e,r,r.viewport)}}else i.length>0&&Ze(r,i,e,t),ie&&Ce.render(e),Xe(h,e,t);C!==null&&S===0&&(K.updateMultisampleRenderTarget(C),K.updateRenderTargetMipmap(C)),e.isScene===!0&&e.onAfterRender(y,e,t),ke.resetDefaultState(),w=-1,T=null,v.pop(),v.length>0?(g=v[v.length-1],B===!0&&xe.setGlobalState(y.clippingPlanes,g.state.camera)):g=null,_.pop(),h=_.length>0?_[_.length-1]:null};function Ye(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)g.pushLight(e),e.castShadow&&g.pushShadow(e);else if(e.isSprite){if(!e.frustumCulled||ee.intersectsSprite(e)){r&&ne.setFromMatrixPosition(e.matrixWorld).applyMatrix4(U);let t=he.update(e),i=e.material;i.visible&&h.push(e,t,i,n,ne.z,null)}}else if((e.isMesh||e.isLine||e.isPoints)&&(!e.frustumCulled||ee.intersectsObject(e))){let t=he.update(e),i=e.material;if(r&&(e.boundingSphere===void 0?(t.boundingSphere===null&&t.computeBoundingSphere(),ne.copy(t.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),ne.copy(e.boundingSphere.center)),ne.applyMatrix4(e.matrixWorld).applyMatrix4(U)),Array.isArray(i)){let r=t.groups;for(let a=0,o=r.length;a<o;a++){let o=r[a],s=i[o.materialIndex];s&&s.visible&&h.push(e,t,s,n,ne.z,o)}}else i.visible&&h.push(e,t,i,n,ne.z,null)}}let i=e.children;for(let e=0,a=i.length;e<a;e++)Ye(i[e],t,n,r)}function Xe(e,t,n,r){let i=e.opaque,a=e.transmissive,o=e.transparent;g.setupLightsView(n),B===!0&&xe.setGlobalState(y.clippingPlanes,n),r&&G.viewport(E.copy(r)),i.length>0&&Qe(i,t,n),a.length>0&&Qe(a,t,n),o.length>0&&Qe(o,t,n),G.buffers.depth.setTest(!0),G.buffers.depth.setMask(!0),G.buffers.color.setMask(!0),G.setPolygonOffset(!1)}function Ze(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;g.state.transmissionRenderTarget[r.id]===void 0&&(g.state.transmissionRenderTarget[r.id]=new ze(1,1,{generateMipmaps:!0,type:se.has(`EXT_color_buffer_half_float`)||se.has(`EXT_color_buffer_float`)?Ft:be,minFilter:Be,samples:4,stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:We.workingColorSpace}));let a=g.state.transmissionRenderTarget[r.id],o=r.viewport||E;a.setSize(o.z*y.transmissionResolutionScale,o.w*y.transmissionResolutionScale);let s=y.getRenderTarget();y.setRenderTarget(a),y.getClearColor(k),A=y.getClearAlpha(),A<1&&y.setClearColor(16777215,.5),y.clear(),ie&&Ce.render(n);let c=y.toneMapping;y.toneMapping=0;let l=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),g.setupLightsView(r),B===!0&&xe.setGlobalState(y.clippingPlanes,r),Qe(e,n,r),K.updateMultisampleRenderTarget(a),K.updateRenderTargetMipmap(a),se.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let a=t[i],o=a.object,s=a.geometry,c=a.material,l=a.group;if(c.side===2&&o.layers.test(r.layers)){let t=c.side;c.side=1,c.needsUpdate=!0,$e(o,n,r,s,c,l),c.side=t,c.needsUpdate=!0,e=!0}}e===!0&&(K.updateMultisampleRenderTarget(a),K.updateRenderTargetMipmap(a))}y.setRenderTarget(s),y.setClearColor(k,A),l!==void 0&&(r.viewport=l),y.toneMapping=c}function Qe(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],o=a.object,s=a.geometry,c=r===null?a.material:r,l=a.group;o.layers.test(n.layers)&&$e(o,t,n,s,c,l)}}function $e(e,t,n,r,i,a){e.onBeforeRender(y,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(y,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,y.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,y.renderBufferDirect(n,t,r,i,e,a),i.side=2):y.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(y,t,n,r,i,a)}function et(e,t,n){t.isScene!==!0&&(t=re);let r=ue.get(e),i=g.state.lights,a=g.state.shadowsArray,o=i.state.version,s=ge.getParameters(e,i.state,a,t,n),c=ge.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial?t.environment:null,r.fog=t.fog,r.envMap=(e.isMeshStandardMaterial?fe:de).get(e.envMap||r.environment),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,Re),l=new Map,r.programs=l);let u=l.get(c);if(u!==void 0){if(r.currentProgram===u&&r.lightsStateVersion===o)return it(e,s),u}else s.uniforms=ge.getUniforms(e),e.onBeforeCompile(s,y),u=ge.acquireProgram(s,c),l.set(c,u),r.uniforms=s.uniforms;let d=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(d.clippingPlanes=xe.uniform),it(e,s),r.needsLights=st(e),r.lightsStateVersion=o,r.needsLights&&(d.ambientLightColor.value=i.state.ambient,d.lightProbe.value=i.state.probe,d.directionalLights.value=i.state.directional,d.directionalLightShadows.value=i.state.directionalShadow,d.spotLights.value=i.state.spot,d.spotLightShadows.value=i.state.spotShadow,d.rectAreaLights.value=i.state.rectArea,d.ltc_1.value=i.state.rectAreaLTC1,d.ltc_2.value=i.state.rectAreaLTC2,d.pointLights.value=i.state.point,d.pointLightShadows.value=i.state.pointShadow,d.hemisphereLights.value=i.state.hemi,d.directionalShadowMap.value=i.state.directionalShadowMap,d.directionalShadowMatrix.value=i.state.directionalShadowMatrix,d.spotShadowMap.value=i.state.spotShadowMap,d.spotLightMatrix.value=i.state.spotLightMatrix,d.spotLightMap.value=i.state.spotLightMap,d.pointShadowMap.value=i.state.pointShadowMap,d.pointShadowMatrix.value=i.state.pointShadowMatrix),r.currentProgram=u,r.uniformsList=null,u}function rt(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=ei.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function it(e,t){let n=ue.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function at(e,t,n,r,i){t.isScene!==!0&&(t=re),K.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial?t.environment:null,s=C===null?y.outputColorSpace:C.isXRRenderTarget===!0?C.texture.colorSpace:ct,c=(r.isMeshStandardMaterial?fe:de).get(r.envMap||o),l=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,u=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),d=!!n.morphAttributes.position,f=!!n.morphAttributes.normal,p=!!n.morphAttributes.color,m=0;r.toneMapped&&(C===null||C.isXRRenderTarget===!0)&&(m=y.toneMapping);let h=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=h===void 0?0:h.length,v=ue.get(r),b=g.state.lights;if(B===!0&&(V===!0||e!==T)){let t=e===T&&r.id===w;xe.setState(r,e,t)}let x=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==b.state.version?x=!0:v.outputColorSpace===s?i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i.colorTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i.colorTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?x=!0:v.envMap===c?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==xe.numPlanes||v.numIntersection!==xe.numIntersection)?x=!0:v.vertexAlphas===l&&v.vertexTangents===u&&v.morphTargets===d&&v.morphNormals===f&&v.morphColors===p&&v.toneMapping===m?v.morphTargetsCount!==_&&(x=!0):x=!0:x=!0:x=!0:(x=!0,v.__version=r.version);let S=v.currentProgram;x===!0&&(S=et(r,t,i));let E=!1,D=!1,O=!1,k=S.getUniforms(),A=v.uniforms;if(G.useProgram(S.program)&&(E=!0,D=!0,O=!0),r.id!==w&&(w=r.id,D=!0),E||T!==e){G.buffers.depth.getReversed()?(H.copy(e.projectionMatrix),tt(H),Ct(H),k.setValue(W,`projectionMatrix`,H)):k.setValue(W,`projectionMatrix`,e.projectionMatrix),k.setValue(W,`viewMatrix`,e.matrixWorldInverse);let t=k.map.cameraPosition;t!==void 0&&t.setValue(W,te.setFromMatrixPosition(e.matrixWorld)),ce.logarithmicDepthBuffer&&k.setValue(W,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&k.setValue(W,`isOrthographic`,e.isOrthographicCamera===!0),T!==e&&(T=e,D=!0,O=!0)}if(i.isSkinnedMesh){k.setOptional(W,i,`bindMatrix`),k.setOptional(W,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),k.setValue(W,`boneTexture`,e.boneTexture,K))}i.isBatchedMesh&&(k.setOptional(W,i,`batchingTexture`),k.setValue(W,`batchingTexture`,i._matricesTexture,K),k.setOptional(W,i,`batchingIdTexture`),k.setValue(W,`batchingIdTexture`,i._indirectTexture,K),k.setOptional(W,i,`batchingColorTexture`),i._colorsTexture!==null&&k.setValue(W,`batchingColorTexture`,i._colorsTexture,K));let j=n.morphAttributes;if((j.position!==void 0||j.normal!==void 0||j.color!==void 0)&&Te.update(i,n,S),(D||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,k.setValue(W,`receiveShadow`,i.receiveShadow)),r.isMeshGouraudMaterial&&r.envMap!==null&&(A.envMap.value=c,A.flipEnvMap.value=c.isCubeTexture&&c.isRenderTargetTexture===!1?-1:1),r.isMeshStandardMaterial&&r.envMap===null&&t.environment!==null&&(A.envMapIntensity.value=t.environmentIntensity),D&&(k.setValue(W,`toneMappingExposure`,y.toneMappingExposure),v.needsLights&&ot(A,O),a&&r.fog===!0&&_e.refreshFogUniforms(A,a),_e.refreshMaterialUniforms(A,r,N,M,g.state.transmissionRenderTarget[e.id]),ei.upload(W,rt(v),A,K)),r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(ei.upload(W,rt(v),A,K),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&k.setValue(W,`center`,i.center),k.setValue(W,`modelViewMatrix`,i.modelViewMatrix),k.setValue(W,`normalMatrix`,i.normalMatrix),k.setValue(W,`modelMatrix`,i.matrixWorld),r.isShaderMaterial||r.isRawShaderMaterial){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];Ae.update(n,S),Ae.bind(n,S)}}return S}function ot(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function st(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return x},this.getActiveMipmapLevel=function(){return S},this.getRenderTarget=function(){return C},this.setRenderTargetTextures=function(e,t,n){ue.get(e.texture).__webglTexture=t,ue.get(e.depthTexture).__webglTexture=n;let r=ue.get(e);r.__hasExternalTextures=!0,r.__autoAllocateDepthBuffer=n===void 0,r.__autoAllocateDepthBuffer||se.has(`WEBGL_multisampled_render_to_texture`)===!0&&(console.warn(`THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided`),r.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(e,t){let n=ue.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0};let lt=W.createFramebuffer();this.setRenderTarget=function(e,t=0,n=0){C=e,x=t,S=n;let r=!0,i=null,a=!1,o=!1;if(e){let s=ue.get(e);if(s.__useDefaultFramebuffer!==void 0)G.bindFramebuffer(W.FRAMEBUFFER,null),r=!1;else if(s.__webglFramebuffer===void 0)K.setupRenderTarget(e);else if(s.__hasExternalTextures)K.rebindTextures(e,ue.get(e.texture).__webglTexture,ue.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(s.__boundDepthTexture!==t){if(t!==null&&ue.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.`);K.setupDepthRenderbuffer(e)}}let c=e.texture;(c.isData3DTexture||c.isDataArrayTexture||c.isCompressedArrayTexture)&&(o=!0);let l=ue.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(i=Array.isArray(l[t])?l[t][n]:l[t],a=!0):i=e.samples>0&&K.useMultisampledRTT(e)===!1?ue.get(e).__webglMultisampledFramebuffer:Array.isArray(l)?l[n]:l,E.copy(e.viewport),D.copy(e.scissor),O=e.scissorTest}else E.copy(I).multiplyScalar(N).floor(),D.copy(L).multiplyScalar(N).floor(),O=R;if(n!==0&&(i=lt),G.bindFramebuffer(W.FRAMEBUFFER,i)&&r&&G.drawBuffers(e,i),G.viewport(E),G.scissor(D),G.setScissorTest(O),a){let r=ue.get(e.texture);W.framebufferTexture2D(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(o){let r=ue.get(e.texture),i=t;W.framebufferTextureLayer(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0,r.__webglTexture,n,i)}else if(e!==null&&n!==0){let t=ue.get(e.texture);W.framebufferTexture2D(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,t.__webglTexture,n)}w=-1},this.readRenderTargetPixels=function(e,t,n,r,i,a,o){if(!(e&&e.isWebGLRenderTarget)){console.error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let s=ue.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(s=s[o]),s){G.bindFramebuffer(W.FRAMEBUFFER,s);try{let o=e.texture,s=o.format,c=o.type;if(!ce.textureFormatReadable(s)){console.error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(!ce.textureTypeReadable(c)){console.error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&W.readPixels(t,n,r,i,Oe.convert(s),Oe.convert(c),a)}finally{let e=C===null?null:ue.get(C).__webglFramebuffer;G.bindFramebuffer(W.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let s=ue.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(s=s[o]),s){let o=e.texture,c=o.format,l=o.type;if(!ce.textureFormatReadable(c))throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(!ce.textureTypeReadable(l))throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){G.bindFramebuffer(W.FRAMEBUFFER,s);let e=W.createBuffer();W.bindBuffer(W.PIXEL_PACK_BUFFER,e),W.bufferData(W.PIXEL_PACK_BUFFER,a.byteLength,W.STREAM_READ),W.readPixels(t,n,r,i,Oe.convert(c),Oe.convert(l),0);let o=C===null?null:ue.get(C).__webglFramebuffer;G.bindFramebuffer(W.FRAMEBUFFER,o);let u=W.fenceSync(W.SYNC_GPU_COMMANDS_COMPLETE,0);return W.flush(),await Pe(W,u,4),W.bindBuffer(W.PIXEL_PACK_BUFFER,e),W.getBufferSubData(W.PIXEL_PACK_BUFFER,0,a),W.deleteBuffer(e),W.deleteSync(u),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){e.isTexture!==!0&&(Le(`WebGLRenderer: copyFramebufferToTexture function signature has changed.`),t=arguments[0]||null,e=arguments[1]);let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;K.setTexture2D(e,0),W.copyTexSubImage2D(W.TEXTURE_2D,n,0,0,o,s,i,a),G.unbindTexture()};let ut=W.createFramebuffer(),dt=W.createFramebuffer();this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=null){e.isTexture!==!0&&(Le(`WebGLRenderer: copyTextureToTexture function signature has changed.`),r=arguments[0]||null,e=arguments[1],t=arguments[2],a=arguments[3]||0,n=null),a===null&&(i===0?a=0:(Le(`WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels.`),a=i,i=0));let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=Oe.convert(t.format),_=Oe.convert(t.type),v;t.isData3DTexture?(K.setTexture3D(t,0),v=W.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(K.setTexture2DArray(t,0),v=W.TEXTURE_2D_ARRAY):(K.setTexture2D(t,0),v=W.TEXTURE_2D),W.pixelStorei(W.UNPACK_FLIP_Y_WEBGL,t.flipY),W.pixelStorei(W.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),W.pixelStorei(W.UNPACK_ALIGNMENT,t.unpackAlignment);let y=W.getParameter(W.UNPACK_ROW_LENGTH),b=W.getParameter(W.UNPACK_IMAGE_HEIGHT),x=W.getParameter(W.UNPACK_SKIP_PIXELS),S=W.getParameter(W.UNPACK_SKIP_ROWS),C=W.getParameter(W.UNPACK_SKIP_IMAGES);W.pixelStorei(W.UNPACK_ROW_LENGTH,h.width),W.pixelStorei(W.UNPACK_IMAGE_HEIGHT,h.height),W.pixelStorei(W.UNPACK_SKIP_PIXELS,l),W.pixelStorei(W.UNPACK_SKIP_ROWS,u),W.pixelStorei(W.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=ue.get(e),r=ue.get(t),h=ue.get(n.__renderTarget),g=ue.get(r.__renderTarget);G.bindFramebuffer(W.READ_FRAMEBUFFER,h.__webglFramebuffer),G.bindFramebuffer(W.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(W.framebufferTextureLayer(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,ue.get(e).__webglTexture,i,d+n),W.framebufferTextureLayer(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,ue.get(t).__webglTexture,a,m+n)),W.blitFramebuffer(l,u,o,s,f,p,o,s,W.DEPTH_BUFFER_BIT,W.NEAREST);G.bindFramebuffer(W.READ_FRAMEBUFFER,null),G.bindFramebuffer(W.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||ue.has(e)){let n=ue.get(e),r=ue.get(t);G.bindFramebuffer(W.READ_FRAMEBUFFER,ut),G.bindFramebuffer(W.DRAW_FRAMEBUFFER,dt);for(let e=0;e<c;e++)w?W.framebufferTextureLayer(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):W.framebufferTexture2D(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,n.__webglTexture,i),T?W.framebufferTextureLayer(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):W.framebufferTexture2D(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,r.__webglTexture,a),i===0?T?W.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):W.copyTexSubImage2D(v,a,f,p,l,u,o,s):W.blitFramebuffer(l,u,o,s,f,p,o,s,W.COLOR_BUFFER_BIT,W.NEAREST);G.bindFramebuffer(W.READ_FRAMEBUFFER,null),G.bindFramebuffer(W.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?W.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?W.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):W.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?W.texSubImage2D(W.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?W.compressedTexSubImage2D(W.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):W.texSubImage2D(W.TEXTURE_2D,a,f,p,o,s,g,_,h);W.pixelStorei(W.UNPACK_ROW_LENGTH,y),W.pixelStorei(W.UNPACK_IMAGE_HEIGHT,b),W.pixelStorei(W.UNPACK_SKIP_PIXELS,x),W.pixelStorei(W.UNPACK_SKIP_ROWS,S),W.pixelStorei(W.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps&&W.generateMipmap(v),G.unbindTexture()},this.copyTextureToTexture3D=function(e,t,n=null,r=null,i=0){return e.isTexture!==!0&&(Le(`WebGLRenderer: copyTextureToTexture3D function signature has changed.`),n=arguments[0]||null,r=arguments[1]||null,e=arguments[2],t=arguments[3],i=arguments[4]||0),Le(`WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.`),this.copyTextureToTexture(e,t,n,r,i)},this.initRenderTarget=function(e){ue.get(e).__webglFramebuffer===void 0&&K.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?K.setTextureCube(e,0):e.isData3DTexture?K.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?K.setTexture2DArray(e,0):K.setTexture2D(e,0),G.unbindTexture()},this.resetState=function(){x=0,S=0,C=null,G.reset(),ke.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return ue}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorspace=We._getDrawingBufferColorSpace(e),t.unpackColorSpace=We._getUnpackColorSpace()}},fa=`
varying vec3 p, n, tint;
varying vec2 st;
uniform mat3 uvTransform;
void main(){
  vec4 local = vec4(position, 1.);
  vec3 norm = normal;
  #ifdef USE_INSTANCING
    local = instanceMatrix * local;
    norm = mat3(instanceMatrix) * norm;
  #endif
  tint = vec3(1.);
  #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
    tint *= color.rgb;
  #endif
  #ifdef USE_INSTANCING_COLOR
    tint *= instanceColor;
  #endif
  st = (uvTransform * vec3(uv,1.)).xy;
  p = (modelMatrix * local).xyz;
  n = (vec4(normalMatrix * norm,0.) * viewMatrix).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
}`,pa=i+`
varying vec3 p, n, tint;
varying vec2 st;
uniform vec3 base, emission;
uniform float opacity, cut;
uniform sampler2D albedo, glow;
float lamp(vec3 pos, vec3 normal){
  vec3 dir = pos - p;
  return max(0., dot(normal,normalize(dir))) / (.55+dot(dir,dir));
}
void main(){
  vec3 N = normalize(n) * (gl_FrontFacing ? 1. : -1.);
  vec4 material = texture2D(albedo,st) * vec4(tint * base,opacity);
  if (material.a < cut) discard;
  vec4 v = roomVisibility(p + N * .047);
  vec3 light = vec3(.11,.15,.16)*(.4+.6*v.a);
  light += vec3(.62,1.55,1.85)*lamp(vec3(1.51,1.72,-.4),N)*v.r;
  light += vec3(1.22,.44,.16)*lamp(vec3(-.88,1.52,-1.87),N)*v.b;
  light += vec3(.65,.32,.12)*lamp(vec3(-.17,2.3,-1.86),N)*v.g;
  light += vec3(.35,.54,.48)*lamp(vec3(.91,1.6,.02),N);
  gl_FragColor = vec4(material.rgb * light + emission * texture2D(glow,st).rgb,material.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;function ma(e,t,n){let r=new fe(new Uint8Array([255,255,255,255]),1,1);r.needsUpdate=!0;let i=new Map,a=[],o=[];function s(e){if(!e.isMeshStandardMaterial&&!e.isMeshLambertMaterial&&!e.isMeshPhongMaterial)return e;if(i.has(e))return i.get(e);let t=e.map||r;t.matrixAutoUpdate&&t.updateMatrix();let a=new Ot({vertexShader:fa,fragmentShader:pa,side:e.side,vertexColors:e.vertexColors,transparent:e.transparent,depthWrite:e.depthWrite,depthTest:e.depthTest,uniforms:{visibilityField:{value:n},uvTransform:{value:t.matrix},base:{value:e.color},opacity:{value:e.opacity},cut:{value:e.alphaTest},emission:{value:e.emissive.clone().multiplyScalar(e.emissiveIntensity)},albedo:{value:t},glow:{value:e.emissiveMap||r}}});return i.set(e,a),a}return e.traverse(e=>{if(e.isMesh){if(e.isReflector)o.push(e);else{let t=e.material,n=Array.isArray(t)?t.map(s):s(t);t!==n&&a.push({mesh:e,original:t,temporary:n})}}}),{async warm(n,r){let i=new Map;for(let{mesh:e,original:t}of a)i.set(t,e);let o=new K,s=new ze(1,1,{type:Ft}),c=new Set;try{for(;i.size;){await r();let l=new Set;o.children=[];for(let[e,t]of i)if(i.delete(e),l.add(e),o.children.push(t),l.size===8)break;let u=t.getRenderTarget(),d;try{t.setRenderTarget(s),d=t.compileAsync(o,n,e)}finally{t.setRenderTarget(u)}await d;let f=performance.now();for(let e of t.info.programs.slice())if(!c.has(e)){for(c.add(e);!e.isReady();)await r();e.getUniforms(),performance.now()-f>4&&(await r(),f=performance.now())}for(let e=a.length-1;e>=0;e--)l.has(a[e].original)&&a.splice(e,1)}}finally{s.dispose()}},draw(e){let t=o.filter(e=>e.visible);try{for(let e of t)e.visible=!1;for(let{mesh:e,original:t,temporary:n}of a)e.material===t&&(e.material=n);e()}finally{for(let{mesh:e,original:t,temporary:n}of a)e.material===n&&(e.material=t);for(let e of t)e.visible=!0}},dispose(){for(let e of i.values())e.dispose();r.dispose()}}}var ha=new Set,ga,_a=1008e5;function va(e){ha.add(e),ga&&e(ga)}function ya(e,t=Date.now()){let n=t-Date.parse(e?.ts);return Number.isFinite(n)&&n>=-3e5&&n<1008e5&&Number.isInteger(e.temperature)&&Math.abs(e.temperature)<=80&&Number.isInteger(e.aqi)&&e.aqi>=0&&e.aqi<=1e3&&typeof e.condition==`string`}function ba(e){return`TOKYO  `+e.temperature+`°C  /  AQI `+e.aqi}function xa(){if(!ya(ga))return[`Tokyo report unavailable.`];let e=new Date(Date.parse(ga.ts)+324e5).toISOString();return[`TOKYO  /  `+e.slice(0,10)+`  `+e.slice(11,16)+` JST`,ga.temperature+`°C  `+ga.condition+`  /  US AQI `+ga.aqi,`Daily observation  ·  IQAir via Monid`]}function Sa(e){if(e?.ts!==ga?.ts){ga=e;for(let t of ha)t(e)}}function Ca(){if(!/^https?:$/.test(location.protocol))return;let e=0,t;async function n(){if(document.hidden||Date.now()<e)return;e=1/0,clearTimeout(t);try{let e=await fetch(`/api/room-signal`,{signal:AbortSignal.timeout(6500)});if(e.status===200){let t=await e.json();ya(t)&&Sa(t)}}catch{}let r=Date.now(),i=864e5;ya(ga,r)||Sa(void 0);let a=(r+24e5)%i,o=ga&&Date.parse(ga.ts)>r-a-144e5;e=Math.min(r+(o?i-a:36e5),ga?Date.parse(ga.ts)+_a:1/0),t=setTimeout(n,Math.max(10,e-r+10))}document.addEventListener(`visibilitychange`,n),n()}var wa=`room07-cubes-v2`,Ta=`room07-cubes-v1`;function Ea(e,t,n){if(t<n)return t<4?0:e[t-4];let r=e[t-n];if(t%n<4)return r;let i=e[t-4],a=e[t-n-4];return Math.min(Math.max(i,r),Math.max(Math.min(i,r),i+r-a))}function Da(e){let t=new DataView(e.buffer,e.byteOffset,e.byteLength).getUint32(0,!0),{format:n,records:r}=JSON.parse(new TextDecoder().decode(e.subarray(4,4+t))),i=e.subarray(4+t),a=i.length/8;if(n!==wa&&n!==Ta||!Array.isArray(r)||r.length!==8||!r.every(({size:e,position:t})=>(e===128||e===256)&&Array.isArray(t)&&t.length===3&&t.every(Number.isFinite))||new Set(r.map(e=>e.position.join(`,`))).size!==r.length||r.reduce((e,t)=>e+6*t.size**2,0)!==a)throw Error(`Invalid reflection archive`);let o=0;return new Map(r.map(({position:e,size:t})=>{let r=6*t*t,s=new Uint16Array(r*4);if(n===Ta)for(let e=0;e<4;e++){let t=2*e*a+o,n=t+a,c=0;for(let a=0;a<r;a++)c=c+i[t+a]+(i[n+a]<<8)&65535,s[4*a+e]=c}else{let e=t*4,n=e=>{let t=i[e]|i[e+a]<<8;return t>>>1^-(t&1)};for(let t=0;t<r;t++){let r=t*4,i=o+t,c=n(i+2*a);s[r]=Ea(s,r,e)+c+n(i),s[r+1]=Ea(s,r+1,e)+c,s[r+2]=Ea(s,r+2,e)+c+n(i+4*a),s[r+3]=Ea(s,r+3,e)+n(i+6*a)}}return o+=r,[e.join(`,`),{pixels:s,size:t}]}))}function Oa(e,t,n){return e.update(t,n),e.renderTarget.texture}function ka(e){let t=Da(e);return e=>{let n=e.position.toArray().join(`,`),r=t.get(n);if(r?.size!==e.renderTarget.width)throw Error(`Reflection bake does not match `+n);t.delete(n);let{size:i,pixels:a}=r,o=i*i*4,s=Array.from({length:6},(e,t)=>new fe(a.subarray(t*o,(t+1)*o),i,i,ae,Ft)),c=new wt(s);return c.type=Ft,c.minFilter=c.magFilter=x,c.generateMipmaps=!1,c.isRenderTargetTexture=!0,c.needsUpdate=!0,c}}var Aa={Ultra:{scale:1,shadowInterval:.13,reflectionRate:1},High:{scale:.75,shadowInterval:.16,reflectionRate:1.25},Medium:{scale:.5,shadowInterval:.22,reflectionRate:1.75},Low:{scale:.375,shadowInterval:.32,reflectionRate:2.5}},ja=Object.keys(Aa),Ma=e=>ja.includes(e)?e:`Auto`;function Na(e,t){let n=Ma(e),r=()=>ja.indexOf(n===`Auto`?`Medium`:n),i=r(),a=!0,o,s,c,l,u,d,f=!1,p=3e4,m=!1;function h(e,t=2e3){o=s=void 0,l=u=c=0,m=!1,d=e+t}function g(e,r){i=e,h(r),t(n,ja[i])}return h(0),{get mode(){return n},get level(){return ja[i]},select(e,t){n=Ma(e),f=!1,p=3e4,a=!0,g(r(),t)},reset:h,frame(e,t){if(n!==`Auto`)return;if(!t){h(e);return}if(e<d)return;let r=o!==void 0&&e-o>1e3;if(o===void 0||e<=o||r&&!m){h(e,0),s=o=e,m=r;return}m=r,o=e,c++;let _=e-s;if(_<1500)return;let v=c*1e3/_;v>=59?l=0:l+=v<55?_:_/3,u=v>=59.5?u+_:0,c=0,s=e,i<ja.length-1&&(v<33||l>=3e3)?(a=!1,f&&(p=Math.min(18e4,p*2)),f=!1,g(Math.min(i+(v<20?2:1),ja.length-1),e)):i>0&&u>=(a?1500:p)&&(f=!a,g(i-1,e))}}}function Pa(e,t){let n=document.querySelectorAll(`[data-graphics]`),r=document.querySelector(`#graphics-status`),i=`room07.graphics`,a;try{a=localStorage.getItem(i)}catch{}function o(t,i){e.dataset.graphics=i,e.dataset.graphicsMode=t;for(let e of n)e.setAttribute(`aria-pressed`,String(e.dataset.graphics===t));r.textContent=t===`Auto`?`Graphics · Auto (`+i+`)`:`Graphics · `+i}let s=Na(a,(e,n)=>{o(e,n),t()});o(s.mode,s.level);for(let e of n)e.addEventListener(`click`,()=>{s.select(e.dataset.graphics,performance.now());try{localStorage.setItem(i,s.mode)}catch{}});return s}var Fa={x:.668,y:1.995},Ia=`
  vec3 fittingColor(float car, float bay, float side) {
    float circuit = mod(3. * car + 2. * bay + (side > 0. ? 4. : 0.) + 12., 7.);
    if (circuit < 1.) return vec3(.57, .56, .44);
    if (circuit < 3.) return vec3(1.26, 1.07, .79);
    if (circuit < 5.) return vec3(.68, 1.04, 1.00);
    return vec3(1.12, 1.07, .86);
  }
`,La=`
  vec3 coachP = position;
  #ifdef USE_INSTANCING
    coachP = (instanceMatrix * vec4(coachP, 1.)).xyz;
  #endif
  float car = clamp(floor((coachP.z + 2.75) / 5.5), 0., 4.);
  float z = coachP.z - car * 5.5;
`,Ra=[[.57,.56,.44],[1.26,1.07,.79],[1.26,1.07,.79],[.68,1.04,1],[.68,1.04,1],[1.12,1.07,.86],[1.12,1.07,.86]];function za(e,t){let{position:n,normal:r}=e.attributes,i=new Float32Array(n.count*3);for(let e=0;e<n.count;++e){let a=n.getX(e),o=n.getY(e),s=n.getZ(e)+t,c=r.getX(e),l=r.getY(e),u=r.getZ(e),d=Math.hypot(c,l,u)||1,f=.7+.3*l/d,p=.055*f,m=.071*f,h=.071*f,g=Math.max(0,Math.min(4,Math.floor((s+2.75)/5.5)));for(let e=-1;e<=1;++e){let t=e===0?.8:.31,n=s-g*5.5-e*2.18,r=Math.max(-t,Math.min(t,n))-n;for(let n of[-1,1]){let i=n*Fa.x-a,s=Fa.y-o,f=Math.max(i*i+s*s+r*r,.008),_=Math.max(0,(c*i+l*s+u*r)/(d*Math.sqrt(f))),v=t/(t+.16+f*2.8)*(.26+2.65*_),y=Ra[(3*g+2*e+(n>0?4:0)+12)%7];p+=y[0]*v,m+=y[1]*v,h+=y[2]*v}}let _=-.53-a,v=1.945-o,y=24.78-s,b=Math.max(_*_+v*v+y*y,.003),x=(.09+Math.max(0,(c*_+l*v+u*y)/(d*Math.sqrt(b))))*.095/(.017+b);i[3*e]=p+.84*x,i[3*e+1]=m+.64*x,i[3*e+2]=h+.35*x}return new lt(i,3)}function Ba(e){if(!e.material?.userData.saloonLight)return;let t=e.geometry;if(e.isInstancedMesh){let n=t;t=new _t,t.setIndex(n.index);for(let[e,r]of Object.entries(n.attributes))t.setAttribute(e,r);e.geometry=t}let n=e.instanceMatrix?.array,r=za(t,n?.[14]??0);t.setAttribute(`coachLightA`,r),n&&t.setAttribute(`coachLightB`,e.count===2?za(t,n[30]):r)}function Va(e){e.userData.saloonLight=!0;let t=e.onBeforeCompile;e.onBeforeCompile=function(e,n){t.call(this,e,n),e.vertexShader=`
      attribute vec3 coachLightA;
      #ifdef USE_INSTANCING
        attribute vec3 coachLightB;
      #endif
      varying vec3 saloonLight;
    `+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
      #ifdef USE_INSTANCING
        saloonLight = gl_InstanceID == 0 ? coachLightA : coachLightB;
      #else
        saloonLight = coachLightA;
      #endif
    `),e.fragmentShader=`varying vec3 saloonLight;
`+e.fragmentShader.replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
        reflectedLight.indirectDiffuse += diffuseColor.rgb * saloonLight;`)}}function Ha(e){e.onBeforeCompile=e=>{e.vertexShader=Ia+`varying vec3 lampColor;
`+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
        ${La}
        float bay = z < -1. ? -1. : (z > 1. ? 1. : 0.);
        lampColor = fittingColor(car, bay, sign(coachP.x));`),e.fragmentShader=`varying vec3 lampColor;
`+e.fragmentShader.replace(`#include <color_fragment>`,`#include <color_fragment>
        diffuseColor.rgb *= lampColor;`)}}function Ua(){let e=c(1024,192,(e,t,n)=>{e.fillStyle=`#d7d4bc`,e.fillRect(0,0,t,n),e.fillStyle=`#283738`,e.fillRect(0,0,t,41),e.fillStyle=`#f0ebd7`,e.font=`bold 25px sans-serif`,e.fillText(`東都電鉄　 都心線`,22,30),e.font=`18px sans-serif`,e.fillText(`TŌTO ELECTRIC RAILWAY`,290,28),e.fillStyle=`#904333`,e.fillRect(29,82,t-58,7),e.textAlign=`center`,[[`上野`,`UENO`],[`御徒町`,`OKACHIMACHI`],[`秋葉原`,`AKIHABARA`],[`神田`,`KANDA`],[`東京`,`TOKYO`],[`新橋`,`SHIMBASHI`]].forEach(([t,n],r)=>{let i=69+r*176;e.beginPath(),e.arc(i,85,r===3?14:9,0,2*g),e.fillStyle=r===3?`#ac513b`:`#ece6d2`,e.strokeStyle=`#704334`,e.lineWidth=4,e.fill(),e.stroke(),e.fillStyle=`#2c3634`,e.font=`bold 28px sans-serif`,e.fillText(t,i,133),e.font=`14px sans-serif`,e.fillText(n,i,159)})});return new Y({map:e,emissiveMap:e,emissive:`#d4c9ae`,emissiveIntensity:.46,roughness:.5})}function Wa(e){let t=new at({color:`#68716b`,roughness:.53,metalness:.03,clearcoat:.31,clearcoatRoughness:.31,emissive:`#4b554f`,emissiveIntensity:.16});return t.onBeforeCompile=t=>{t.uniforms.vinylScan={value:e.rubberGrain},t.vertexShader=`varying vec3 aislePoint;
`+t.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
 aislePoint=position;`),t.fragmentShader=`uniform sampler2D vinylScan; varying vec3 aislePoint;
`+t.fragmentShader.replace(`#include <color_fragment>`,`#include <color_fragment>
        vec2 uv=aislePoint.xz;
        vec3 vinyl=texture2D(vinylScan,uv*2.17).rgb;
        float polish=exp(-pow((uv.x-.07*sin(2.6*uv.y))/.34,2.));
        float fleck=texture2D(vinylScan,uv*7.7).b;
        diffuseColor.rgb*=.78+.30*vinyl.b+.14*fleck+.13*polish;
      `).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
        roughnessFactor=clamp(.48+.26*vinyl.b-.27*polish,.25,.78);`).replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
        // Image of the two ceiling strips in the polished passenger path.
        vec3 view=normalize(vViewPosition);
        vec3 localRay=inverseTransformDirection(reflect(-view,normal),viewMatrix);
        vec2 lampHit=aislePoint.xz+localRay.xz*(2.13-aislePoint.y)/max(.001,localRay.y);
        float line=exp(-pow((abs(lampHit.x)-.53)/(.09+.23*roughnessFactor),2.));
        float ends=abs(mod(lampHit.y+2.75,5.5)-2.75);
        reflectedLight.indirectSpecular+=vec3(.19,.18,.135)*line*polish*
          (1.-smoothstep(2.32,2.59,ends))*smoothstep(.05,.29,localRay.y);
      `)},Va(t),{floor:t,diagram:Ua()}}function Ga(e,t,n){e.box(0,.851,n,1.57,.012,5.17,t.floor,.005);for(let r of[-1,1]){e.box(r*.394,.858,n,.007,.002,5.14,t.cream);for(let i of[-1.34,1.34]){let a=n+i;e.box(r*.66,.862,a,.27,.014,.89,t.steel,.003);for(let n=0;n<5;n++)e.box(r*(.56+n*.042),.869,a,.006,.002,.86,t.rubber);e.box(r*.787,2.096,a,.024,.15,.75,t.dark,.006),e.face(r*.773,2.096,a,.729,.129,t.diagram,[0,-r*g/2,0])}for(let i of[-1.99,-.68,.68,1.99])e.box(r*.313,2.175,n+i,.016,.013,1.26,t.cream,.005),e.rod(d(r*.383,2.125,n+i),d(r*.383,2.065,n+i),.008,t.steel,8),e.box(r*.38,2.15,n+i,.065,.048,.049,t.cream,.009)}for(let r of[-1.65,0,1.65]){let i=n+r;e.box(0,2.179,i,.427,.017,.462,t.steel,.016),e.box(0,2.168,i,.39,.01,.425,t.dark,.009);for(let n=0;n<13;n++)e.box(0,2.163,i-.19+n*.0318,.377,.009,.019,t.cream,.003,[.14,0,0]);for(let n of[-1,1])e.box(n*.215,2.173,i,.011,.011,.48,t.cream,.003),e.box(0,2.176,i+n*.317,.93,.006,.008,t.ink)}}function Ka(e,t,n,r,i,a){let s=new o(a?.087:.322,a?.317:.105,i,3,a?.032:.034),c=s.attributes.position;for(let e=0;e<c.count;e++){let t=c.getX(e),r=c.getY(e),o=2*c.getZ(e)/i,s=Math.max(0,1-o*o);a?c.setX(e,t-n*s*.018*Math.cos(4.8*r+.35)):c.setY(e,r-s*.013*Math.max(0,1-(t/.163)**2))}s.computeVertexNormals();let l=n*(a?.752:.634);if(e.put(s,t.seat,l,a?1.218:1.025,r,[0,0,a?-n*.115:0]),!a){let a=n*.481;e.wire([[a+n*.008,1.053,r-i*.46],[a,1.058,r-i*.32],[a,1.06,r],[a,1.058,r+i*.32],[a+n*.008,1.053,r+i*.46]],.0019,t.welt,6)}}var qa=-.266,Ja=2.504,Ya=2.2,Xa=11.1,Za=120,Qa=e=>(e%Za-18.9)*Ya-15.904,$a=[Qa(0),Qa(0)+Za*Ya],eo=5.5,to=2.61,no=.84,ro=[-3.65,25.65];function io(e){let t=[],n=[],r=[],i=e[0].length;for(let[a,o]of e.entries())for(let[s,c]of o.entries()){if(t.push(...c),n.push(s/(i-1),a/(e.length-1)),!a||!s)continue;let o=a*i+s;r.push(o-i-1,o-1,o,o-i-1,o,o-i)}let a=new _t;return a.setAttribute(`position`,new U(t,3)),a.setAttribute(`uv`,new U(n,2)),a.setIndex(r),a.computeVertexNormals(),a}function ao(e,t,n,r,i,a){e.moveTo(t+a,n),e.lineTo(t+r-a,n),e.quadraticCurveTo(t+r,n,t+r,n+a),e.lineTo(t+r,n+i-a),e.quadraticCurveTo(t+r,n+i,t+r-a,n+i),e.lineTo(t+a,n+i),e.quadraticCurveTo(t,n+i,t,n+i-a),e.lineTo(t,n+a),e.quadraticCurveTo(t,n,t+a,n),e.closePath()}function oo(e,t,n,r){let i=new ge;ao(i,-e/2,0,e,t,.019);for(let[e,t,r,a,o]of n){let n=new me;ao(n,e-r/2,t,r,a,o),i.holes.push(n)}let a=new Xe(i,{depth:r,bevelEnabled:!1,curveSegments:6});return a.translate(0,0,-r/2),a.rotateY(-g/2),a}function so(e,t,n,r=!1){let i=c(768,142,(i,a,o)=>{if(i.fillStyle=r?`#141917`:`#1e535c`,i.fillRect(0,0,a,o),i.fillStyle=n,i.textAlign=`center`,i.textBaseline=`middle`,i.font=`700 83px "Hiragino Kaku Gothic ProN",sans-serif`,i.fillText(e,a/2,48,a-30),i.font=`600 27px sans-serif`,i.fillText(t,a/2,116,a-55),r){i.fillStyle=`rgba(15,18,17,.39)`;for(let e=0;e<a;e+=5)i.fillRect(e,0,1,o);for(let e=0;e<o;e+=5)i.fillRect(0,e,a,1)}});return new Re({map:i,color:new J().setScalar(r?2.15:1.15),side:2})}function co(e,t=!1,n=!1){if(e.onBeforeCompile=e=>{e.vertexShader=`varying vec3 coachPoint;
`+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
coachPoint=position;`),e.fragmentShader=`varying vec3 coachPoint;
`+e.fragmentShader.replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
      float railU=coachPoint.z+coachPoint.x*.79;
      float track=sin(railU*113.3+sin(railU*34.1)*1.8);
      float thin=smoothstep(.92,.995,track);
      float drip=thin*(.48+.52*sin(coachPoint.y*5.+railU*9.));
      float soil=(.5+.5*sin(railU*7.6+sin(railU*23.4)))*(.48+.52*sin(coachPoint.y*3.1));
      float coverage=1.-smoothstep(.87,1.36,coachPoint.y);
      roughnessFactor=clamp(roughnessFactor+soil*.07-drip*.10,.07,.85);
      diffuseColor.rgb*=1.-coverage*(.10+soil*.23)-.045*drip;
      ${t?`diffuseColor.rgb+=drip*vec3(.07,.10,.095);`:``}`)},!t){let t=e.onBeforeCompile;e.onBeforeCompile=e=>{t(e),e.fragmentShader=e.fragmentShader.replace(`#include <lights_physical_fragment>`,`#include <lights_physical_fragment>
         #ifdef USE_CLEARCOAT
         float film=clamp(.54+.37*drip+.19*sin(railU*2.8+coachPoint.y)-coverage*soil*.44,0.,1.);
         material.clearcoat=mix(.28,.96,film);
         material.clearcoatRoughness=mix(.28,.073,film);
         #endif`)}}t&&(e.userData.streetView={value:null},e.userData.rainField={value:null});let r=e.onBeforeCompile;e.onBeforeCompile=i=>{r(i),i.vertexShader=`varying vec3 railWorld;
`+i.vertexShader.replace(`#include <project_vertex>`,`#include <project_vertex>
       vec4 carPoint=vec4(transformed,1.);
       #ifdef USE_INSTANCING
         carPoint=instanceMatrix*carPoint;
       #endif
       railWorld=(modelMatrix*carPoint).xyz;`),i.fragmentShader=`varying vec3 railWorld;
       vec3 railReflection(vec3 p,vec3 r,float x,vec2 center,vec2 extent,vec3 color,float rough){
         float t=(x-p.x)/(abs(r.x)<.001?.001:r.x);
         if(t<=0. || t>23.)return vec3(0.);
         vec2 edge=max(abs((p+r*t).yz-center)-extent,vec2(0.));
         float spread=.035+rough*t*.56;
         return color*exp(-dot(edge,edge)/(spread*spread))/(1.+rough*t*.50);
       }
    `+i.fragmentShader.replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
       vec3 rwN=inverseTransformDirection(normal,viewMatrix),rwEye=normalize(cameraPosition-railWorld);
       vec3 refl=reflect(-rwEye,rwN);
       vec3 localSigns=railReflection(railWorld,refl,1.59,vec2(1.74,-.26),vec2(.52,1.32),vec3(.23,.65,.72),roughnessFactor);
       localSigns+=railReflection(railWorld,refl,8.415,vec2(5.02,-6.43),vec2(1.17,.31),vec3(2.49,.43,.14),roughnessFactor);
       localSigns+=railReflection(railWorld,refl,6.69,vec2(3.83,-8.05),vec2(.17,1.70),vec3(1.96,1.28,.64),roughnessFactor);
       float edgeLight=pow(1.-abs(dot(rwEye,rwN)),2.);
       reflectedLight.directSpecular+=localSigns*(.19+.61*edgeLight);
    `),t&&(i.uniforms.streetView=e.userData.streetView,i.uniforms.railRain=e.userData.rainField,i.fragmentShader=`uniform samplerCube streetView;uniform sampler2D railRain;
        vec2 cabHash(vec2 c){return fract(sin(vec2(dot(c,vec2(67.1,129.3)),dot(c,vec2(269.1,43.7))))*4371.17);}
        vec3 cabBeads(vec2 p,vec2 freq){
          vec2 tile=p*freq,id=floor(tile),j=cabHash(id);
          vec2 v=(fract(tile)-(.24+.52*j))*vec2(1.,1.27);
          float radius=.075+.19*j.y*j.y;
          float d=length(v)/radius,aa=max(.025,fwidth(d));
          float film=1.-smoothstep(1.-aa,1.+aa,d);
          float sizeFade=1.-smoothstep(.8,1.9,max(fwidth(tile.x),fwidth(tile.y)));
          return vec3(v/radius,1.)*film*sizeFade;
        }
        float cabWipe(vec2 p,float pivot){
          vec2 q=p-vec2(pivot,1.545);
          float a=atan(q.x,q.y),r=length(q);
          return smoothstep(.07,.12,r)*(1.-smoothstep(.43,.465,r))*smoothstep(-.92,-.75,a)*(1.-smoothstep(.79,.95,a));
        }
        `+i.fragmentShader.replace(`#include <opaque_fragment>`,`
        // The curved laminated glass sees sharp building edges. Intersect its
        // reflected ray with the railway cutting before looking up the probe.
        vec3 bounds=mix(vec3(1.55,-3.,-31.),vec3(8.75,11.,19.),step(vec3(0.),refl));
        vec3 reach=(bounds-railWorld)/(refl+vec3(.00001));
        float dist=clamp(min(min(reach.x,reach.y),reach.z),0.,20.);
        vec3 ray=normalize(railWorld+dist*refl-vec3(4.5,${Ja},-3.4));
        ray.x+=.003*drip;
        vec2 panePoint=vec2(${n?`coachPoint.x+.13*coachPoint.z`:`coachPoint.z+.17*coachPoint.x`},coachPoint.y);
        vec4 moving=texture2D(railRain,fract(panePoint*vec2(.38,.64)+vec2(.46,.17)));
        float rainExposure=${n?`1.-.88*max(cabWipe(coachPoint.xy,-.50),cabWipe(coachPoint.xy,.45))`:`1.`};
        vec2 slope=moving.rg*rainExposure;
        ray.xy+=vec2(slope.x,slope.y)*.12;
        outgoingLight+=min(1.,moving.b)*rainExposure*pow(max(0.,dot(normalize(vec3(slope,.50)),normalize(vec3(-.38,.57,.7)))),12.)*vec3(.15,.22,.23);
        ${n?`// A clean swept arc is surrounded by refracting beads on the lamination.
        vec2 cabUV=vec2(coachPoint.x+.13*coachPoint.z,coachPoint.y);
        float cleared=max(cabWipe(coachPoint.xy,-.50),cabWipe(coachPoint.xy,.45));
        vec3 beads=cabBeads(cabUV,vec2(48.,32.))+.51*cabBeads(cabUV+.07,vec2(96.,73.));
        beads*=1.-.95*cleared;
        ray.xy+=.068*beads.xy;
        float lobe=pow(max(0.,dot(normalize(vec3(beads.xy,.64)),normalize(vec3(-.45,.58,.40)))),5.);
        outgoingLight+=beads.z*(vec3(.08,.14,.17)+vec3(.92,.84,.61)*lobe);
        diffuseColor.a=min(.93,diffuseColor.a+beads.z*.24);`:``}
        vec3 image=textureCube(streetView,ray).rgb;
        float glazing=.14+.58*pow(1.-abs(dot(rwEye,rwN)),1.6);
        outgoingLight+=image*glazing*vec3(.88,1.03,1.08);
        #include <opaque_fragment>`))},e.customProgramCacheKey=()=>n?`rail-swept-windscreen`:t?`rail-wet-glazing`:`rail-weathered-metal`}function lo(e){let t=(e,t,n,r={})=>new at({color:e,metalness:t,roughness:n,side:2,clearcoat:.66,clearcoatRoughness:.19,...r}),n=e.metal_plate_02,r=t(`#a9baba`,.8,.3,{anisotropy:.48,roughnessMap:n.roughnessMap,normalMap:n.normalMap,normalScale:new V(.035,.035)}),i=t(`#d9d5bc`,.4,.32,{emissive:`#b9bba9`,emissiveIntensity:.16}),a=t(`#a84237`,.42,.29,{emissive:`#9e382b`,emissiveIntensity:.14}),o=t(`#203838`,.55,.27),s=t(`#8aafad`,.34,.12,{transparent:!0,opacity:.23,depthWrite:!1}),c=t(`#578e95`,.59,.11,{transparent:!0,opacity:.51,depthWrite:!1});s.forceSinglePass=!0;for(let e of[r,i,a,o])co(e);co(s,!0),co(c,!0,!0);let l=t(`#272b29`,.06,.8,{clearcoat:.05}),u=t(`#dad2ad`,.08,.65,{emissive:`#f8dea9`,emissiveIntensity:.13}),d=e.denim_fabric_04,f=t(`#5a6860`,.03,.91,{...d,normalScale:new V(.38,.38),emissive:`#60786f`,emissiveIntensity:.2,clearcoat:.08}),p=t(`#414b4e`,.32,.54),m=t(`#bd865c`,.59,.37),h=(e,t,n)=>new Re({color:new J(e,t,n),side:2}),g=t(`#777661`,.01,.82,{emissive:`#998767`,emissiveIntensity:.13}),_={...Wa(e),welt:g,steel:r,ivory:i,plum:a,ink:o,glass:s,windscreen:c,rubber:l,cream:u,seat:f,dark:p,copper:m,liner:t(`#d0d7b9`,.07,.66,{emissive:`#e3f4d5`,emissiveIntensity:.19,clearcoat:.12}),cabGauges:so(`運 転 台　　82`,`ATS · KM/H`,`#b8dac6`,!0),opticReflector:t(`#d0dbd7`,.89,.16,{emissive:`#bbc5ba`,emissiveIntensity:.22}),lampGlass:t(`#b9d9d8`,.1,.085,{transparent:!0,opacity:.28,depthWrite:!1,clearcoat:1}),screen:h(.25,1.13,1.06),warm:h(6.9,7.04,6.1),white:h(6.7,6.4,4.8),red:h(2.5,.18,.075),destination:so(`快速　東京`,`RAPID  ·  TŌKYŌ`,`#ffcc73`,!0),local:so(`東都電鉄`,`TŌTO ELECTRIC RAILWAY`,`#e6dfc6`),advert:so(`神田 古書市`,`KANDA BOOK MARKET  /  12.07`,`#ebdfc0`)};for(let e of[u,f,_.liner])Va(e);return Ha(_.warm),_}var uo=[[-2.18,.68],[0,1.66],[2.18,.68]],fo=[-1.34,1.34];function po(e,t,n){let r=[[-.815,2.095],[-.842,2.16],[-.83,2.25],[-.766,2.338],[-.65,2.385],[-.36,2.425],[0,2.434],[.36,2.425],[.65,2.385],[.766,2.338],[.83,2.25],[.842,2.16],[.815,2.095]],i=(t,r)=>e.put(io([-2.61,to].map(e=>t.map(([t,r])=>[t,r,e+n]))),r);i(r,t.ivory),i([[-.815,.855],[-.8,.78],[-.735,.705],[-.575,.666],[.575,.666],[.735,.705],[.8,.78],[.815,.855]],t.plum),e.box(0,.785,n,1.59,.12,5.2,t.dark,.03),e.box(0,2.207,n,1.48,.053,5.18,t.cream,.016),Ga(e,t,n);let a=uo.map(([e,t])=>[e,.4700000000000001,t,.703,.102]);for(let e of fo)a.push([e,.014,.9,1.323,.052]);for(let r of[-1,1]){let i=r*no;e.put(oo(2*to,1.32,a,.044),t.ivory,i,.83,n);for(let[a,o]of uo){e.put(oo(o+.038,.741,[[0,.022,o-.015,.7,.095]],.024),t.ink,i+r*.021,1.28,n+a);let s=new ge;ao(s,-o/2,0,o,.7,.094);let c=new N(s,8);c.rotateY(-g/2),e.put(c,t.glass,i,1.3,n+a),e.box(i,1.86,n+a,.026,.023,o-.024,t.steel)}for(let a of fo){for(let o of[-1,1]){let s=n+a+o*.222;e.put(oo(.437,1.304,[[0,.42,.31,.64,.075]],.031),t.steel,i-r*.024,.852,s),e.box(i-r*.02,1.59,s,.012,.618,.302,t.glass),e.box(i+r*.002,1.05,s,.009,.127,.437,t.plum)}e.box(i,1.51,n+a,.019,1.28,.015,t.rubber),e.box(i+r*.023,.859,n+a,.085,.023,.91,t.steel,.005),e.box(i+r*.024,2.18,n+a,.015,.034,.074,t.red,.006)}for(let[a,o]of[[-2.2,.82],[0,1.75],[2.2,.82]]){e.box(i+r*.025,1.05,n+a,.015,.127,o,t.plum);for(let s of[.884,.914,.944])e.box(i+r*.026,s,n+a,.018,.01,o,t.steel,.003)}e.box(i+r*.008,2.112,n,.052,.048,5.21,t.ink,.01),e.box(i+r*.018,2.168,n,.038,.017,5.17,t.steel,.006),e.box(i+r*.04,2.105,n+.31,.034,.2,.84,t.rubber,.024),e.face(i+r*.061,2.105,n+.31,.8,.148,t.destination,[0,r*g/2,0]),e.face(i+r*.028,1.205,n-.43,.49,.09,t.local,[0,r*g/2,0]);for(let[i,a]of uo){let o=a>1?4:2,s=(a-.036)/o;e.box(r*.67,.956,n+i,.255,.087,a-.035,t.dark,.015);for(let a=0;a<o;a++){let c=n+i+(a+.5-o/2)*s;Ka(e,t,r,c,s-.008,!1),Ka(e,t,r,c,s-.008,!0)}for(let o of[-1,1])e.rod(d(r*.49,.99,n+i+o*a*.47),d(r*.49,1.41,n+i+o*a*.47),.014,t.steel,10);let c=n+i-a*.45,l=n+i+a*.45;for(let n of[.52,.63,.735])e.rod(d(r*n,1.886,c),d(r*n,1.886,l),.008,t.steel,8);for(let n of[c,l])e.wire([[r*.795,1.95,n],[r*.73,1.882,n],[r*.54,1.877,n],[r*.504,1.916,n]],.012,t.steel,7)}e.box(r*.545,2.156,n,.052,.036,4.99,t.cream,.01);for(let i of[-1.64,0,1.64])e.box(r*.545,2.132,n+i,.047,.018,1.47,t.warm,.006);for(let[i,a]of uo)e.box(r*(Fa.x+.035),Fa.y+.03,n+i,.096,.1,a-.04,t.cream,.02,[0,0,r*.64]),e.box(r*Fa.x,Fa.y,n+i,.11,.09,a-.068,t.warm,.018,[0,0,r*.64]),e.box(r*.78,1.244,n+i,.08,.17,a-.014,t.liner,.024);e.rod(d(r*.384,2.063,n-2.35),d(r*.384,2.063,n+2.35),.012,t.steel,12);for(let i=0;i<9;i++){let a=n-2.17+i*.53;e.rod(d(r*.384,2.065,a),d(r*.379,1.94,a+.016),.0068,t.cream,7),e.put(new G(.043,.007,7,16),t.cream,r*.379,1.907,a+.016,[0,g/2,0])}for(let i of[-.81,.81])e.rod(d(r*.385,.85,n+i),d(r*.385,2.18,n+i),.012,t.steel,10);e.face(r*.779,1.99,n-2.17,.4,.075,t.advert,[0,-r*g/2,0])}for(let r of[-1.74,1.74]){e.box(0,.574,n+r,1,.133,.81,t.dark,.042);for(let i of[-.255,.255])for(let a of[-1,1]){let o=n+r+i;e.rod(d(a*.365,.596,o),d(a*.453,.596,o),.223,t.dark,26),e.rod(d(a*.454,.596,o),d(a*.465,.596,o),.13,t.steel,18),e.rod(d(a*.46,.596,o),d(a*.54,.596,o),.056,t.rubber,12)}for(let i of[-1,1])e.box(i*.526,.585,n+r,.06,.094,.68,t.dark,.028)}e.box(0,.568,n,.77,.2,1.46,t.dark,.04);for(let r of[-.98,1.02]){e.box(0,2.469,n+r,.78,.11,.91,t.dark,.045),e.box(0,2.543,n+r,.82,.066,.96,t.steel,.027);for(let i of[-1,1])for(let a=0;a<8;a++)e.box(i*.395,2.489,n+r-.355+a*.1,.02,.069,.018,t.ivory,.003)}}function mo(e,t,n,r,i,a){let o=.545,s=1.416,c=.24100000000000005,l=e=>.077*Math.sqrt(Math.max(0,1-(Math.max(0,Math.abs(e-o)-.22199999999999998)/.082)**2)),u=(e,t)=>d(...n(t,i*e,0)),f=(e,t)=>{let n=u(e,t);return u(e+1e-4,t).sub(n).cross(u(e,t+1e-4).sub(n)).normalize().multiplyScalar(i*r)},p=(e,t,n=0)=>{let r=u(e,t);return n&&r.addScaledVector(f(e,t),n),r.toArray()},m=Array.from({length:13},(e,t)=>c*t/12),h=Array.from({length:53},(e,t)=>c+.6079999999999999*t/52),g=Array.from({length:13},(e,t)=>.849+.15100000000000002*t/12);for(let n of[m,g])e.put(io([1.3,1.45,1.56].map(e=>n.map(t=>p(t,e)))),t.ink);let _=h.map(e=>p(e,s-l(e))),v=h.map(e=>p(e,s+l(e)));e.put(io([h.map(e=>p(e,1.3)),_]),t.ink),e.put(io([v,h.map(e=>p(e,Math.max(1.45,s+l(e)))),h.map(e=>p(e,1.56))]),t.ink);let y=[...h.map(e=>[e,l(e)]),...h.slice(1,-1).reverse().map(e=>[e,-l(e)]),[c,0]],b=(e,t)=>y.map(([n,r])=>p(o+(n-o)*e,s+r*e,t));e.put(io([b(1.065,.0014),b(1.014,.009),b(.973,.007)]),t.steel),e.put(io([b(.973,.007),b(.929,-.009),b(.857,-.052)]),t.rubber),e.put(io([b(.857,-.052),b(.806,-.062)]),t.opticReflector),e.put(io([b(.806,-.062),b(0,-.067)]),t.dark);for(let n of[.374,.497]){let r=p(n,s,-.015),i=new se().setFromUnitVectors(d(0,1,0),f(n,s)),o=(t,n)=>{let a=new Te(t.map(e=>new V(...e)),36);a.applyQuaternion(i),e.put(a,n,...r)};o([[.01,-.049],[.038,-.042],[.05,-.013],[.05,.004],[.046,.011],[.042,.008]],t.steel),o([[.011,-.038],[.018,-.035],[.026,-.027],[.035,-.014],[.042,.004]],t.opticReflector),o([[0,-.021],[.009,-.022],[.014,-.026],[.016,-.031]],a?t.white:t.red),o([[.043,.004],[.037,.009],[.026,.013],[.012,.015],[0,.016]],t.lampGlass)}let x=Array.from({length:24},(e,t)=>p(.582+.201*t/23,1.432,-.02));e.wire(x,.0125,a?t.white:t.red,10);for(let n=0;n<6;n++){let r=.6+n*.032;e.wire([p(r,1.386,-.018),p(r+.017,1.386,-.018)],.006,t.copper,7)}}function ho(e,t,n,r,i){let a=[[.7,.64,.47],[.8,.774,.75],[.95,.826,.91],[1.13,.848,.99],[1.3,.845,1.02],[1.45,.837,.98],[1.56,.826,.93],[1.99,.788,.7],[2.18,.755,.58],[2.3,.7,.45],[2.39,.56,.29],[2.42,.21,.1]],o=(e,t,i,a)=>{let o=a*g/2;return[t*Math.sin(o),e,n+r*i*Math.max(0,Math.cos(o))**.69]},s=(t,n,i,a=-1,s=1,c=0)=>{let l=e=>Array.from({length:33},(t,n)=>{let i=o(...e,a+(s-a)*n/32);return i[2]+=r*c,i});e.put(io([l(t),l(n)]),i)};for(let e=1;e<a.length;e++)e!==5&&e!==6&&s(a[e-1],a[e],e===7||e===8?t.windscreen:e===3?t.plum:t.ivory);let c=(e,t,n=.009)=>{let i=a.findIndex(t=>t[0]>=e),s=a[i-1],c=a[i],l=(e-s[0])/(c[0]-s[0]),u=o(e,X.lerp(s[1],c[1],l),X.lerp(s[2],c[2],l),t);return u[2]+=r*n,u},l=(t,n,r,i)=>e.wire(t.map(([e,t])=>c(e,t,i)),n,r,7);for(let n of[-1,1]){l([[.81,n*.53],[.86,n*.54],[1.04,n*.56],[1.2,n*.6],[1.267,n*.64]],.0048,t.rubber,.011),l([[.856,n*.12],[.866,n*.29],[.89,n*.46]],.0047,t.rubber,.012);for(let r of[.897,1.16])e.oval(...c(r,.56*n,.014),.009,.009,.006,t.steel)}for(let e of[.943,1.137])l(Array.from({length:25},(t,n)=>[e,-.95+1.9*n/24]),.0055,t.copper,.015);e.box(0,.806,n+r*.86,.4,.155,.059,t.ink,.033),e.box(0,.793,n+r*.903,.185,.095,.087,t.dark,.024),e.box(0,.771,n+r*.947,.087,.05,.068,t.steel,.012);let u=c(1.192,0,.017);e.face(...u,.221,.043,t.local,[0,r>0?0:g,0]);let f=a[6],p=a[8],m=(t,n,i,a,s,c=0)=>{let l=Array.from({length:19},(e,a)=>{let s=o(...t,n+(i-n)*a/18);return s[2]+=r*c,s});e.wire(l,a,s,8)};m(f,-1,1,.024,t.ink),m(p,-1,1,.025,t.ink);for(let n of[-.96,.94])e.rod(d(...o(...f,n)),d(...o(...p,n)),.029,t.ink,10);let h=(e,t)=>d(...o(...f,e)).lerp(d(...o(...p,e)),t).add(d(0,0,.015*r));for(let n of[-.43,.38])e.rod(h(n,0),h(n+.19,.31),.008,t.rubber,8),e.rod(h(n+.07,.25),h(n+.3,.4),.012,t.ink,8);for(let a of[-1,1])mo(e,t,c,r,a,i),e.rod(d(a*.67,1.32,n+r*.14),d(a*.67,1.96,n+r*.07),.023,t.dark,10);if(e.box(-.45,1.52,n-r*.05,.69,1.32,.057,t.seat,.03),e.box(.57,1.52,n-r*.05,.46,1.32,.057,t.seat,.03),e.box(.115,1.05,n-r*.05,.43,.44,.058,t.ink,.019),e.box(.115,2.03,n-r*.05,.43,.23,.058,t.seat,.019),e.box(.115,1.59,n-r*.051,.39,.61,.026,t.windscreen),e.box(-.33,1.24,n+r*.094,.34,.44,.23,t.dark,.06),i){e.rod(d(-.64,1.76,n+.07),d(-.56,1.951,n+.16),.012,t.ink),e.box(-.54,1.963,n+.17,.148,.037,.073,t.ink,.012),e.box(-.53,1.944,n+.17,.103,.009,.053,t.white,.003),e.box(-.33,1.395,n+.12,.342,.091,.32,t.seat,.037),e.box(-.33,1.559,n-.004,.308,.348,.064,t.seat,.041,[-.11,0,0]),e.box(-.33,1.752,n-.032,.196,.071,.054,t.seat,.024);for(let r of[-1,1])e.rod(d(-.33+r*.141,1.355,n+.08),d(-.33+r*.152,1.5,n+.08),.011,t.steel,10),e.box(-.33+r*.156,1.505,n+.123,.032,.023,.14,t.rubber,.011)}e.box(.27,1.625,n+r*.405,.198,.084,.057,t.ink,.012),e.face(.27,1.625,n+r*.437,.167,.061,t.cabGauges,[0,r>0?0:g,0]),e.box(0,1.53,n+r*.43,1.21,.12,.33,t.ink,.041,[-r*.1,0,0]),e.box(-.24,1.607,n+r*.4,.29,.03,.13,t.dark,.012);for(let i=0;i<8;i++)e.box(-.354+i*.032,1.625,n+r*.405,.02,.007,.035,i===6?t.red:i%3?t.cream:t.screen,.003);e.rod(d(-.095,1.606,n+r*.5),d(-.073,1.695,n+r*.48),.011,t.steel),e.oval(-.073,1.696,n+r*.48,.027,.014,.017,t.ink),e.box(.24,1.4,n+r*.07,.3,.36,.1,t.seat,.054),e.box(0,2.08,n+r*.49,.83,.16,.084,t.rubber,.024),e.face(0,2.08,n+r*.54,.76,.14,t.destination,[0,r>0?0:g,0]),e.box(0,.69,n+r*.51,.55,.11,.22,t.dark,.044),e.box(0,.62,n+r*.49,.26,.1,.22,t.rubber,.017)}function go(e,t,n){for(let r=0;r<6;r++){let i=n-.117+r*.047,a=oo(r%2?1.2:1.26,1.39,[[0,.075,.69,1.2,.08]],.042);e.put(a,t.rubber,0,.785,i,[0,g/2,0])}e.box(0,.85,n,.69,.026,.32,t.steel,.006)}function _o(){let e=new Y({color:`#adaf99`,emissive:`#d4d7b7`,emissiveIntensity:.19,roughness:.9});Va(e);let t=e.onBeforeCompile;return e.onBeforeCompile=n=>{t.call(e,n),n.vertexShader=`varying vec3 blindPoint;
`+n.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
blindPoint=position;`),n.fragmentShader=`varying vec3 blindPoint;
`+n.fragmentShader.replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
      float bay=floor((blindPoint.z+2.6)/5.5);
      float section=floor(mod(blindPoint.z+2.6,5.5)/1.1);
      float variation=fract(sin(bay*15.3+section*8.1+3.5)*437.2);
      float ceiling=smoothstep(1.57,2.02,blindPoint.y);
      float fabric=.97+.03*sin(blindPoint.z*149.)*exp(-.9*fwidth(blindPoint.z)*149.);
      totalEmissiveRadiance*=mix(vec3(.82,.89,.87),vec3(1.08,.96,.79),variation)*(.42+.64*variation+ceiling*.76)*fabric;`)},e}function vo(e,t,n){for(let r of[-1,1])for(let[i,a]of uo){let o=.5+.5*Math.sin(n*1.46+i*2.3+r),s=.042+.45*o*o;e.box(r*.774,2.006-s/2,n+i,.021,s,a-.065,t.shade,.009),e.box(r*.774,2.006-s,n+i,.028,.022,a-.049,t.steel,.004)}}function yo(e,t){let n=new K,r=new m(n),i=lo(t);i.shade=_o(),n.name=`Commuter train`;let a=new K,o=new m(a);po(o,i,0),o.finish();let s=new nt;for(let e=0;e<5;e+=2){let t=Math.min(2,5-e);for(let r of a.children){let i=new I(r.geometry,r.material,t);for(let n=0;n<t;n++)i.setMatrixAt(n,s.makeTranslation(0,0,(e+n)*eo));i.castShadow=r.castShadow,i.receiveShadow=r.receiveShadow,i.computeBoundingSphere(),n.add(i)}for(let n=e;n<e+t;n++)vo(r,i,n*eo),n<4&&go(r,i,(n+.5)*eo);r.finish()}return ho(r,i,-2.61,-1,!1),r.finish(),ho(r,i,24.61,1,!0),r.finish(),n.traverse(Ba),n.position.set(4.5,.644,Qa(Xa)),e.add(n),n}function bo(e,t,n,r){let i=e.getObjectByName(`Commuter train`);if(!i)return;i.visible=!1;let a=new S(256,{type:Ft}),o=new De(.05,57,a);o.position.set(4.5,Ja,-3.4);let s;try{s=r(o,t,e)}finally{i.visible=!0}let c=n.fromCubemap(s);e.getObjectByName(`Kanda track and overhead line`)?.traverse(e=>{e.material?.userData.railFinish&&(e.material.envMap=c.texture,e.material.envMapIntensity=1.28)}),i.traverse(e=>{e.material?.isMeshStandardMaterial&&(e.material.userData.streetView&&(e.material.userData.streetView.value=s),e.material.envMap=c.texture,e.material.envMapIntensity=1.28,e.material.userData.railFinish=!0)})}function xo(e){let t=e+ro[1],n=e+ro[0];return X.smoothstep(t,-2.7199999999999998,.53)*(1-X.smoothstep(n,-1.02,.3800000000000001))}function So(e,t){let n=xo(t),r=(t+ro[1]+.7)*Math.PI*2/2.75,i=.55+.45*Math.cos(r)**6;return{strength:n,heave:n*i*(.68*Math.sin(e*32.4)+.32*Math.sin(e*48.9+.31)),sway:n*(.54*Math.sin(e*15.4+.7)+.46*i*Math.sin(e*41.6)),roll:n*i*(.72*Math.sin(e*26.1-.4)+.28*Math.sin(e*37.2))}}function Co(e,t){let n=new q,r=new se,i=new Ze,a=new se;return{begin(o){n.copy(e.position),r.copy(e.quaternion),t||(e.position.x+=o.sway*26e-5,e.position.y+=o.heave*46e-5,i.set(o.heave*16e-5,o.sway*11e-5,o.roll*15e-5,`YXZ`),e.quaternion.multiply(a.setFromEuler(i))),e.updateMatrixWorld()},end(){e.position.copy(n),e.quaternion.copy(r),e.updateMatrixWorld()}}}function wo(e){let t=Object.entries(e.attributes),n=e.getAttribute(`position`),r=n?.count;if(!r||n.itemSize!==3||!(n.array instanceof Float32Array)||Object.keys(e.morphAttributes).length||t.some(([,e])=>!e.isBufferAttribute||e.isFloat16BufferAttribute||e.isInstancedBufferAttribute||e.usage!==35044||e.count!==r))return;let i=t.map(([,e])=>({data:new Uint8Array(e.array.buffer,e.array.byteOffset,e.array.byteLength),width:e.itemSize*e.array.BYTES_PER_ELEMENT}));function a(e,t){for(let{data:n,width:r}of i){let i=e*r,a=t*r;for(let e=0;e<r;e++)if(n[i+e]!==n[a+e])return!1}return!0}let o=new Uint32Array(n.array.buffer,n.array.byteOffset,r*3),s=new Uint32Array(2**Math.ceil(Math.log2(r*2))),c=s.length-1,l=new Uint32Array(r),u=new Uint32Array(r),d=0;for(let e=0;e<r;e++){let t=3*e,n=Math.imul(o[t],3432918353)^Math.imul(o[t+1],461845907)^Math.imul(o[t+2],2246822507);n=Math.imul(n^n>>>16,2246822507);let r=(n^n>>>13)&c;for(;s[r]&&!a(e,l[s[r]-1]);)r=r+1&c;s[r]||(l[d]=e,s[r]=++d),u[e]=s[r]-1}let f=e.index,p=f?.count??r,m=d>=65535?Uint32Array:Uint16Array,h=i.reduce((e,t)=>e+t.width,0);if(d>r*.97||(r-d)*h+(f?.array.byteLength??0)<=p*m.BYTES_PER_ELEMENT)return;for(let[n,r]of t){let t=new r.array.constructor(d*r.itemSize);for(let e=0;e<d;e++){let n=l[e]*r.itemSize;for(let i=0;i<r.itemSize;i++)t[e*r.itemSize+i]=r.array[n+i]}let i=new lt(t,r.itemSize,r.normalized);i.gpuType=r.gpuType,i.name=r.name,e.setAttribute(n,i)}let g=new m(p);for(let e=0;e<p;e++)g[e]=u[f?f.array[e]:e];e.setIndex(new lt(g,1))}function To(e){let t=new Set;for(let n of[`Fixed room fittings`,`Commuter train`,`Kanda rail district`,`Kanda track and overhead line`,`Bed frame`,`Sewn bedding`,`Japanese black pine`,`Olive moquette operator chair`])e.getObjectByName(n)?.traverse(e=>{let n=e.geometry;!e.isMesh||e.isSkinnedMesh||e.morphTargetInfluences||!n.attributes.position||n.attributes.position.count<96||t.has(n)||(t.add(n),wo(n))})}var Eo=3072,Do=new WeakMap;function Oo(e,t=!0){let{position:n}=e.attributes,r=e.index,i=r?.count??n.count;if(i<18432)return null;let a=Do.get(e);if(a?.position===n&&a.index===r&&a.positionsVersion===n.version&&a.indexVersion===r?.version)return a.ranges;if(!t)return null;let o=[],s=new q;for(let e=0;e<i;e+=Eo){let t=Math.min(e+Eo,i),a=new qe,c=[];for(let i=e;i<t;i+=384){let e=Math.min(t,i+384),o=new qe;for(let t=i;t<e;++t)s.fromBufferAttribute(n,r?r.getX(t):t),o.expandByPoint(s);a.union(o),c.push(o)}o.push({start:e,end:t,box:a,pickBounds:c})}return Do.set(e,{position:n,index:r,positionsVersion:n.version,indexVersion:r?.version,ranges:o}),o}var ko=.045;function Ao({spotlight:e=!1}={}){let t=new WeakMap,n=new q,r=new nt,i=new nt,a=0;return{begin(e=.75){a=e},get(o,s,c,l){let u=s.index,d=s.attributes.position;if(!u||u.count<18432||!d?.isBufferAttribute||d.itemSize!==3||d.normalized||d.isFloat16BufferAttribute||!l.isPerspectiveCamera||o.isInstancedMesh||c.side!==0&&!(e&&c.side===1)||c.transparent||c.wireframe||c.displacementMap||o.isSkinnedMesh||o.morphTargetInfluences)return null;n.setFromMatrixPosition(l.matrixWorld).applyMatrix4(r.copy(o.matrixWorld).invert());let f=t.get(o);if(!f||f.source!==u||f.sourceVersion!==u.version||f.position!==d||f.vertexVersion!==d.version){if(a<=0)return null;f={source:u,sourceVersion:u.version,position:d,vertexVersion:d.version,eye:new q(1/0,0,0),index:new lt(new u.array.constructor(u.count),1),offsets:new Uint32Array(Math.ceil(u.count/Eo)+1)},t.set(o,f)}for(e&&i.multiplyMatrices(l.projectionMatrix,l.matrixWorldInverse).multiply(o.matrixWorld),(f.eye.distanceToSquared(n)>ko*ko||f.side!==c.side||e&&!f.clip?.equals(i))&&(f.side=c.side,e&&((f.clip??=new nt).copy(i),(f.outcodes??=new Uint8Array(d.count)).fill(255)),f.eye.copy(n),f.read=f.written=0,f.complete=!1);!f.complete&&a>0;){let t=performance.now(),n=u.array,r=d.array,i=Math.min(u.count,f.read+Eo),o=f.eye,s=f.written;for(let t=f.read;t<i;t+=3){let i=3*n[t],a=3*n[t+1],l=3*n[t+2];if(e){let e=f.outcodes,i=f.clip.elements;for(let a=t;a<t+3;a++){let t=n[a];e[t]===255&&(e[t]=jo(i,r,t*3))}if(e[n[t]]&e[n[t+1]]&e[n[t+2]])continue}let u=r[a]-r[i],d=r[a+1]-r[i+1],p=r[a+2]-r[i+2],m=r[l]-r[i],h=r[l+1]-r[i+1],g=r[l+2]-r[i+2],_=d*g-p*h,v=p*m-u*g,y=u*h-d*m,b=_*(o.x-r[i])+v*(o.y-r[i+1])+y*(o.z-r[i+2]);(c.side===1?b>0:b<0)&&b*b>ko*ko*(_*_+v*v+y*y)||(f.index.array[s++]=n[t],f.index.array[s++]=n[t+1],f.index.array[s++]=n[t+2])}a-=Math.max(.01,performance.now()-t),f.read=i,f.written=s,f.offsets[Math.ceil(i/Eo)]=s,i===u.count&&(f.complete=!0,s>0&&s<u.count*.85&&(f.index.clearUpdateRanges(),f.index.addUpdateRange(0,s),f.index.needsUpdate=!0))}return f.complete&&f.written<u.count*.85?f:null}}}function jo(e,t,n){let r=t[n],i=t[n+1],a=t[n+2],o=e[3]*r+e[7]*i+e[11]*a+e[15],s=o+1e-4*(1+Math.abs(o)),c=0;for(let t=0;t<3;t++){let n=e[t]*r+e[t+4]*i+e[t+8]*a+e[t+12];n<-s&&(c|=1<<t*2),n>s&&(c|=2<<t*2)}return c}function Mo(e){let t=[];for(let n of e){let{position:e,normal:r}=n.attributes;for(let n=0;n<e.count;n+=4){let i=[0,1,3,2].map(t=>new q().fromBufferAttribute(e,n+t)),a=i.reduce((e,t)=>e.add(t),new q).multiplyScalar(.25),o=i[0].distanceTo(i[1])*i[1].distanceTo(i[2]);o<.12||t.push({corners:i,center:a,normal:new q().fromBufferAttribute(r,n),area:o})}}return t.sort((e,t)=>t.area-e.area)}var No=.006;function Po(e){let t=e.map(({center:e,normal:t,corners:n})=>({center:e,normal:t,edges:n.map((t,r)=>{let i=n[(r+1)%n.length].clone().sub(t);return{a:t,span:i,inward:e.clone().sub(t),n:new q,slack:i.length()*No}})})),n=new q,r=[];return e=>{r.length=0;for(let i of t)if(!(i.normal.dot(n.subVectors(e,i.center))<=No)){for(let t of i.edges)t.n.crossVectors(t.span,n.subVectors(e,t.a)),t.n.dot(t.inward)<0&&t.n.negate();r.push(i)}return r}}function Fo(e,t){return Math.abs(e.x)*t.x+Math.abs(e.y)*t.y+Math.abs(e.z)*t.z}function Io(e,t,n){for(let{center:r,normal:i,edges:a}of e)if(!(i.x*(t.x-r.x)+i.y*(t.y-r.y)+i.z*(t.z-r.z)+Fo(i,n)>=-1e-4)&&a.every(({a:e,n:r,slack:i})=>{let a=t.x-e.x,o=t.y-e.y,s=t.z-e.z,c=Math.abs(a)+Math.abs(o)+Math.abs(s)+n.x+n.y+n.z;return r.x*a+r.y*o+r.z*s-Fo(r,n)>i*c+1e-5}))return!0;return!1}var Lo=new q;function Ro(e,t,n,r=6){if(Io(e,t,n))return!0;let i=n.x>=n.y&&n.x>=n.z?`x`:n.y>=n.z?`y`:`z`,a=n[i];if(!r||a<.12||!Io(e,t,Lo))return!1;let o=t[i];n[i]=a/2,t[i]=o-n[i];let s=Ro(e,t,n,r-1);t[i]=o+n[i];let c=s&&Ro(e,t,n,r-1);return n[i]=a,t[i]=o,c}function zo(e,t,n,r){let i=new WeakMap,a=Ao(),o=new Map,s=new WeakMap,c=new WeakMap,l=new WeakMap,u=new Set([`Shelved bindings`,`Chidori counter service`,`星野ラジオ · repair counter`,`Bench oscilloscope`,`Portable field-strength meter`,`Shallow stores drawer`]),d=[];t.traverse(e=>{u.has(e.name)&&d.push(e),e.isReflector&&e.camera?.isPerspectiveCamera&&s.set(e.camera,Ao()),e.isSpotLight&&e.castShadow&&(l.set(e.shadow.camera,e.shadow.getFrustum()),o.set(e.shadow.camera,Ao({spotlight:!0})))});let f=[`Fixed room fittings`,`Commuter train`,`Kanda rail district`,`Kanda track and overhead line`,`Sewn bedding`,`Japanese black pine`,`Olive moquette operator chair`].map(e=>t.getObjectByName(e)).filter(Boolean);for(let e of[...f,...d]){let t=u.has(e.name),n=e.name===`Commuter train`;e.traverse(r=>{if(i.has(r)||!r.isMesh||t&&(!r.material?.isMeshStandardMaterial||r.isInstancedMesh||r.material.wireframe)||r.isSkinnedMesh||r.morphTargetInfluences||!r.frustumCulled||r.material?.displacementMap)return;let a=!t&&(!r.isInstancedMesh||r.count===1)&&!r.geometry.groups.length&&Oo(r.geometry);i.set(r,{wholeProp:t,onTrain:n,fixedCaster:!t&&!n&&e.name!==`Olive moquette operator chair`,ranges:a?a.map(e=>({...e,world:new qe,epoch:-1})):null,instanceBounds:r.isInstancedMesh&&r.count===2?Array.from({length:2},()=>({world:new qe,epoch:-1})):null,matrix:new nt,box:new qe,epoch:-1,version:-1})})}let p=new q(1/0,0,0),m=new q,h=new q,g=new nt,_=new z,v=new nt,y=Po(r),b=0,x=[],S=t.onBeforeRender;t.onBeforeRender=function(e,t,r,...i){if(S.call(this,e,t,r,...i),r!==n){s.get(r)?.begin(.4);let e=c.get(r);e||c.set(r,e=new z),e.setFromProjectionMatrix(r.userData.reflectionCullProjection??v.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse))}if(r===n){a.begin();for(let e of o.values())e.begin(.45/o.size);p.distanceToSquared(r.position)>No*No&&(p.copy(r.position),x=y(p),b++),_.setFromProjectionMatrix(v.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse))}};function C(e,t,n){if(n){if(e.trackEpoch===b&&e.trackBounds.containsBox(t))return e.hidden;let n=e.trackBounds??=new qe;n.copy(t),n.min.z-=.08,n.max.z+=.6,t=n,e.trackEpoch=b}else if(e.epoch===b)return e.hidden;return t.getCenter(m),t.getSize(h).multiplyScalar(.5),e.hidden=Ro(x,m,h),e.epoch=b,e.hidden}let w=e.renderBufferDirect;e.renderBufferDirect=function(e,t,r,u,d,f){let p=e===n?_:l.get(e)??c.get(e),m=p&&i.get(d);if(m&&(!m.wholeProp||e===n||e.userData.reflectionCullProjection)){let i=d.instanceMatrix?.version??0;if(i!==m.version||r!==m.geometry||!m.matrix.equals(d.matrixWorld)){let e=d.isInstancedMesh?d:r;if((!e.boundingBox||d.isInstancedMesh&&i!==m.version)&&e.computeBoundingBox(),m.box.copy(e.boundingBox).applyMatrix4(d.matrixWorld),m.matrix.copy(d.matrixWorld),m.geometry=r,m.version=i,m.epoch=-1,m.instanceBounds&&d.count===2&&(r.boundingBox||r.computeBoundingBox(),m.instanceBounds.forEach((e,t)=>{d.getMatrixAt(t,g),g.premultiply(d.matrixWorld),e.world.copy(r.boundingBox).applyMatrix4(g),e.epoch=-1})),m.ranges){g.copy(d.matrixWorld),d.isInstancedMesh&&(d.getMatrixAt(0,v),g.multiply(v));for(let e of m.ranges)e.world.copy(e.box).applyMatrix4(g),e.epoch=-1}}if(!p.intersectsBox(m.box)||e===n&&C(m,m.box,m.onTrain))return;if(m.instanceBounds&&d.count===2){let[i,a]=m.instanceBounds,o=t=>!p.intersectsBox(t.world)||e===n&&C(t,t.world,m.onTrain);if(o(a)){if(o(i))return;d.count=1;try{return w.call(this,e,t,r,u,d,f)}finally{d.count=2}}}if(m.ranges&&!f&&r.drawRange.start===0&&r.drawRange.count===1/0&&!u.wireframe){let i=r.index,c;e===n?c=a:m.fixedCaster&&u.isMeshDepthMaterial&&!d.customDepthMaterial?c=o.get(e):m.fixedCaster&&(c=s.get(e));let l=c?.get(d,r,u,e);l&&r.setIndex(l.index);let h=e=>l?l.offsets[Math.ceil(e/Eo)]:e,g=-1,_=0,v=0;try{for(let i of m.ranges)!p.intersectsBox(i.world)||e===n&&C(i,i.world,m.onTrain)||(g<0?g=i.start:!u.transparent&&v<3&&i.start-_>=12288&&(r.setDrawRange(h(g),h(_)-h(g)),w.call(this,e,t,r,u,d,f),v++,g=i.start),_=i.end);return g<0?void 0:(r.setDrawRange(h(g),h(_)-h(g)),w.call(this,e,t,r,u,d,f))}finally{l&&r.setIndex(i),r.setDrawRange(0,1/0)}}}return w.call(this,e,t,r,u,d,f)}}function Bo(){return{torchOrigin:{value:new q},torchAxis:{value:new q(0,0,-1)},torchRange:{value:0},torchPower:{value:0}}}var Vo=`
  uniform vec3 torchOrigin, torchAxis;
  uniform float torchRange, torchPower;
  float torchAt(vec3 p) {
    if (torchPower < .002) return 0.;
    vec3 delta = p - torchOrigin;
    float z = dot(delta, torchAxis);
    vec3 offset = delta - torchAxis * z;
    float width = .022 + .088 * max(0., z);
    float r2 = dot(offset, offset) / (width * width);
    float profile = .72 * exp(-1.25*r2) + .28 * exp(-3.6*r2);
    return torchPower * profile * smoothstep(.01,.07,z) *
      (1. - smoothstep(torchRange+.025,torchRange+.16,z)) / (1.+.22*z*z);
  }`;function Ho(e,t,n=Bo()){let r=document.createElement(`div`);r.id=`room-aim`;let i=document.createElement(`i`);i.setAttribute(`aria-hidden`,`true`);let a=document.createElement(`button`);a.type=`button`,a.tabIndex=0,r.append(i,a),e.after(r);let o=``,s=0,c=0,l=0,u,d=new q;function f(){o=``,r.hidden=!0,a.onclick=null,l=0,e.classList.remove(`aiming`)}return f(),{clear:f,show(t,n,i,d,p){r.hidden=!1,r.style.left=t+`px`,r.style.top=n+`px`,(i!==o||Math.hypot(t-s,n-c)>48)&&(s=t,c=n),o=i,a.style.left=Math.min(innerWidth-Math.max(116,i.length*6.8+14),s+4)+`px`,a.style.top=Math.max(0,Math.min(innerHeight-30,c-12))+`px`,a.textContent=i,a.onclick=()=>{f(),p?.()},r.dataset.active=String(!!i),e.classList.add(`aiming`),u=d?.point,l=+!!u},update(e){if(u&&l){d.set(.028,-.025,0).applyQuaternion(t.quaternion),n.torchOrigin.value.copy(t.position).add(d);let e=n.torchAxis.value.copy(u).sub(n.torchOrigin.value);n.torchRange.value=e.length(),e.normalize()}n.torchPower.value=X.damp(n.torchPower.value,l,19,e)}}}var Uo=Zt.width,Wo=Zt.height,Go=1/30,Ko=.024,qo=Math.ceil(Uo/Ko)+2,Jo=Math.ceil(Wo/Ko)+4,Yo=e=>e*e*e,Xo=class{constructor(e=71821){this.seed=e,this.heads=new Uint32Array(qo*Jo),this.tails=new Uint32Array(qo*Jo),this.reset()}reset(){this.rand=f(this.seed),this.drops=[],this.trails=[],this.arrivals=0,this.tick=0,this.time=void 0;for(let e=0;e<195;e++)this.add(!0);for(let e=0;e<75;e++)this.advance()}add(e){let t=this.rand,n=t()<.145,r=.012+t()*(Uo-.024),i=e?t()*Wo:n&&t()<.65?Wo-.003-t()*.09:t()*Wo,a=n?.0041+t()*.0025:.00125+t()*.0026;this.drops.push({x:r,y:i,r:a,threshold:.0037+.0028*t(),speed:n?.026+t()*.053:0,origin:r,phase:t()*6.28,weight:t(),active:!0,nextInCell:0,anchorX:r,anchorY:i})}pinnedAt(e,t){let n=null,r=.041**2;for(let i of this.drops){if(!i.active||i.speed>.02||i.r<.0024)continue;let a=(i.x-e)**2+(i.y-t)**2;a>=r||(n=i,r=a)}return n}release(e){e.speed=.12,e.origin=e.x-.0039*Math.sin(e.y*26+e.phase)-.0015*Math.sin(e.y*64+e.phase*3),e.anchorX=e.x,e.anchorY=e.y}advance(){for(this.tick++,this.arrivals+=Go*26;this.arrivals>=1;)this.arrivals--,this.add(!1);let{heads:e,tails:t,drops:n}=this;e.fill(0);for(let r=0;r<n.length;r++){let i=n[r];if(!i.active)continue;if(i.r>i.threshold||i.speed>.02){let e=Math.min(.45,.048+Math.max(0,i.r-.0037)*41);i.speed+=(e-i.speed)*.1,i.y-=i.speed*Go,i.x=i.origin+.0039*Math.sin(i.y*26+i.phase)+.0015*Math.sin(i.y*64+i.phase*3),i.anchorY-i.y>.018&&(this.trails.push({x:(i.x+i.anchorX)/2,y:(i.y+i.anchorY)/2,dx:i.anchorX-i.x,dy:i.anchorY-i.y,r:i.r*.43,birth:this.tick,life:55+Math.round(i.weight*68)}),i.anchorX=i.x,i.anchorY=i.y,i.r*=.993),i.r<.00235&&(i.speed=0,i.origin=i.x)}if(i.y<-.018||i.x<0||i.x>Uo){i.active=!1;continue}let a=1+Math.floor(i.x/Ko),o=2+Math.floor(i.y/Ko);for(let t=-1;t<=1;t++)for(let r=-1;r<=1;r++){let s=e[(o+t)*qo+a+r];for(;s;){let e=n[s-1];if(s=e.nextInCell,!e.active)continue;let t=i.x-e.x,r=i.y-e.y;if(t*t+r*r>(i.r+e.r)**2)continue;let a=Yo(i.r),o=Yo(e.r),c=o/(a+o);i.x-=t*c,i.y-=r*c,i.origin=i.x-.0039*Math.sin(i.y*26+i.phase)-.0015*Math.sin(i.y*64+i.phase*3),i.speed=Math.max(i.speed,e.speed),i.r=Math.cbrt(a+o),e.active=!1}}let s=o*qo+a;i.nextInCell=0,e[s]?n[t[s]-1].nextInCell=r+1:e[s]=r+1,t[s]=r+1}if(this.drops=this.drops.filter(e=>e.active),this.trails=this.trails.filter(e=>this.tick-e.birth<e.life),this.drops.length>440){let e=this.drops.findIndex(e=>e.speed===0&&e.r<.0031);e!==-1&&this.drops.splice(e,1)}}update(e){let t=Math.floor(e/Go);if(this.time===void 0||t<this.time||t-this.time>75){this.time!==void 0&&this.reset();let e=Math.abs(t)%75;for(let t=0;t<e;t++)this.advance()}else{if(t===this.time)return!1;for(let e=this.time;e<t;e++)this.advance()}return this.time=t,!0}};function Zo(e){let t=new Xo,n=tn(Uo,Wo),r=new ze(1536,864,{type:Ft,depthBuffer:!1});r.texture.name=`Sliding beads and capillary trails`;let i=4096,a=new xe,o=new _e(1,1);a.index=o.index,a.setAttribute(`position`,o.attributes.position);let s=new ve(new Float32Array(i*4),4).setUsage(W),c=new ve(new Float32Array(i*4),4).setUsage(W);a.setAttribute(`waterShape`,s),a.setAttribute(`wetState`,c);let l=new Ot({transparent:!0,depthTest:!1,depthWrite:!1,blending:5,blendSrc:201,blendDst:201,blendEquation:100,vertexShader:`attribute vec4 waterShape,wetState;varying vec2 local;varying vec4 wet;
      void main(){local=position.xy*2.;wet=wetState;
        vec2 offset=local*waterShape.zw;
        vec2 p=waterShape.xy+mat2(wet.y,-wet.x,wet.x,wet.y)*offset;
        gl_Position=vec4(2.*p/vec2(${Uo},${Wo})-1.,0.,1.);}`,fragmentShader:`varying vec2 local;varying vec4 wet;
    ${Yt}
      void main(){vec2 p=local;
        if(wet.z<0.){
          float bed=exp(-3.6*p.x*p.x)*(1.-smoothstep(.72,1.,abs(p.y)));
          vec2 slope=vec2(wet.y,-wet.x)*p.x*bed*.67;
          gl_FragColor=vec4(slope,bed*.045,bed)*wet.w;return;
        }
        // A moving drop is broad at its lower nose and tapers at its neck.
        vec3 cap=capProfile(p,wet,max(.015,fwidth(dot(p,p))));
        if(cap.b<=0.)discard;
        gl_FragColor=vec4(cap.rg*cap.b,cap.b,cap.b*.52);}`}),u=new O,d=new Z(a,l),f=new et;d.frustumCulled=!1,u.add(d);let p=new J;return{texture:r.texture,water:t,caps:n,update(o){if(!t.update(o))return;n.clear();let l=0;for(let e of t.drops){if(l>=i)break;let t=Math.min(1,e.speed*4.3),r=(e.weight-.5)*(.62-.38*t),a=e.r*(1-.14*t)*(.88+.22*e.weight),o=e.r*(1+.63*t),u=Math.sin(r),d=Math.cos(r);s.setXYZW(l,e.x,e.y,a,o),c.setXYZW(l,u,d,t,e.weight),n.add(l,e.x,e.y,a,o,u,d,t,e.weight),l++}for(let e of t.trails){if(l>=i)break;let n=Math.hypot(e.dx,e.dy),r=1-(t.tick-e.birth)/e.life;s.setXYZW(l,e.x,e.y,e.r*(.37+.63*r),n*.65),c.setXYZW(l++,e.dx/n,e.dy/n,-1,r*r)}n.upload(),a.instanceCount=l;for(let e of[s,c])e.clearUpdateRanges(),e.addUpdateRange(0,l*4),e.needsUpdate=!0;let d=e.getRenderTarget(),m=e.getClearAlpha();e.getClearColor(p);try{e.setRenderTarget(r),e.setClearColor(0,0),e.render(u,f)}finally{e.setClearColor(p,m),e.setRenderTarget(d)}}}}var Qo=22,$o=4;function es(e,t,n){let r=new ze(512,128,{type:Ft,generateMipmaps:!0,minFilter:Be});r.texture.name=`Passing train reflected through the workbench window`;let i=new Mt(-11,Qo/2,$o/2,-2,.01,8);i.position.set(1.68,2.42,0),i.lookAt(5,2.42,0),i.layers.set(3),n.traverse(e=>e.layers.enable(3)),e.traverse(e=>{e.isLight&&e.layers.enable(3)});let a=new J,o={value:0},s,c=-1/0;return{texture:r.texture,travel:o,update(){let l=n.position.z,u=l+ro[0]<Qo/2&&l+ro[1]>-11;if(u===s&&(!u||Math.abs(l-c)<.67)){o.value=u?l-c:0;return}let d=t.getRenderTarget(),f=e.background,p=t.getClearAlpha(),m=t.shadowMap.needsUpdate;t.getClearColor(a);try{t.shadowMap.needsUpdate=!1,e.background=null,t.setRenderTarget(r),t.setClearColor(0,0),t.clear(),u&&t.render(e,i)}finally{e.background=f,t.setClearColor(a,p),t.setRenderTarget(d),t.shadowMap.needsUpdate=m}o.value=0,s=u,c=l}}}var ts=`
uniform sampler2D reflectionTrain;
uniform float railTravel;
vec3 windowReflection(vec3 incoming,vec3 p,vec3 ray,float rough) {
  if(ray.x<.025 || p.x>=1.57 || rough>.61)return incoming;
  vec3 pane=p+ray*((1.58-p.x)/ray.x);
  vec2 margin=min(pane.yz-vec2(1.232,${Zt.z+.005}),vec2(2.55,${Zt.z+Zt.width})-pane.yz);
  float edge=min(margin.x,margin.y);
  if(edge<=0.)return incoming;
  float aperture=smoothstep(0.,.014+.20*rough,edge)
    *smoothstep(.013,.024+.09*rough,abs(pane.z-${Zt.meetingStileZ}));
  vec3 hit=p+ray*((3.65-p.x)/ray.x);
  vec2 uv=(hit.zy-vec2(railTravel,2.42))/vec2(${Qo}.,${$o}.)+.5;
  if(any(lessThanEqual(uv,vec2(0.))) || any(greaterThanEqual(uv,vec2(1.))))return incoming;
  vec4 coach=textureLod(reflectionTrain,uv,rough*7.8);
  float weight=aperture*(1.-smoothstep(.35,.61,rough));
  return incoming*(1.-coach.a*weight)+coach.rgb*weight;
}
`,ns=class e extends Z{constructor(t,n={}){super(t),this.isReflector=!0,this.type=`Reflector`,this.camera=new k;let r=this,i=n.color===void 0?new J(8355711):new J(n.color),a=n.textureWidth||512,o=n.textureHeight||512,s=n.clipBias||0,c=n.shader||e.ReflectorShader,l=n.multisample===void 0?4:n.multisample,u=new kt,d=new q,f=new q,p=new q,m=new nt,h=new q(0,0,-1),g=new we,_=new q,v=new q,y=new we,b=new nt,x=this.camera,S=new ze(a,o,{samples:l,type:Ft}),C=new Ot({name:c.name===void 0?`unspecified`:c.name,uniforms:E.clone(c.uniforms),fragmentShader:c.fragmentShader,vertexShader:c.vertexShader});C.uniforms.tDiffuse.value=S.texture,C.uniforms.color.value=i,C.uniforms.textureMatrix.value=b,this.material=C,this.onBeforeRender=function(e,t,n){if(f.setFromMatrixPosition(r.matrixWorld),p.setFromMatrixPosition(n.matrixWorld),m.extractRotation(r.matrixWorld),d.set(0,0,1),d.applyMatrix4(m),_.subVectors(f,p),_.dot(d)>0)return;_.reflect(d).negate(),_.add(f),m.extractRotation(n.matrixWorld),h.set(0,0,-1),h.applyMatrix4(m),h.add(p),v.subVectors(f,h),v.reflect(d).negate(),v.add(f),x.position.copy(_),x.up.set(0,1,0),x.up.applyMatrix4(m),x.up.reflect(d),x.lookAt(v),x.far=n.far,x.updateMatrixWorld(),x.projectionMatrix.copy(n.projectionMatrix),b.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),b.multiply(x.projectionMatrix),b.multiply(x.matrixWorldInverse),b.multiply(r.matrixWorld),u.setFromNormalAndCoplanarPoint(d,f),u.applyMatrix4(x.matrixWorldInverse),g.set(u.normal.x,u.normal.y,u.normal.z,u.constant);let i=x.projectionMatrix;y.x=(Math.sign(g.x)+i.elements[8])/i.elements[0],y.y=(Math.sign(g.y)+i.elements[9])/i.elements[5],y.z=-1,y.w=(1+i.elements[10])/i.elements[14],g.multiplyScalar(2/g.dot(y)),i.elements[2]=g.x,i.elements[6]=g.y,i.elements[10]=g.z+1-s,i.elements[14]=g.w,r.visible=!1;let a=e.getRenderTarget(),o=e.xr.enabled,c=e.shadowMap.autoUpdate;e.xr.enabled=!1,e.shadowMap.autoUpdate=!1,e.setRenderTarget(S),e.state.buffers.depth.setMask(!0),e.autoClear===!1&&e.clear(),e.render(t,x),e.xr.enabled=o,e.shadowMap.autoUpdate=c,e.setRenderTarget(a);let l=n.viewport;l!==void 0&&e.state.viewport(l),r.visible=!0},this.getRenderTarget=function(){return S},this.dispose=function(){S.dispose(),r.material.dispose()}}};ns.ReflectorShader={name:`ReflectorShader`,uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},vertexShader:`
		uniform mat4 textureMatrix;
		varying vec4 vUv;

		#include <common>
		#include <logdepthbuf_pars_vertex>

		void main() {

			vUv = textureMatrix * vec4( position, 1.0 );

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

			#include <logdepthbuf_vertex>

		}`,fragmentShader:`
		uniform vec3 color;
		uniform sampler2D tDiffuse;
		varying vec4 vUv;

		#include <logdepthbuf_pars_fragment>

		float blendOverlay( float base, float blend ) {

			return( base < 0.5 ? ( 2.0 * base * blend ) : ( 1.0 - 2.0 * ( 1.0 - base ) * ( 1.0 - blend ) ) );

		}

		vec3 blendOverlay( vec3 base, vec3 blend ) {

			return vec3( blendOverlay( base.r, blend.r ), blendOverlay( base.g, blend.g ), blendOverlay( base.b, blend.b ) );

		}

		void main() {

			#include <logdepthbuf_fragment>

			vec4 base = texture2DProj( tDiffuse, vUv );
			gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`};function rs(e){e.geometry.computeBoundingBox();let t=e.geometry.boundingBox.clone().expandByScalar(.001),n=new nt,r=new z;return i=>(n.multiplyMatrices(i.projectionMatrix,i.matrixWorldInverse).multiply(e.matrixWorld),r.setFromProjectionMatrix(n),r.intersectsBox(t))}function is(e,t,n,r,i,a,o){let s=new q,c=new se,l=new nt,u=t.getObjectByName(`Commuter train`),d=e.onBeforeRender,f=-1/0,p;e.onBeforeRender=function(t,m,h,...g){if(h!==n)return;let _=performance.now(),v=u?.position.z,y=h.userData?.reflectionRate??1,b=h.position.distanceToSquared(e.position)<r?i:a;_-f<b*y&&s.distanceToSquared(h.position)<.0016&&c.angleTo(h.quaternion)<.035&&l.equals(h.projectionMatrix)&&(v===void 0||Math.abs(v-p)<.65*y)||(!o||o(h))&&(d.call(this,t,m,h,...g),f=_,p=v,s.copy(h.position),c.copy(h.quaternion),l.copy(h.projectionMatrix))}}function as(e){let t=new nt,n=new we,r=e.geometry.attributes.position;return(i,a)=>{t.multiplyMatrices(i.projectionMatrix,i.matrixWorldInverse).multiply(e.matrixWorld);let o=1,s=1,c=0,l=0;for(let e=0;e<r.count;e++){if(n.set(r.getX(e),r.getY(e),r.getZ(e),1).applyMatrix4(t),n.w<=i.near){a.scissorTest=!1;return}let u=.5-.5*n.x/n.w-i.projectionMatrix.elements[8],d=.5+.5*n.y/n.w;o=Math.min(o,u),c=Math.max(c,u),s=Math.min(s,d),l=Math.max(l,d)}let u=X.clamp(Math.floor(o*a.width)-6,0,a.width),d=X.clamp(Math.floor(s*a.height)-6,0,a.height),f=X.clamp(Math.ceil(c*a.width)+6,0,a.width),p=X.clamp(Math.ceil(l*a.height)+6,0,a.height);a.scissor.set(u,d,f-u,p-d),a.scissorTest=!0}}function os(e,t,n){let r=e.geometry.attributes.position,i=new we;return(e,a)=>{let o=1/0,s=1/0,c=-1/0,l=-1/0;for(let t=0;t<r.count;t++){if(i.set(r.getX(t),r.getY(t),r.getZ(t),1).applyMatrix4(e),i.w<=.001){a.scissorTest=!1,a.scissor.set(0,0,a.width,a.height);return}let n=i.x/i.w,u=i.y/i.w;o=Math.min(o,n),c=Math.max(c,n),s=Math.min(s,u),l=Math.max(l,u)}let{width:u,height:d}=a,f=X.clamp(Math.floor((o-t)*u)-1,0,u-1),p=X.clamp(Math.floor((s-n)*d)-1,0,d-1),m=X.clamp(Math.ceil((c+t)*u)+1,1,u),h=X.clamp(Math.ceil((l+n)*d)+1,1,d);a.scissor.set(f,p,m-f,h-p),a.scissorTest=m-f<u||h-p<d}}function ss(e,t,n){let r=t.getRenderTarget(),i=new nt,a=new nt,o=e.onBeforeRender;e.onBeforeRender=function(e,s,c,l){if(o.call(this,e,s,c,l),l!==r||c!==t.camera)return;i.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse),n(i,r);let{x:u,y:d,z:f,w:p}=r.scissor;c.userData.reflectionCullProjection=null,r.scissorTest&&f&&p&&(a.set(r.width/f,0,0,(r.width-2*u-f)/f,0,r.height/p,0,(r.height-2*d-p)/p,0,0,1,0,0,0,0,1),c.userData.reflectionCullProjection=i.premultiply(a)),e.setRenderTarget(r)}}function cs(e,t){let n=new nt,r=new nt,i=new nt,a=e.onBeforeRender,o=e.onAfterRender,s;e.onBeforeRender=function(e,o,c,l){if(a.call(this,e,o,c,l),l!==t||!t.scissorTest)return;let{x:u,y:d,z:f,w:p}=t.scissor;f&&p&&(s=c,r.copy(c.projectionMatrix),i.copy(c.projectionMatrixInverse),n.set(t.width/f,0,0,(t.width-2*u-f)/f,0,t.height/p,0,(t.height-2*d-p)/p,0,0,1,0,0,0,0,1),c.projectionMatrix.premultiply(n),c.projectionMatrixInverse.copy(c.projectionMatrix).invert())},e.onAfterRender=function(e,t,n){n===s&&(n.projectionMatrix.copy(r),n.projectionMatrixInverse.copy(i),s=null),o.call(this,e,t,n)}}var ls=.65,us=138,ds=new qe(new q(.829,.878,-1.605),new q(1.575,.881,1.465));function fs(){let e=ds.getCenter(new q),t=ds.getSize(new q).multiplyScalar(.5),n=2**Math.ceil(Math.log2(us));function r(n,r,i,a){let o=i*(n[r]-a*n[3]),s=i*(n[r+4]-a*n[7]),c=i*(n[r+8]-a*n[11]),l=i*(n[r+12]-a*n[15]);return o*e.x+s*e.y+c*e.z+l+Math.abs(o)*t.x+Math.abs(s)*t.y+Math.abs(c)*t.z+.651*Math.hypot(o,s,c)<0}return(e,t)=>{let i=t.scissor;for(let a=0;a<2;a++){let o=(a===0?t.width:t.height)/n,s=o,c=0;for(let t=0;t<o;t++){let n=Math.max(-1,(2*t-1)/o-1),i=Math.min(1,(2*t+3)/o-1);!r(e.elements,a,1,n)&&!r(e.elements,a,-1,i)&&(s=Math.min(s,t),c=t+1)}i.setComponent(a,Math.min(s,c)*n),i.setComponent(a+2,Math.max(0,c-s)*n)}t.scissorTest=i.z!==t.width||i.w!==t.height}}function ps(e,t,n,r){let i=new ns(new _e(.724,3.04),{textureWidth:1024,textureHeight:1024,clipBias:.001,multisample:0});i.name=`Workbench reflected view`,i.rotation.x=-Math.PI/2,i.position.set(1.202,.88035,-.07),i.visible=!1,e.add(i),i.updateWorldMatrix(!0,!1);let a=i.getRenderTarget();a.texture.generateMipmaps=!0,a.texture.minFilter=Be,ss(e,i,fs());let o=[];e.traverse(e=>{e.material===r&&o.push(e)});let s=new nt,c=new nt().copy(i.matrixWorld).invert();r.userData.benchView={benchImage:{value:a.texture},benchProjection:{value:s},benchEye:{value:t.position}};let l=i.onBeforeRender;i.onBeforeRender=function(e,t,n){let r=e.shadowMap.needsUpdate,u=o.filter(e=>e.visible);for(let e of u)e.visible=!1;try{e.shadowMap.needsUpdate=!1,a.scissorTest=!1,l.call(i,e,t,n),s.multiplyMatrices(i.material.uniforms.textureMatrix.value,c)}finally{i.visible=!1,e.shadowMap.needsUpdate=r;for(let e of u)e.visible=!0}},is(i,e,t,1.5,80,180);let u=new z,d=new nt;return()=>{t.position.y<=i.position.y||(t.updateWorldMatrix(!0,!1),d.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),u.setFromProjectionMatrix(d),u.intersectsBox(ds)&&i.onBeforeRender(n,e,t))}}var ms=`
uniform sampler2D benchImage;
uniform mat4 benchProjection;
uniform vec3 benchEye;
vec3 enamelReflection(vec3 surroundings,vec3 p,vec3 ray,float roughness){
  if(p.y<.878 || distance(cameraPosition,benchEye)>.008 || cameraPosition.y<=.88 || ray.y<.012)return surroundings;
  // Protect the rolled edges and the backs of panels. The probe describes
  // incident radiance where the planar capture cannot see.
  vec2 border=min(p.xz-vec2(.829,-1.605),vec2(1.575,1.465)-p.xz);
  float coverage=smoothstep(.002,.014,min(border.x,border.y));
  vec3 n=vec3(0.,1.,0.);
  vec3 ideal=reflect(normalize(p-cameraPosition),n);
  vec4 base=benchProjection*vec4(p,1.);
  vec4 offset=benchProjection*vec4(p+mix(ideal,ray,.60)*${ls},1.);
  if(base.w<=0. || offset.w<=0.) return surroundings;
  // Correct the registered reflection for the local surface normal. Rough
  // lacquer integrates a wider footprint over the reflected instrument.
  vec2 uv=offset.xy/offset.w;
  vec2 edge=min(uv,1.-uv);
  coverage*=smoothstep(.002,.025,min(edge.x,edge.y));
  float mip=log2(max(1.,roughness*roughness*${us}.0));
  vec3 radiance=textureLod(benchImage,clamp(uv,0.,1.),mip).rgb;
  return mix(surroundings,radiance,coverage);
}
`,hs=[{name:`Last Train to Kanda`,file:`last-train-to-kanda`},{name:`Rain on the Margin`,file:`rain-on-the-margin`},{name:`The Clockmaker’s Ferry`,file:`the-clockmakers-ferry`}],gs=6,_s=1800;function vs(e,t,n){let r=e.createGain();r.gain.value=.17,r.connect(t);let i=0,a=!1,o=!1,s,c=0,l=``,u=!1;function d(){let t=new Audio;t.preload=`none`,t.crossOrigin=`anonymous`,e.createMediaElementSource(t).connect(r);let n={media:t,index:-1,ready:null,played:!1};return t.ontimeupdate=()=>{n===f&&a&&!o&&!t.paused&&t.currentTime>0&&t.duration-t.currentTime<=gs&&g()},t.onended=()=>{n===f&&t.ended&&a&&!o&&(o=!0,_())},t.onerror=()=>{n===f&&a&&t.error&&v(!1)},n}let f=d(),p=d();function m(e){e.index=-1,e.ready=null,e.media.hasAttribute(`src`)&&(e.media.pause(),e.media.removeAttribute(`src`),e.media.preload=`none`,e.media.load())}function h(e,t,n){if(e.index===t&&e.ready&&!e.media.error)return e.ready;m(e),e.index=t;let r=Vt(`./sound/`+hs[t].file+`.mp3`).then(t=>{e.ready===r&&(e.media.preload=n,e.media.src=t)}).catch(t=>{throw e.ready===r&&(e.ready=null),t});return e.ready=r,r}function g(){let e=(i+1)%hs.length;p.index===e||globalThis.navigator?.connection?.saveData||h(p,e,`metadata`).catch(()=>{})}function _(){clearTimeout(s),g(),s=setTimeout(()=>b((i+1)%hs.length),_s)}function v(e){u=e,l=e?`Tap to resume the radio.`:`Reception failed. Select a track to retry.`,n()}async function y(){let e=++c,t=f;try{if(await h(t,i,`auto`),e!==c||!a)return;await t.media.play(),t.played=!0}catch(n){if(e!==c||!a)return;if(n.name===`NotAllowedError`&&!t.played&&p.played)return[f,p]=[p,f],m(p),y();v(n.name===`NotAllowedError`)}}function b(e){if(hs[e]&&(clearTimeout(s),o=!1,p.index===e&&!p.media.error?([f,p]=[p,f],m(p)):(m(p),m(f)),i=e,l=``,u=!1,n(),a))return y()}return{get index(){return i},get problem(){return l},gain:r,select:b,power(e){if(e!==a){if(a=e,e){if(f.media.ended&&(o=!0),o)_();else return y()}else++c,clearTimeout(s),f.media.pause(),f.media.hasAttribute(`src`)||m(f),m(p)}},retryBlocked(){if(u&&a)return u=!1,l=``,n(),y()}}}function ys(e){let t=((e-11.1)%7.8+7.8)%7.8,n=(e,n)=>X.smoothstep(t,e,n),r=n(1.55,2.4)*(1-n(4.96,5.79)),i=Math.sin(Math.PI*r),a=(e,n)=>Math.exp(-(((t-e)/n)**2));return{english:r,fault:i,power:1-.115*a(1.86,.049)-.078*a(2.14,.071)-.115*a(5.34,.063)-.035*a(6.71,.078)}}var bs=[`KEEP ON`,`KEEPING ON`];function xs(e){return+(X.euclideanModulo((e-11.1)/7.8,1)>=.47)}var Ss=bs.length,Cs=Ss+1,ws=Ss+2,Ts=ws+1;function Es(e,t,n=Date.now()){let r=(e-11.1)/7.8,i=X.euclideanModulo(Math.floor(r),4);return n>=t||i%2==1?xs(e):r-Math.floor(r)>=.46?Cs:i===0?Ss:ws}function Ds(e,t){let n=(e,t,n,r)=>{e.fillStyle=`#000`,e.fillRect(0,0,t,n),e.fillStyle=`#fff`,e.font=`bold 188px "Helvetica Neue",Helvetica,sans-serif`,e.textBaseline=`alphabetic`;let i=[...r].reduce((t,n)=>t+e.measureText(n).width+8,0)-8;e.save(),e.translate(t*.103,0),e.scale(t*.794/i,1);let a=0;for(let t of r)e.fillText(t,a,219),a+=e.measureText(t).width+8;e.restore()},r=c(1536,300*Ts,e=>{bs.forEach((t,r)=>{e.save(),e.translate(0,r*300),n(e,1536,300,t),e.restore()})}),i=0;va(e=>{if(!e){i=0;return}let{ts:t,temperature:a,aqi:o,condition:s}=e,c=r.image.getContext(`2d`),l=`TOKYO  `+a+`°C`,u=s&&s.length<=18?s.toUpperCase():l;for(let[e,t]of[l,`TOKYO  AQI `+o,u].entries())c.save(),c.translate(0,(Ss+e)*300),n(c,1536,300,t),c.restore();r.needsUpdate=!0,i=Date.parse(t)+_a});let a=c(1536,300,(e,t,r)=>n(e,t,r,`GREEN`)),o={value:0},s={value:0},l=new we(0,0,0,1),u=new Re({map:e});return v(u,t,{repeat:[1.34,.27]}),u.name=`Bilingual neon matrix`,u.userData.display=l,u.onBeforeRender=()=>{o.value=Es(l.x,i)},u.userData.decoded=s,u.userData.roomAction=`signal`,u.onBeforeCompile=e=>{Object.assign(e.uniforms,{matrixPhase:{value:l},caption:o,decoded:s,greenPlate:{value:a},englishPlate:{value:r},glassWear:{value:t}}),e.fragmentShader=`uniform vec4 matrixPhase;uniform float decoded,caption;uniform sampler2D greenPlate,englishPlate,glassWear;
float matrixHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      vec2 englishUv(vec2 uv){return vec2(uv.x, (${Ts-1}.-caption+uv.y)/${Ts}.);}
      float matrixWord(sampler2D original,vec2 uv,float mixAmount){
        float jp=texture2D(original,uv).r;
        float en=texture2D(englishPlate,englishUv(uv)).r;
        return decoded>.5 ? texture2D(greenPlate,uv).r : mix(jp,en*.84,mixAmount);
      }
      // The smoked cover spreads light from the active lettering into its
      // dark surround. Filter at a physical fraction of the plate width.
      float coverScatter(sampler2D plate,vec2 uv,float rows){
        float lod=log2(float(textureSize(plate,0).x)*.024);
        vec2 radius=vec2(.009,.047/rows);
        float a=textureLod(plate,uv+radius,lod).r+textureLod(plate,uv-radius,lod).r;
        float b=textureLod(plate,uv+vec2(radius.x,-radius.y),lod).r+
                textureLod(plate,uv+vec2(-radius.x,radius.y),lod).r;
        return .25*(a+b);
      }\n`+e.fragmentShader,e.fragmentShader=e.fragmentShader.replace(`#include <map_fragment>`,`vec2 pos=vMapUv;
        vec4 gr=texture2D(glassWear,pos*vec2(1.34,.27));
        vec2 rim=min(pos,1.-pos);
        float inside=smoothstep(.015,.055,rim.x)*smoothstep(.015,.060,rim.y);
        float frameTick=floor(matrixPhase.x*21.),row=floor(pos.y*17.);
        float dice=matrixHash(vec2(row,frameTick));
        float tear=matrixPhase.z*smoothstep(.53,.9,dice);
        vec2 shift=vec2(tear*(matrixHash(vec2(row+9.,frameTick))-.5)*.137,0.);
        float block=matrixHash(vec2(floor(pos.x*10.),floor(pos.y*6.)));
        float swap=smoothstep(.00,.22,matrixPhase.y-(.43*block+.30*(1.-pos.x)));
        float central=matrixWord(map,pos+shift,swap);
        float split=matrixPhase.z*(.0026+.008*tear);
        float red=matrixWord(map,pos+shift+vec2(split,0.),swap);
        float cyan=matrixWord(map,pos+shift-vec2(split,0.),swap);
        vec2 cells=pos*vec2(278.,43.),cell=fract(cells)-.5;
        float footprint=max(fwidth(cells.x),fwidth(cells.y));
        float dots=1.-smoothstep(.29,.48,length(cell*vec2(1.,.91)));
        dots=mix(dots,.66,smoothstep(.29,1.24,footprint));
        float textureGain=.76+.28*gr.a;
        float rowDim=1.-.28*tear*step(.55,fract(pos.y*43.));
        vec3 glow=central*mix(vec3(1.,.435,.158),vec3(.24,1.,.56),decoded)*(.56+.76*dots)*textureGain*rowDim;
        float halo=decoded>.5 ? coverScatter(greenPlate,pos+shift,1.) :
          mix(coverScatter(map,pos+shift,1.),coverScatter(englishPlate,englishUv(pos+shift),${Ts}.)*.84,swap);
        glow+=inside*halo*mix(vec3(.29,.060,.012),vec3(.025,.16,.055),decoded);
        glow+=max(0.,cyan-central)*vec3(.035,.79,1.)+max(0.,red-central)*vec3(1.,.085,.092);
        float echo=matrixWord(map,pos+shift+vec2(.020,-.009),1.-swap);
        glow+=vec3(.033,.21,.23)*echo*tear;
        vec3 glass=vec3(.006,.010,.009)*(.8+.3*gr.a);
        diffuseColor.rgb=glass+inside*glow*vec3(2.45,2.22,1.92)*matrixPhase.w;`)},u}var Os=[`window-water`,`wheel-joints`,`bench-rattle`,`ballast-contact`];[...Os];function ks(e,t){let{strength:n,heave:r}=So(e,t);return[.17*(1-.25*n),.25,.42*n,.16*n*(.72+.28*Math.abs(r))]}function As(e,t){let n,r,i,a,o,s,c,l=!0,u=0,d=0,f=-56,p=!1,m=[],h=[];function g(){e.setAttribute(`aria-pressed`,String(l)),e.textContent=l?`Mute sound`:`Enable sound`}let _,v=new Set;function y(){for(let e of v)e()}async function b(e){let t=`./sound/`+e+`.mp3`,r=await fetch(await Vt(t));if(!r.ok)throw Error(`Could not load `+e);return n.decodeAudioData(await r.arrayBuffer())}function x(){return s||=b(`key-contact`).then(e=>(a=e,e)).catch(e=>{throw s=void 0,e}),s}async function S(){i=await Promise.all(Os.map(b))}function C(e,t,a,o=i[e-1]){let s=n.createBufferSource(),c=n.createStereoPanner();return s.buffer=o,s.loop=t,c.pan.value=[0,.21,.37,-.13,-.27,0][e],s.connect(a),a.connect(c),c.connect(r),s.onended=()=>{s.disconnect(),a.disconnect(),c.disconnect()},s}function w(){if(a)return a;if(!o){let e=n.sampleRate;o=n.createBuffer(1,Math.ceil(.053*e),e);let t=o.getChannelData(0),r=0;for(let n=0;n<t.length;n++){let i=n/e,a=Math.random()-.5;t[n]=(1-Math.exp(-i*4800))*(.46*(a-r)*Math.exp(-i*690)+.36*Math.sin(i*2*Math.PI*590)*Math.exp(-i*210)),r=a}}return o}function T(e){let t=e===`Enter`,r=e===` `||e===`Backspace`,i=n.createGain();i.gain.value=t?.45:r?.34:.28;let a=C(5,!1,i,w());a.playbackRate.value=(t?.72:r?.84:1.02)+Math.random()*.13,a.start()}function E(){for(let e of h)e.gain.setTargetAtTime(0,n.currentTime,.009);for(let e of m.splice(0))try{e.stop(n.currentTime+.05)}catch{}h.length=0}function D(){n||(n=new AudioContext,r=n.createGain(),r.gain.value=0,r.connect(n.destination),_=vs(n,r,y))}async function O(i){if(!l)_?.power(!1),n&&r.gain.setTargetAtTime(0,n.currentTime,.02),E();else try{if(D(),_.power(t.visible()),x().catch(()=>{}),t.visible()?await n.resume():await n.suspend(),i!==u||!l||(r.gain.setTargetAtTime(1,n.currentTime,.025),c||=S().catch(e=>{throw c=void 0,e}),await c,i!==u||!l))return;let e=ks(d,f);for(let t=1;t<4;t++){let r=n.createGain();r.gain.value=0,r.gain.setTargetAtTime(e[t],n.currentTime,.1),h.push(r);let i=C(t,!0,r);i.start(0,(d%i.buffer.duration+i.buffer.duration)%i.buffer.duration),m.push(i)}}catch{i===u&&(l=!1,g(),e.textContent=`Retry sound`,_?.power(!1),E())}}function k(){return l=!l,g(),O(++u)}async function A(e){if(!Number.isInteger(e)||!hs[e])return;let t=!l||!n;D();let r=_.select(e);t?(l=!0,g(),await O(++u)):await r}function j(e){e.target?.closest?.(`#sound, [data-radio-track]`)||e.code===`KeyM`||(l&&!n&&t.visible()&&O(++u),l&&n&&t.visible()&&_.retryBlocked(),l&&n&&n.state!==`running`&&t.visible()&&n.resume().catch(()=>{}))}return g(),t.subscribe(()=>{n&&l&&(_.power(t.visible()),t.visible()?n.resume().catch(()=>{}):n.suspend().catch(()=>{}))}),{enableInput(){for(let e of[`pointerdown`,`pointerup`,`keydown`,`click`])window.addEventListener(e,j,{capture:!0,passive:!0});e.addEventListener(`click`,k),window.addEventListener(`keydown`,t=>{t.defaultPrevented||t.target?.matches?.(`input, textarea, [contenteditable=true]`)||t.code!==`KeyM`||t.repeat||t.metaKey||t.ctrlKey||(t.preventDefault(),e.click())})},keypress(e){if(!l||!n||!t.visible())return;if(n.state===`running`)return T(e);let r=performance.now(),i=u;n.resume().then(()=>{u===i&&l&&t.visible()&&performance.now()-r<180&&T(e)}).catch(()=>{})},knock(){if(!l||!i||n?.state!==`running`)return;let e=n.createGain();e.gain.value=.2;let t=C(3,!1,e);t.playbackRate.value=.77,t.start(0,.08,.19)},select:A,get station(){return _?.index??0},get radioProblem(){return _?.problem||``},onRadioChange(e){v.add(e)},update(e,t){d=e,f=t;let r=ys(d).fault>.78;if(l&&h.length&&n.state===`running`){let e=ks(d,f);if(_.gain.gain.setTargetAtTime(e[0],n.currentTime,.085),h.forEach((t,r)=>t.gain.setTargetAtTime(e[r+1],n.currentTime,.085)),r&&!p){let e=n.createGain();e.gain.value=.15,C(4,!1,e).start()}}p=r}}}function js(e,t,n){let r={uniforms:{tDiffuse:{value:null},color:{value:new J},textureMatrix:{value:new nt},roughnessScan:{value:null},stoneNormal:{value:null},clock:{value:0}},vertexShader:`uniform mat4 textureMatrix;varying vec4 mirrored;varying vec3 world;
      void main(){mirrored=textureMatrix*vec4(position,1.);world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D tDiffuse,roughnessScan,stoneNormal;uniform mat4 textureMatrix;uniform float clock;varying vec4 mirrored;varying vec3 world;
      float hash(vec2 p){return fract(sin(dot(p,vec2(27.713,81.917)))*4381.17);}
      // An expanding capillary ring tips the mirror normal in metres. A
      // neighbouring impact can cross a tile boundary without cutting off its wave.
      vec2 surfaceSlope(vec2 st,float t){
        const float pitch=.104;
        vec2 base=floor(st/pitch),slope=vec2(0.);
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          vec2 id=base+vec2(float(i),float(j));
          float seed=hash(id+31.7),period=.51+.82*seed;
          vec2 point=(id+.16+.68*vec2(hash(id+7.1),hash(id.yx+54.)))*pitch;
          vec2 delta=st-point;float r=length(delta);
          float age=mod(t+5.*hash(id.yx+9.3),period);
          if(age>.38)continue;
          float offset=r-age*.34;
          float wave=exp(-offset*offset/.000053)*sin(offset*391.);
          slope+=delta/max(.0006,r)*wave*(.078+.14*seed)*(1.-smoothstep(.035,.099,r));
        }
        return slope;
      }
      float hatchReflection(vec3 ray){
        if(ray.y<.015)return 0.;
        vec2 p=world.xz+ray.xz*(.458-world.y)/ray.y;
        vec2 margin=vec2(.237,.037)-abs(p-vec2(.17,3.4));
        return smoothstep(-.023,.013,margin.x)*smoothstep(-.032,.012,margin.y);
      }
      void main(){
        vec2 st=world.xz;float pits=texture2D(roughnessScan,st*.84).g;
        float puddle=smoothstep(.27,.70,pits+.14*sin(st.x*4.+sin(st.y*2.)));
        float grain=texture2D(roughnessScan,st*vec2(4.5,1.7)).g-.5;
        float runnel=texture2D(roughnessScan,st*vec2(2.7,.56)+.21).g;
        // Shallow puddles expose the tops of protruding aggregate. Real
        // scanned normals on those shoulders split the long lamp reflection.
        vec2 rock=texture2D(stoneNormal,st*2.7).rg*2.-1.;
        float shoulder=smoothstep(.19,.55,length(rock));
        float pool=smoothstep(.24,.72,.48+.21*sin(st.x*6.1+sin(st.y*3.9))
                              +.16*sin(st.y*8.2-st.x*5.1)+.34*(runnel-.5));
        puddle=clamp(.16+.78*pool+.22*puddle-.40*shoulder,0.,1.);
        vec2 slope=surfaceSlope(st,clock)*(.42+.58*pool)+rock*(.055+.30*(1.-pool));
        vec3 eye=normalize(cameraPosition-world);
        vec3 n=normalize(vec3(-slope.x+.021*grain,1.,-slope.y-.032*(runnel-.5)));
        vec3 ray=reflect(-eye,n);
        float travel=clamp((3.4-world.z)/max(.12,ray.z),.18,3.4);
        vec3 hit=world+ray*travel;
        vec4 projected=textureMatrix*vec4(hit.x-.11,2.98-hit.z,hit.y+.009,1.);
        vec2 uv=clamp(projected.xy/max(.001,projected.w),.001,.999);
        vec3 col=texture2D(tDiffuse,uv).rgb*.54;
        col+=(texture2D(tDiffuse,uv+vec2(.0018,.0025)).rgb+texture2D(tDiffuse,uv-vec2(.0018,.0025)).rgb)*.23;
        col=max(col,vec3(.38,1.29,1.55)*hatchReflection(ray));
        float grazing=pow(1.-max(.0,dot(eye,n)),1.65);
        gl_FragColor=vec4(col*vec3(.72,.92,.98),puddle*(.29+.70*grazing));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`},i=new ns(new _e(3.9,2.78),{textureWidth:640,textureHeight:640,clipBias:.001,multisample:0,shader:r});return i.layers.set(1),i.rotation.x=-Math.PI*.5,i.position.set(.11,-.009,2.98),i.material.transparent=!0,i.material.depthWrite=!1,i.material.uniforms.roughnessScan.value=t.roughnessMap,i.material.uniforms.stoneNormal.value=t.normalMap,is(i,e,n,2.5,85,205,rs(i)),e.add(i),e=>{i.material.uniforms.clock.value=e}}function Ms(e,t,n){let r={uniforms:{tDiffuse:{value:null},color:{value:new J},textureMatrix:{value:new nt},stone:{value:null}},vertexShader:`uniform mat4 textureMatrix;varying vec4 mirrorPoint;varying vec3 world;
      void main(){mirrorPoint=textureMatrix*vec4(position,1.);world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,fragmentShader:`uniform sampler2D tDiffuse,stone;varying vec4 mirrorPoint;varying vec3 world;
      void main(){
        float row=round((world.z-7.18)/.39);
        if(row<0.||row>25.)discard;
        float centre=.83+.30*sin(row*.39*.39),u=world.x-centre;
        if(abs(u)>.704)discard;
        vec2 tile=fract(vec2((u+.708)/.354,(world.z-7.18)/.39+.5));
        vec2 joint=min(tile,1.-tile);float stoneFace=smoothstep(.008,.043,min(joint.x,joint.y));
        float pits=texture2D(stone,world.xz*vec2(.73,.63)).r;
        float ripple=texture2D(stone,world.xz*vec2(2.8,1.3)).g-.5;
        vec2 uv=mirrorPoint.xy/mirrorPoint.w;
        uv+=vec2(ripple*.0025,(pits-.5)*.007);
        vec3 reflected=texture2D(tDiffuse,uv).rgb*.22;
        for(int j=0;j<8;j++){
          float a=float(j)*2.39996,t=sqrt((float(j)+.5)/8.);
          vec2 blur=vec2(.0038,.018)*(.55+pits)*vec2(cos(a),sin(a))*t;
          reflected+=texture2D(tDiffuse,uv+blur).rgb*.0975;
        }
        float fresnel=pow(1.-abs(dot(normalize(cameraPosition-world),normalize(vec3(0.,1.,-.018)))),2.);
        float film=(.32+.68*stoneFace)*(.58+.38*smoothstep(.16,.78,pits));
        gl_FragColor=vec4(reflected,film*(.17+.75*fresnel));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`},i=new ns(new _e(2.28,10.16),{textureWidth:384,textureHeight:256,multisample:0,clipBias:15e-5,shader:r});i.name=`Rain on the slate lane`,i.position.set(.83,1.15075,12.055),i.rotation.x=-Math.PI/2-Math.atan(.018),Ps(e,t,i,n,.008,.032)}function Ns(e,t,n){let r={uniforms:{tDiffuse:{value:null},color:{value:new J},textureMatrix:{value:new nt},stone:{value:null},rainTime:{value:0}},vertexShader:`uniform mat4 textureMatrix;varying vec4 projected;varying vec3 wp;
      void main(){projected=textureMatrix*vec4(position,1.);wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fragmentShader:`uniform sampler2D tDiffuse,stone;uniform float rainTime;varying vec4 projected;varying vec3 wp;
      float stoneHash(vec2 p){return fract(sin(dot(p,vec2(29.71,85.27)))*4327.73);}
      float basin(vec2 uv){vec2 id=floor(uv),f=fract(uv);f=f*f*(3.-2.*f);
        return mix(mix(stoneHash(id),stoneHash(id+vec2(1,0)),f.x),
                   mix(stoneHash(id+vec2(0,1)),stoneHash(id+vec2(1,1)),f.x),f.y);}
      void main(){
        float row=round((wp.x-7.83)/.99);
        vec2 slab=vec2(wp.x-7.83-row*.99,wp.z+4.95-row*.025);
        vec2 edge=vec2(.4895,.915)-abs(slab);
        if(row<0.||row>7.||min(edge.x,edge.y)<.003)discard;
        // The slabs dish slightly in different places. Water collects in
        // isolated hollows and beside the joints while the high stone dries.
        vec2 uv=wp.xz*vec2(.85,1.42);
        vec2 scan=texture2D(stone,wp.xz*.97).gr;
        float relief=.58*basin(uv+vec2(2.6,.71))+.25*basin(2.78*uv+.72)+.12*basin(8.4*uv)+.05*scan.x;
        float drainage=.09*(1.-smoothstep(.009,.067,min(edge.x,edge.y)));
        float grains=texture2D(stone,wp.xz*3.7).g-.5;
        float film=smoothstep(.405,.563,relief+drainage+.095*grains);
        film*=.77+.23*smoothstep(.12,.81,scan.x);
        float margin=.012+.056*basin(wp.xz*6.4)+.022*grains;
        film*=smoothstep(.002,margin,min(edge.x,edge.y));
        film*=smoothstep(.0,.17+.28*basin(wp.xz*3.2),edge.y);
        if(film<.015) discard;
        // Resolve the reflected door stiles and lamp casings in the centre
        // of each puddle. Only its shallow, aggregate-lined rim distorts them.
        vec2 facets=vec2(basin(wp.xz*21.4)-.5,basin(wp.zx*27.5+.61)-.5);
        // The awning drips along its outer edge. Only water deep enough to
        // cover the aggregate carries rings across the reflected shutters.
        vec2 cell=wp.xz*vec2(2.3,3.6),id=floor(cell);
        float seed=stoneHash(id+1.32);
        vec2 centre=.31+.39*vec2(seed,stoneHash(id+3.81));
        vec2 wave=(fract(cell)-centre)/vec2(2.3,3.6);
        float r=length(wave),age=fract(rainTime*(.57+.26*seed)+seed);
        float front=r-age*.163;
        float envelope=(1.-smoothstep(.105,.163,r))*exp(-abs(front)*69.)*(1.-age);
        float receivingDrops=smoothstep(.28,.68,film)*smoothstep(-.16,.31,slab.y);
        vec2 slopes=wave/max(.004,r)*cos(front*374.)*envelope*receivingDrops;
        vec2 uvMirror=projected.xy/projected.w+facets*mix(.0045,.00055,film)+slopes*vec2(.0031,.0064);
        vec2 spread=vec2(.0014,.0033)*mix(1.5,.23,film);
        vec3 image=texture2D(tDiffuse,uvMirror).rgb*.52;
        image+=.12*(texture2D(tDiffuse,uvMirror+spread).rgb+texture2D(tDiffuse,uvMirror-spread).rgb+
                     texture2D(tDiffuse,uvMirror+vec2(spread.x,-spread.y)).rgb+
                     texture2D(tDiffuse,uvMirror+vec2(-spread.x,spread.y)).rgb);
        float fresnel=pow(1.-abs(normalize(cameraPosition-wp).y),1.25);
        gl_FragColor=vec4(image*vec3(.96,.985,1.),film*(.40+.58*fresnel));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`},i=new ns(new _e(7.94,2.05),{shader:r,textureWidth:448,textureHeight:320,multisample:0,clipBias:12e-5});return i.name=`Rainwater along the radio alley joints`,i.position.set(11.295,1.4744,-4.8625),i.rotation.x=-Math.PI/2,e.getObjectByName(`Chidori counter service`).traverse(e=>e.layers.enable(2)),e.getObjectByName(`星野ラジオ · repair counter`).traverse(e=>e.layers.enable(2)),Ps(e,t,i,n,.008,.014),e=>{i.material.uniforms.rainTime.value=e}}function Ps(e,t,n,r,i,a){let o=os(n,i,a);ss(e,n,(e,t)=>{o(n.material.uniforms.textureMatrix.value,t)}),n.layers.set(1),n.camera.layers.set(2),n.material.uniforms.stone.value=r,n.material.transparent=!0,n.material.depthWrite=!1,e.getObjectByName(`Kanda rail district`).traverse(e=>e.layers.enable(2)),e.getObjectByName(`Railway rain sky`).layers.enable(2);let s=n.onBeforeRender,c=rs(n),l=new q(1/0,0,0),u=new se,d=-1/0;n.onBeforeRender=function(e,n,r,...i){if(r!==t)return;let a=performance.now(),o=l.distanceToSquared(r.position),f=u.angleTo(r.quaternion);o<.25&&f<.16&&a-d<120||o<4e-5&&f<.004&&a-d<1500||c(r)&&(d=a,l.copy(r.position),u.copy(r.quaternion),s.call(this,e,n,r,...i))},e.add(n)}function Fs(e,t,n){let r=new K;r.name=`Indigo station coat`,r.position.set(-1.264,1.54,1.35),e.add(r);let i=new m(r),a=new at({...n,color:`#687c7c`,roughness:.92,normalScale:new V(.38,.38),sheen:.52,sheenColor:new J(`#828c88`),sheenRoughness:.84,side:2}),o=a.clone();o.color.set(`#576564`);let s=new Y({color:`#8d8064`,roughness:.96}),c=new Y({color:`#4c3a2e`,roughness:.48}),l=Math.PI*2,{sin:u,cos:f,exp:p}=Math,h=X.lerp;function g(e,t,n,r,o,s=a){let c=new _e(1,1,t,n),l=c.attributes.position,u=c.attributes.uv;for(let t=0;t<l.count;t++){let n=u.getX(t),i=1-u.getY(t),a=e(n,i);l.setXYZ(t,a.x,a.y,a.z),u.setXY(t,n*r/.2,i*o/.2)}let d=c.index.array;for(let e=0;e<d.length;e+=3)[d[e+1],d[e+2]]=[d[e+2],d[e+1]];c.computeVertexNormals(),i.put(c,s)}function _(e,t){for(let n=0;n<t;n++)i.rod(e(n/t),e((n+.57)/t),45e-5,s,4)}function v(e,t){let n=e.clone();n.z-=.0028,i.rod(e,n,t,c,16),i.rod(n.clone().add(d(-.0015,-.001,-3e-4)),n.clone().add(d(.0015,.001,-3e-4)),6e-4,s,5)}i.box(0,.014,.112,.035,.066,.018,t.iron,.004);for(let e of[-.006,.035])i.rod(d(0,e,.105),d(0,e,.1),.004,t.brass,12);i.wire([[0,.023,.107],[0,.004,.064],[0,-.006,.014],[0,.015,.001]],.0048,t.iron);let y=new Ve([d(.041,-.018,.027),d(.084,-.063,.046),d(.117,-.122,.067),d(.104,-.216,.065),d(.094,-.369,.06),d(.112,-.536,.063),d(.121,-.704,.073)]);function b(e,t,n=0){let{x:r,y:i,z:a}=y.getPoint(t),o=.08+.32*(1-t)**4+.14*t**3,s=h(o,l-o,e),c=1+.11*f(5*s+2.1*t)+.065*u(8*s-1.7*t),m=.006*u(33*t+3.7*s)*p(-((t-.3)**2)/.016);return d(.017*t+(r*c+n)*u(s),i-.028*Math.max(0,f(s))*(1-t)**5+.011*t**3*u(s*3-.8),.006-(a*c+n+m)*f(s))}g((e,t)=>b(e,t),80,66,.58,.72),g((e,t)=>b(e,.973+.027*t,.0016),80,4,.58,.02),_(e=>b(e,.982,.0021),120);for(let e of[!1,!0]){let t=t=>e?1-t:t;g((e,n)=>b(t(e*.048),n,.0026),8,52,.027,.72,o),_(e=>b(t(.038),e,.0031),108)}for(let e of[.27,.43,.6,.77,.92])v(b(.021,e,.0034),.0055);function x(e){return .013+.006*u(Math.PI*e)}function S(e,t){let n=b(e,0,.002*t);return n.y+=x(e)*t,n}function C(e,t,n=0){let r=Math.min(e,1-e),i=1-X.smoothstep(r,.04,.32),a=Math.max(0,1-Math.abs(r-.055)/.055),o=.104+.079*i+.083*a,s=u(Math.PI*t),c=b(e,t*o,.002+.005*s+n);return c.y+=x(e)*(1-t)**2,c}g(S,80,6,.19,.018,o),g(C,80,16,.25,.066),g((e,t)=>C(e,1,-.002*t),80,2,.25,.002,o);for(let e of[0,1])g((t,n)=>C(e,n,-.002*t),2,16,.002,.066,o);_(e=>C(e,.93,5e-4),72);let w=b(.43,.013,-.001),T=b(.57,.013,-.001);i.wire([w.toArray(),[.006,.008,.013],[0,.011,.008],[-.006,.008,.013],T.toArray()],.0028,o);for(let e of[-1,1]){let t=t=>e>0?t:1-t;function n(e,n){let r=Math.max(0,(n-.83)/.17),i=.054+.158*h(e,.14+e*.72,r);return b(t(i),.53+.232*n+e*.017,.0028+.003*u(Math.PI*e)*(1-n))}g(n,16,18,.087,.172),g((e,t)=>n(e,.077*t).add(d(0,0,-.0013)),16,3,.087,.014,o);for(let e of[.035,.965])_(t=>n(e,t).add(d(0,0,-8e-4)),31);_(e=>n(e,.964).add(d(0,0,-8e-4)),18);let r=e===-1?1:-.6;function i(t,n,i=0){let a=t*l,o=p(-((n-.53)**2)/.023),s=X.smoothstep(n,0,.12),c=(.038-.009*n+.006*u(Math.PI*n))*(.32+.68*s),m=o*(.005+.005*f(a-.8))*u(46*n+2*a),h=.01+e*(.077-.026*(1-s)+.057*u(n*1.87)-.02*n*n)+.011*r*n;return d(h+(c+m+i)*u(a),-.091-(.402+.026*r)*n+.016*e*u(a)*(1-n)+.004*f(a)*n,.003-.038*n-.025*r*u(Math.PI*n)-(c*(1.09-.52*n)+m+i)*f(a))}g((e,t)=>i(e,t),40,45,.22,.44),g((e,t)=>i(e,.917+.083*t,.0017),40,5,.22,.037,o),g((e,t)=>i(e,1-.047*t,-.0018),40,4,.22,.02,o),_(e=>i(e,.928,.0021),36),_(e=>i(.72,e,8e-4),69)}i.finish()}var Is={left:-.843,right:.583,sill:.043,head:2.403,z:1.553},Ls=.398,Rs=-1.04,zs=-.56,Bs=Is.right-Ls+.012,Vs={x:en.left,y:1.155,z:en.z-.045};function Hs(e,t){let n=e.x-Vs.x,r=e.z-Vs.z;return t<=-.545&&r>.13&&n>.085&&n>r*.25&&n<r*4.2}function Us(e,t){let n=new K;e.add(n);let r=new m(n);Jt(r,t),r.finish(),n.name=`Sliding pocket door`,n.position.x=Rs;let i=new K;i.name=`Pocket door trailing leaf`,e.add(i);let a=new m(i);$t(a,t),a.finish(),i.position.x=-1.25;let o=()=>n.position.x+Ls,s=new we(o(),Is.sill,Is.right,Is.head),c=null,l=Bs,u;return{mesh:n,follower:i,aperture:s,toggle(){return c=!(c??n.position.x<-.53),!c&&l<Bs?`Pocket door · waiting for clearance`:c?`Pocket door · open`:`Pocket door · closed`},get open(){return c??n.position.x<-.53},edge:o,update(e,t){let r=Math.abs(e.x)<.83&&e.z>.65;u!==void 0&&u!==r&&(c=null),u=r,l=Math.abs(e.z-Is.z)<.2&&e.x>Is.left&&e.x<Is.right?Math.max(Rs,e.x-Ls-.16):Bs;let a=Math.min(c===!1?Bs:c||r?Rs:zs,l),d=X.damp(n.position.x,a,3.4,t);n.position.x=Math.abs(d-a)<1e-5?a:d,i.position.x=Math.max(-1.25,n.position.x-.751),s.x=X.clamp(o(),Is.left,Is.right)}}}function Ws(e,t,n){let r=new m(e);r.box(-1.39,1.36,.182,.036,.663,.405,n.iron,.012),r.box(-1.367,1.36,.182,.012,.644,.389,n.gasket,.006),r.finish();let i=ns.ReflectorShader,a={...i,vertexShader:`varying vec2 mirrorUV;
`+i.vertexShader.replace(`void main() {`,`void main() { mirrorUV = uv;`),fragmentShader:`varying vec2 mirrorUV;
`+i.fragmentShader.replace(`vec4 base = texture2DProj( tDiffuse, vUv );`,`vec2 st=vUv.xy/vUv.w;
     vec2 edge=min(mirrorUV,1.-mirrorUV)*vec2(1.,1.69);
     float border=1.-smoothstep(.001,.095,min(edge.x,edge.y));
     float fog=border*(.66+.16*sin(mirrorUV.y*37.)+.11*sin(mirrorUV.x*28.+mirrorUV.y*62.));
     vec2 stepUv=(1.35+3.*fog)/vec2(textureSize(tDiffuse,0));
     vec4 base=texture2D(tDiffuse,st)*.24;
     base+=.12*(texture2D(tDiffuse,st+vec2(stepUv.x,0.))+texture2D(tDiffuse,st-vec2(stepUv.x,0.))+
                 texture2D(tDiffuse,st+vec2(0.,stepUv.y))+texture2D(tDiffuse,st-vec2(0.,stepUv.y)));
     base+=.07*(texture2D(tDiffuse,st+stepUv)+texture2D(tDiffuse,st-stepUv)+
                 texture2D(tDiffuse,st+vec2(stepUv.x,-stepUv.y))+texture2D(tDiffuse,st+vec2(-stepUv.x,stepUv.y)));
     base.rgb=mix(base.rgb,vec3(.25,.28,.26),.019+.075*fog);`)},o=new ns(new _e(.374,.631),{shader:a,textureWidth:640,textureHeight:512,multisample:0,clipBias:.001,color:12568510});o.name=`Alcove mirror`,o.rotation.y=Math.PI/2,o.position.set(-1.359,1.36,.182),o.layers.set(1),e.add(o);let s=as(o),c=o.getRenderTarget();cs(e,c);let l=o.onBeforeRender,u=new V;o.onBeforeRender=function(e,...t){e.getDrawingBufferSize(u);let n=Math.min(1,2048/Math.max(u.x,u.y));o.getRenderTarget().setSize(Math.max(1,Math.round(u.x*n)),Math.max(1,Math.round(u.y*n))),s(t[1],c),c.scissorTest?c.viewport.copy(c.scissor):c.viewport.set(0,0,c.width,c.height),l.call(this,e,...t)},is(o,e,t,1,96,500)}function Gs(e){let t=new ge;t.absarc(0,0,.012,0,Math.PI*2,!1);let n=new me;n.absarc(0,.001,.0055,0,Math.PI*2,!0),t.holes.push(n);let r=new ge;for(let[e,[t,n]]of[[-.005,-.007],[-.005,-.054],[-.002,-.061],[.004,-.056],[.004,-.05],[.001,-.048],[.004,-.044],[.002,-.041],[.006,-.037],[.004,-.032],[.006,-.031],[.006,-.007]].entries())e?r.lineTo(t,n):r.moveTo(t,n);return r.closePath(),new Xe([t,r],{depth:.0024,bevelEnabled:!0,bevelSize:45e-5,bevelThickness:4e-4,bevelSegments:1}).scale(e,e,1)}function Ks(e,n,r){let i=new K;i.name=`Entry key hook`,i.userData.roomAction=`key-hook`,e.add(i),i.position.set(-1.06,1.37,1.426),i.rotation.y=Math.PI;let a=new m(i);a.box(0,.03,-.001,.085,.051,.012,n.olive,.004),a.wire([[0,.032,.002],[0,.019,.024],[0,.031,.043]],.004,n.brass,8),a.finish();let o=new K;return o.name=`KD-07 keyring`,o.userData.roomAction=`keys`,i.add(o),a=new m(o),a.put(new G(.022,.0021,8,28),n.steel,0,.008,.038),a.put(Gs(1),n.steel,-.005,-.019,.038,[.12,.15,-.23]),a.put(Gs(.9),n.brass,.008,-.017,.044,[-.04,-.18,.38]),a.box(.042,-.046,.036,.063,.029,.004,n.brass,.003,[0,0,.33]),a.face(.042,-.046,.039,.059,.024,t(`KD–07`,{size:256}),[0,0,.33]),a.wire([[.011,-.009,.039],[.021,-.024,.038],[.025,-.036,.037]],.0018,n.steel,6),a.finish(),Fs(e,n,r.denim_fabric_04),o}function qs(e,n,r){function i(t,n,r=e){let i=new K;return i.name=t,i.userData.roomAction=n,r.add(i),i}let a=i(`Shallow stores drawer`,`drawer-toggle`),o=new m(e),s=1.301;for(let e of[1.132,1.47])o.box(1.066,.722,e,.448,.122,.012,n.olive,.003),o.box(1.066,.694,e+(e<s?.009:-.009),.435,.016,.009,n.steel,.002);o.box(1.066,.661,s,.448,.012,.349,n.olive,.003),o.box(1.285,.72,s,.009,.122,.337,n.olive,.002),o.finish(),a.position.set(1.05,.714,s);let c=new m(a);c.box(-.201,0,0,.02,.096,.328,n.cabinet,.007),c.box(-.216,.009,0,.015,.012,.062,n.steel,.003),c.box(-.02,-.038,0,.35,.01,.304,n.wood,.003);for(let e of[-.151,.151])c.box(-.02,-.016,e,.35,.048,.008,n.iron,.002);c.box(.152,-.015,0,.008,.05,.308,n.olive,.002),c.box(-.213,.006,.102,.005,.023,.023,n.brass,.002),c.box(-.216,.005,.102,.001,.014,.003,n.gasket),c.finish();let l=i(`Folded carbon slip`,`file-drawer`,a);l.visible=!1;let u=new m(l);u.box(-.12,-.029,-.008,.096,.004,.136,n.chalk,.001),u.face(-.12,-.026,-.008,.088,.115,t(`I  /  控`,{paper:`#bda987`}),[-Math.PI/2,0,.06]),u.finish();let d=Array.from({length:4},(t,n)=>e.getObjectByName(`Overhead `+n)),f=i(`Upper cabinet ticket`,`file-bunk`),p=d[1].position.z+.105;f.rotation.order=`YXZ`,f.rotation.y=-Math.PI/2,f.visible=!1;let h=new m(f);h.box(0,0,0,.128,.076,.003,n.chalk,.001,[0,0,.07]),h.face(0,0,.0018,.12,.067,t(`神田 / 乗車券`,{paper:`#b8a482`}),[0,0,.07]),h.finish();let g=new m(e);g.box(1.077,2.397,p,.17,.012,.145,n.olive,.002),g.box(.995,2.428,p,.009,.069,.088,n.brass,.002),g.finish();function _(e,r,a,o,s,c){let l=i(e,r,a),u=new m(l);return u.box(0,0,0,s,c,.0016,n.chalk,6e-4),u.face(0,0,95e-5,s*.93,c*.9,t(o,{paper:`#d3be93`,color:`#3a3129`})),u.finish(),l.visible=!1,l}let v=e.getObjectByName(`berth-1`),y=_(`Bedside blind reminder`,`bed-note`,v,`夜勤 / 窓`,.097,.066),b=new m(v);b.box(.015,.647,.053,.106,.018,.079,n.wood,.003),b.box(.015,.659,.05,.1,.009,.073,n.chalk,.001),b.finish(),y.position.set(.015,.665,.05),y.rotation.set(-Math.PI/2,0,-.13);let x=e.getObjectByName(`Sliding pocket door`),S=i(`Runner service slip`,`file-signal`);S.position.set(Vs.x,Vs.y,Vs.z),S.visible=!1;let C=[-.014,.023,-.006],w=[-.014,-.019,-.006],T=[.017,.014,.002],E=[.023,-.018,.006],D=[.045,-.011,.023],O=new _t;O.setAttribute(`position`,new U([C,w,E,C,E,T,T,E,D].flat(),3)),O.setAttribute(`uv`,new U([0,1,0,0,.62,0,0,1,.62,0,.53,.93,.53,.93,.62,0,1,.39],2)),O.computeVertexNormals();let k=t(`検 / 07`,{size:256,paper:`#c1ac81`,color:`#514733`});k.side=2,k.roughness=.93,k.metalness=0,S.add(new Z(O,k));let A=_(`Window watch ticket`,`file-meter`,e,`夜番 / 087`,.128,.079),j=new m(A);j.box(0,.039,-.014,.128,.002,.029,n.chalk,5e-4),j.finish();let M=0;function N(e){let t=Math.sin(e*Math.PI);A.position.set(1.46+.05*(1-e)-.13*t,1.1860000000000002+(1-e*e)*.795,-.52+(1-e)*.13+.072*t),A.rotation.set(.3*t,-Math.PI/2+.65*Math.sin(e*Math.PI*3)*t,.38*Math.sin(e*Math.PI*4)*t)}let P=new K;P.name=`Cabinet visitor`,P.visible=!1,e.add(P);let F,I=d[2].position.z,L=new m(e),R=new Re({color:0,toneMapped:!1,fog:!1});L.box(1.278,2.62,I,.012,.472,.722,R);for(let e of[2.391,2.849])L.box(1.148,e,I,.254,.008,.721,R);for(let e of[-.353,.353])L.box(1.148,2.62,I+e,.254,.465,.008,R);L.finish();let z=new Re({color:12043195,transparent:!0,depthWrite:!1,toneMapped:!1,fog:!1,opacity:0}),ee={value:0};z.onBeforeCompile=e=>{e.uniforms.tear=ee,z.map&&(e.fragmentShader=`uniform float tear;
`+e.fragmentShader.replace(`#include <map_fragment>`,`vec2 uv = vMapUv;
       float band = step(.41, uv.y) * step(uv.y, .51) - .6 * step(.61, uv.y) * step(uv.y, .67);
       uv.x += tear * band;
       diffuseColor *= texture2D(map, uv);`))};let B,V=new Z(new _e(.319,.224),z);V.rotation.y=-Math.PI/2,V.raycast=()=>{},P.position.set(1.092,2.638,I+.018),P.add(V);let H=[`bedside-0`,`bedside-1`,`berth-0`,`berth-1`,`bench-drawer-0`,`bench-drawer-1`].map(t=>e.getObjectByName(t)),te=[...H,...d],ne=new Map(te.map(e=>[e.userData.roomAction,!1])),re=!1;return{drawer:a,creature:P,moving:te,canReadRunner(e){return Hs(e,x.position.x)},get reminderExposed(){return y.visible},get windowExposed(){return A.visible&&M>=1},dropWindowSlip(){M=0},restoreWindowSlip(){M=1},isOpen(e){return ne.get(e)===!0},get ticketExposed(){return f.visible},move(e){if(!ne.has(e))return``;let t=!ne.get(e);return ne.set(e,t),e===`overhead-2`&&(t&&!F&&(F=Vt(`./objects/cabinet-visitor.webp`).then(e=>new ie().loadAsync(e)).then(e=>{e.colorSpace=jt,z.map=e,z.needsUpdate=!0}).catch(()=>{F=void 0})),B=void 0,P.visible=!1),(e.startsWith(`overhead`)?`Cabinet`:`Drawer`)+(t?` open`:` closed`)},get open(){return re},get receiptVisible(){return l.visible},toggle(){return re=!re,re?`Drawer open`:`Drawer closed`},update(e,t,n,r){n&&(S.visible=Hs(n,x.position.x)),A.visible=!!r?.blindReleased&&!r.found(`meter`),A.visible&&(M=t?1:Math.min(1,M+e/1.28),N(M));let i=re?.883:1.05;if(a.position.x!==i){let n=X.damp(a.position.x,i,10,e);a.position.x=t||Math.abs(n-i)<2e-4?i:n}l.visible=re&&a.position.x<.99;let o=(n,r)=>{let i=X.damp(n,r,9,e);return t||Math.abs(r-i)<2e-4?r:i};for(let e of H)e.position.z=o(e.position.z,ne.get(e.userData.roomAction)?e.userData.travel:0);for(let e of d)e.rotation.z=o(e.rotation.z,ne.get(e.userData.roomAction)?-1.26:0);y.visible=ne.get(`berth-1`)&&v.position.z>.09;let s=-d[1].rotation.z;f.visible=s>.36;let c=X.smoothstep(s,.36,1.2),u=X.lerp(1.66,-.25,c);if(f.rotation.x=u,f.position.set(.989+.036*Math.sin(u),2.442-.036*Math.cos(u),p),ne.get(`overhead-2`)&&d[2].rotation.z<-1){let e=performance.now();B??=e;let n=(e-B)/1e3;if(P.visible=n>=.12&&n<1.12,P.visible){let e=n>.29&&n<.39,r=n>.76&&n<.88;ee.value=t?0:e?.048:r?-.032:0,z.opacity=(!t&&(e||r)?.25:.46)*(1-X.smoothstep(n,.87,1.12))}}}}}var Js=()=>{};function Ys(e){let t=document.querySelector(`#share-puzzle`),n,r,i,a=!1,o,s,c=!1,l=[`mengto.com`,`www.mengto.com`].includes(location.hostname),u=l?`G-YNQ2E4NBMY`:``,d=!0;try{n=e?.getItem(`room07.player`),c=l&&e?.getItem(`room07.share-progress`)!==`no`}catch{}Js=(e,t=``)=>{if(l&&c&&d&&n)try{fetch(`/api/room-activity`,{method:`POST`,headers:{"Content-Type":`application/json`},body:JSON.stringify({id:n,action:e,item:t}),keepalive:!0}).catch(()=>{}),o?.(`event`,`room07_`+e,{...t&&{room_item:t},send_to:u})}catch{}};async function f(){if(!d||!n||!r||r===i||a||!navigator.onLine)return;a=!0;let e=r;try{if(!(await fetch(`/api/puzzle-progress`,{method:`POST`,headers:{"Content-Type":`application/json`},body:JSON.stringify({id:n,...JSON.parse(e)}),keepalive:!0})).ok)throw Error(`Offline`);i=e}catch{clearTimeout(s),s=setTimeout(f,3e4)}finally{a=!1}d&&r!==e&&f()}function p(e,t,n){r=JSON.stringify({letters:e,solved:t}),c&&o&&n&&(o(`set`,`user_properties`,{room07_letters:e,room07_solved:t?`yes`:`no`}),o(`event`,n,{letter_count:e,puzzle_solved:t?`yes`:`no`,send_to:u})),f()}function m(){if(t.checked=c,u&&(window[`ga-disable-`+u]=!c),!d)clearTimeout(s);else{if(!n){n=crypto.randomUUID();try{e?.setItem(`room07.player`,n)}catch{}}if(c&&/^G-[A-Z0-9]+$/.test(u)&&!o){window.dataLayer??=[],o=function(){window.dataLayer.push(arguments)},o(`js`,new Date),o(`config`,u,{allow_google_signals:!1,allow_ad_personalization_signals:!1});let e=document.createElement(`script`);e.async=!0,e.src=`https://www.googletagmanager.com/gtag/js?id=`+u,document.head.append(e)}if(r){let{letters:e,solved:t}=JSON.parse(r);p(e,t,`room07_puzzle_snapshot`)}}}let h=document.querySelector(`#share-counts`);try{d=e?.getItem(`room07.count-progress`)!==`no`}catch{}return d||(c=!1),h.checked=d,h.onchange=()=>{d=h.checked,d||(c=!1);try{e?.setItem(`room07.count-progress`,d?`yes`:`no`),c||e?.setItem(`room07.share-progress`,`no`)}catch{}t.disabled=!d,m()},t.disabled=!d,t.onchange=()=>{c=t.checked;try{e?.setItem(`room07.share-progress`,c?`yes`:`no`)}catch{}m()},window.addEventListener(`online`,f),m(),p}function Xs(e){let t=document.querySelector(`#letter-pocket`),n=t.querySelector(`#letter-tiles`),r=t.querySelector(`#try-letters`),i=t.querySelector(`#letter-count`),a=t.querySelector(`#pocket-keys`),o=a.querySelector(`img`),s=new URL(Gt(`./materials/pocket-scraps.webp`),document.baseURI).href;t.style.setProperty(`--scrap-atlas`,`url("`+s+`")`);let c=matchMedia(`(prefers-reduced-motion: reduce)`),l;function u(){let s=e.letters;t.hidden=!e.keys&&!s.length,a.hidden=!e.keys,e.keys&&!o.hasAttribute(`src`)&&(o.src=Gt(`./archive/kd-07-keys.webp`)),i.parentElement.hidden=!s.length,i.textContent=`Letters `+s.length+`/10`,r.hidden=!e.complete;for(let[e,t]of s.entries()){let r=n.querySelector(`[data-tile="`+t.id+`"]`);if(!r){r=document.createElement(`button`),r.dataset.tile=t.id,r.className=`letter-scrap`;let e=document.createElement(`span`);e.className=`paper-fragment`;let n=document.createElement(`span`);n.className=`scrap-ink`,n.textContent=t.letter,e.append(n),r.append(e)}r.setAttribute(`aria-label`,t.letter+`, position `+(e+1)),n.children[e]!==r&&n.insertBefore(r,n.children[e]??null)}}return n.addEventListener(`pointerdown`,e=>{let t=e.target.closest(`[data-tile]`);if(!t||!e.isPrimary||e.button!==0)return;e.preventDefault(),t.focus({preventScroll:!0}),n.setPointerCapture(e.pointerId);let r=t.getBoundingClientRect();l={tile:t,pointer:e.pointerId,gripX:e.clientX-r.left,startY:e.clientY},t.classList.add(`held`)}),n.addEventListener(`pointermove`,t=>{if(!l||l.pointer!==t.pointerId)return;let r=n.getBoundingClientRect(),i=Array.from(n.children),a=Math.min(i.length-1,Math.max(0,Math.floor((t.clientX-r.left)/(r.width/i.length))));i[a]!==l.tile&&(e.moveLetter(l.tile.dataset.tile,a),u());let o=l.tile.getBoundingClientRect(),s=Math.max(r.left,Math.min(t.clientX,r.right))-o.left-l.gripX;l.tile.style.setProperty(`--drag-x`,s+`px`),l.tile.style.setProperty(`--drag-y`,Math.max(-32,Math.min(24,t.clientY-l.startY))+`px`)}),n.addEventListener(`lostpointercapture`,()=>{l?.tile.classList.remove(`held`),l?.tile.style.removeProperty(`--drag-x`),l?.tile.style.removeProperty(`--drag-y`),l=null}),n.addEventListener(`keydown`,t=>{if(![`ArrowLeft`,`ArrowRight`].includes(t.key))return;let r=t.target.closest(`[data-tile]`);if(!r)return;t.preventDefault(),t.stopPropagation();let i=Array.from(n.children).indexOf(r);e.moveLetter(r.dataset.tile,i+(t.key===`ArrowLeft`?-1:1)),u(),r.focus()}),u(),{refresh:u,takeKeys(e){if(u(),!e||c.matches)return;let t=a.getBoundingClientRect(),n=e.x-t.left-t.width/2,r=e.y-t.top-t.height/2;a.animate([{transform:`translate(`+n+`px,`+r+`px) rotate(-15deg) scale(1.3)`},{transform:`none`}],{duration:650,easing:`cubic-bezier(.26,.06,.25,1)`})},onSubmit(e){r.onclick=e},receive(e,r){u(),c.matches||r.forEach((r,i)=>{let a=n.querySelector(`[data-tile="`+e.id+`-`+i+`"]`);if(!a)return;let o=a.getBoundingClientRect(),s=document.createElement(`span`);s.className=`letter-scrap flying-letter`,s.dataset.tile=a.dataset.tile,s.append(a.firstElementChild.cloneNode(!0)),s.setAttribute(`aria-hidden`,`true`),s.style.left=o.left+o.width/2+`px`,s.style.top=o.top+o.height/2+`px`,t.append(s);let c=r.left+r.width/2-o.left-o.width/2,l=r.top+r.height/2-o.top-o.height/2,u=540+i*95;a.animate([{opacity:0,offset:0},{opacity:0,offset:.87},{opacity:1}],{duration:u}),s.animate([{transform:`translate(-50%, -50%) translate(`+c+`px,`+l+`px) rotate(-12deg) scale(1.4)`},{transform:`translate(-50%, -50%) translate(`+c*.55+`px,`+(l*.62-28)+`px) rotate(5deg) scale(1.4)`,offset:.48},{transform:`translate(-50%, -50%)`}],{duration:u,easing:`cubic-bezier(.3,.03,.23,1)`}).finished.then(()=>s.remove(),()=>s.remove())})}}}var Zs=416,Qs=315;function $s(e,t,n){let r;try{r=window.localStorage}catch{}let i=qt(r,Ys(r)),a=Xs(i),o=document.querySelector(`#file-reader`),s=document.createElement(`canvas`);s.width=Zs*2,s.height=Qs*2;let c=s.getContext(`2d`),l=new xt(s);l.colorSpace=jt;let u=new Z(new _e(Zs,Qs),new Re({map:l,blending:2,transparent:!0,depthTest:!1,depthWrite:!1,toneMapped:!1})),d=new Z(u.geometry,new Re({color:529423,transparent:!0,opacity:.71,toneMapped:!1,depthTest:!1,depthWrite:!1}));d.renderOrder=999,u.add(d);let p={value:0};u.material.onBeforeCompile=e=>{e.uniforms.hudTime=p,e.fragmentShader=`uniform float hudTime;
`+e.fragmentShader.replace(`#include <map_fragment>`,`#include <map_fragment>
      float row = vMapUv.y;
      float sweep = fract(row+hudTime*.14);
      float fault = step(.978,fract(hudTime*.131))*(1.-smoothstep(.008,.018,abs(sweep-.32)));
      if (fault>.001) {
        vec4 shifted = texture2D(map,vMapUv+vec2(.0022,0.));
        diffuseColor.g = mix(diffuseColor.g,shifted.g,fault*.56);
      }
      diffuseColor.rgb *= .96+.06*exp(-sweep*28.);
    `)},u.renderOrder=1e3,u.visible=!1;let m,h=null,g=null,_,v=Qs,y=0,b=null;function x(t){if(!b)return;let n=Math.min(1,(t-b.started)/310),r=(1-n)**3,i=1-.97*r,a=1-.985*r,s=e.clientWidth,c=e.clientHeight,l=(b.x-.5)*s*r,d=(b.y-.5)*c*r,f=Math.min(1,(s-18)/Zs,(c-18)/v);u.position.set(s/2+l,c/2-d,1),u.scale.set(f*i,f*v/Qs*a,1),o.style.transform=n===1?``:`translate(${l}px,${d}px) scale(${i},${a})`,n===1&&(b=null)}function S(e,t){if(o.classList.contains(`paper-reader`))return;let n=Math.min(1,(e-18)/Zs,(t-18)/v);u.scale.set(n,n*v/Qs,1),l.offset.y=1-v/Qs,l.repeat.y=v/Qs,u.position.set(e/2,t/2,1),o.style.width=Zs*n+`px`,o.style.height=v*n+`px`}function C(){if(!g)return;let{head:e,title:t,sub:r,lines:i,actions:a,tint:s=`#a9d3b7`,signal:u}=g;c.setTransform(2,0,0,2,0,0),c.clearRect(0,0,Zs,v),c.fillStyle=`rgba(12,24,21,.28)`,c.fillRect(0,0,Zs,v);let d=f(71);for(let e=0;e<1450;e++)c.fillStyle=e%2?`#8da38a13`:`#03070641`,c.fillRect(d()*Zs,d()*v,1+d()*2,1);if(e===`[~]  SR-7 / FM`){function e(e,t=0,n=Zs){let r=c.createLinearGradient(t,0,n,0);r.addColorStop(0,`#a3a18470`),r.addColorStop(.23,`#74807428`),r.addColorStop(.47,`#55604c08`),r.addColorStop(.91,`#7b896c40`),r.addColorStop(1,`#a99c7940`),c.fillStyle=r;for(let r=t;r<n;){let t=12+d()*48;c.fillRect(r,e,Math.min(t,n-r),.65),r+=t+1+d()*3}}e(.5),e(v-1),p(`SR–7  /  FM`,16,23,9,`#b1ad92`),p(`[×]`,382,23,11,(h||document.activeElement)===o.lastElementChild?`#fff`:`#abb6a5`),p(t,16,58,17,`#e1ddc5`),p(r,16,77,9,`#a6ac99`),m?.naturalWidth&&(c.globalAlpha=.76,c.drawImage(m,272,36,103,46),c.globalAlpha=1),e(91,15,400),p(i[0],16,112,10,`#b9beaa`),a.forEach(([t],r)=>{let i=v-9-(a.length-r)*31,s=r===n.station;(h||document.activeElement)===o.querySelector(`[data-n="`+r+`"]`)&&(c.fillStyle=`#63735c27`,c.fillRect(14,i,388,26)),s&&(c.fillStyle=`#d2a672`,c.fillRect(15,i+7,2,11)),p(String(r+1).padStart(2,`0`),24,i+17,9,`#919682`),p(t,48,i+17,11,s?`#e4d4ac`:`#bbc3b3`),e(i+26,17,398)}),l.needsUpdate=!0;return}c.strokeStyle=`#4e6358`,c.strokeRect(.5,.5,415,v-1),c.fillStyle=`#87baa51b`;for(let e=2;e<v;e+=3)c.fillRect(0,e,Zs,.55);c.fillStyle=s;for(let e of[2,401])for(let t of[2,v-3])c.fillRect(e,t,13,1);for(let e of[2,413])for(let t of[2,v-12])c.fillRect(e,t,1,10);function p(e,t,n,r,i){c.fillStyle=i,c.font=r+`px "JetBrains Mono",monospace`,c.fillText(e,t,n)}p(e,16,23,10.5,s),p(`[x]`,382,23,11,(h||document.activeElement)===o.lastElementChild?`#fff`:s),c.fillStyle=`#40524b`,c.fillRect(16,33,384,1),p(t,16,65,19,`#e5e7d5`),p(r,16,84,11,s),i.forEach((e,t)=>p(e,16,116+t*18,11.5,`#c3cec4`)),u&&p(u,16,y,15,`#f0c793`),a.forEach(([e],t)=>{let n=v-9-(a.length-t)*31,r=(h||document.activeElement)===o.querySelector(`[data-n="`+t+`"]`);c.fillStyle=r?`#2e463b`:`#192a24`,c.fillRect(14,n,388,26),p(`[`+String(t+1)+`]  `+e,22,n+17,11,r?`#f2f5dc`:s)}),l.needsUpdate=!0}function w(n){o.open||(_=document.activeElement),o.classList.remove(`paper-reader`),g=n,d.material.opacity=n.title===`Night frequencies`?.88:.71;let r=116+(n.lines.length-1)*18;y=r+30,v=(n.signal?y:r)+23+n.actions.length*31,S(e.clientWidth,e.clientHeight),h=null,o.replaceChildren(),o.setAttribute(`aria-label`,n.title);let i=document.createElement(`p`);i.textContent=[n.head,n.sub,...n.lines,n.signal].filter(Boolean).join(`. `),o.append(i);for(let[e,[t,r,i]]of n.actions.entries()){let a=document.createElement(i?`a`:`button`);a.textContent=t,a.dataset.n=String(e),a.style.cssText=`left:3.3653846153846154%;width:93.26923076923077%;height:`+2600/v+`%;top:`+(v-9-(n.actions.length-e)*31)/v*100+`%`,i?(a.href=i,a.target=`_blank`,a.rel=`noopener`):a.onclick=r,o.append(a)}let a=document.createElement(`button`);a.textContent=`Close`,a.setAttribute(`aria-label`,`Close document`),a.style.cssText=`right:1%;top:1%;width:11%;height:11%`,a.onclick=()=>o.close(),o.append(a),o.open||o.showModal(),u.visible=!0,t.userData.reading=!0,o.querySelector(`a,button`)?.focus(),C()}o.addEventListener(`pointerover`,e=>{h=e.target.closest(`a,button`),C()}),o.addEventListener(`pointerleave`,()=>{h=null,C()}),o.addEventListener(`focusin`,()=>{h=null,C()}),o.addEventListener(`keydown`,e=>{if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||!/^[1-9]$/.test(e.key))return;let t=o.querySelector(`[data-n="`+(Number(e.key)-1)+`"]`);t&&(e.preventDefault(),t.click())}),o.addEventListener(`close`,()=>{o.open||(o.classList.remove(`paper-reader`),b=null,o.style.transform=``,g=null,u.visible=!1,t.userData.reading=!1,_?.focus?.({preventScroll:!0}))});function T(n,r){let s=n===`bed-note`,c=s?{title:`Night shift reminder`,stamp:`BUNK 07`,number:`042`,note:`Before you leave, raise the workbench blind. My ticket is caught in the slats.`,letters:``}:zt.find(e=>e.id===n);if(!c)return;let l=i.found(n);o.open||(_=document.activeElement),g=null,u.visible=!1,t.userData.reading=!0,o.style.removeProperty(`width`),o.style.removeProperty(`height`),o.classList.add(`paper-reader`),o.setAttribute(`aria-label`,c.title),o.replaceChildren(document.querySelector(`#paper-note`).content.cloneNode(!0));let d=o.querySelector(`.paper-sheet`);d.dataset.stock=n,d.querySelector(`img`).src=Gt(`./materials/note-stock.webp`),d.querySelector(`.paper-stamp`).textContent=c.stamp,d.querySelector(`.paper-serial`).textContent=`No. `+c.number,d.querySelector(`.paper-message`).textContent=c.note;let f=d.querySelector(`.paper-letters`);f.setAttribute(`aria-label`,`Password letters `+c.letters.split(``).join(` and `));for(let e of c.letters){let t=document.createElement(`span`);t.textContent=e,f.append(t)}let p=r?.clone().project(t);o.style.setProperty(`--source-x`,(p?.x??0)*e.clientWidth/2+`px`),o.style.setProperty(`--source-y`,-(p?.y??-.5)*e.clientHeight/2+`px`);let m=o.querySelector(`.pocket-note`);s&&(f.hidden=!0),m.textContent=s||l?`Put away`:`Collect letters`,m.onclick=()=>{let e=Array.from(f.children,e=>e.getBoundingClientRect());!s&&!l&&i.collect(n),o.close(),!l&&i.found(n)&&a.receive(c,e)},o.open||o.showModal(),m.focus({preventScroll:!0})}function E(e,t=!1){w({head:`[=]  KD-07 / STORES`,title:`Stores drawer`,sub:`Two keys on the entry ring`,lines:[t?`The steel key stops halfway.`:`The lock has a narrow, worn keyway.`],actions:[[`Try the steel key`,()=>E(e,!0)],[`Try the brass key`,()=>{i.tryKey(`brass`)&&(o.close(),e())}]]})}function D(){return n.radioProblem||`Now selected   `+hs[n.station].name}n.onRadioChange(()=>{o.open&&g?.title===`Night frequencies`&&(g.lines=[D()],o.querySelector(`p`).textContent=[g.head,g.sub,...g.lines].join(`. `),o.querySelectorAll(`[data-n]`).forEach((e,t)=>{e.setAttribute(`aria-pressed`,String(t===n.station))}),C())});function O(t,r=!1){m||(m=new Image,m.onload=()=>{o.open&&g?.title===`Night frequencies`&&C()},m.src=`./video-receiver/aerial-print.png`);let i=!o.open;w({head:`[~]  SR-7 / FM`,title:`Night frequencies`,sub:`Room 07 · background music`,lines:[D()],actions:hs.map(({name:e},t)=>[e,()=>n.select(t)])}),i&&!r&&Js(`radio_open`);let a=o.querySelectorAll(`[data-n]`);if(a.forEach((e,t)=>{e.dataset.radioTrack=``,e.setAttribute(`aria-pressed`,String(t===n.station))}),a[n.station]?.focus(),i&&!matchMedia(`(prefers-reduced-motion: reduce)`).matches){let n=e.getBoundingClientRect();b={x:t?(t.x-n.left)/n.width:.5,y:t?(t.y-n.top)/n.height:.5,started:performance.now()},x(b.started)}}function k(){if(!i.ending)return;let e=i.ending===`red`;w({head:`(\\_/)   KANDA / RECOVERED`,title:e?`The splice`:`Last train home`,tint:e?`#e6a08b`:`#9fc4dd`,sub:`Room 07 · production archive`,lines:e?[`You found the cut between two raindrops.`,`The rabbit hands you the editing notes.`,`“Try to look surprised on the next loop.”`]:[`You board the train. Same rain. Better seat.`,`The rabbit slips a folder into your coat.`,`“Keep the view. Take the source.”`],actions:[[`Open the prompt book  /  PDF`,null,Gt(`./archive/field-manual.pdf`)],[`Play the room film  /  MP4`,null,Gt(`./archive/night-shift.mp4`)],[`Open material library`,null,`https://polyhaven.com/textures`]]})}return{mesh:u,get open(){return o.open},refreshPocket(n){if(!i.keys||!n)return a.refresh();let r=n.clone().project(t),o=e.getBoundingClientRect();a.takeKeys({x:o.left+(1+r.x)*o.width/2,y:o.top+(1-r.y)*o.height/2})},onSubmitLetters:a.onSubmit,resize:S,journal:i,file:T,bedNote(){T(`bed-note`)},radio:O,archive:k,lock:E,update(e){p.value=e,b&&x(performance.now())}}}function ec(e,t,n){e.save(),e.imageSmoothingQuality=`high`;let r=`#142637`,i=`#e6c789`,a=`#fff4d6`,o=(t,n,r,i,a)=>{e.fillStyle=a,e.fillRect(t,n,r,i)},s=(t,n,r,a,o=i)=>{e.strokeStyle=o,e.strokeRect(t,n,r,a)},c=(t,n,a)=>{o(t-a/2,n,a,1.5,i);for(let s of[-a/2,0,a/2])e.save(),e.translate(t+s,n),e.rotate(Math.PI/4),o(-4,-4,8,8,i),o(-2,-2,4,4,r),e.restore()},l=(e,t,i,a)=>{let s=f(673);o(e,t,i,a,`#e7dfcc`);for(let n=5;n<i-6;){let i=s()<.74?1:2.5;o(e+n,t+4,i,a-17,r),n+=i+1+s()*2}n(`8  801070  021204`,e+i/2,t+a-4,`9px monospace`,r,i-8)},u=(r,o,s,c)=>{t?e.drawImage(t,37,488,697,336,r,o,s,c):(n(`Ragnarok`,r+s/2,o+c*.62,`italic bold `+c*.69+`px Georgia,serif`,a,s*.92),n(`O N L I N E`,r+s/2,o+c*.85,`bold `+c*.19+`px Georgia,serif`,i,s*.68))};if(o(0,0,512,832,r),t?e.drawImage(t,9,10,750,1133,0,39,512,755):u(14,282,484,225),n(`P C    C D - R O M     /     W I N D O W S`,256,27,`bold 15px Arial`,a,452),o(0,37,512,2,i),o(0,793,512,2,i),n(`ONLINE ROLE-PLAYING GAME`,203,819,`bold 15px Arial`,a,325),n(`1 DISC`,442,819,`bold 15px Arial`,i,74),o(376,802,1,22,i),e.save(),e.translate(421,715),e.rotate(-.1),o(-60,-39,115,71,`#ac752847`),e.shadowColor=`#241306ac`,e.shadowBlur=4,e.shadowOffsetY=3,o(-58,-36,111,66,`#f7df9d`),e.shadowColor=`transparent`,o(-54,-32,103,18,`#933525`),s(-54,-32,103,58,`#933525`),n(`USED  •  PC`,-2,-18,`bold 14px sans-serif`,`#ffe8a2`,93),n(`¥ 980`,-5,17,`bold 30px monospace`,`#36251e`,87),e.beginPath(),e.moveTo(38,30),e.lineTo(53,30),e.lineTo(53,15),e.fillStyle=`#553018`,e.fill(),e.beginPath(),e.moveTo(38,30),e.lineTo(39,16),e.lineTo(53,15),e.fillStyle=`#ffefc2`,e.fill(),e.restore(),e.save(),e.translate(520,605),o(0,0,355,616,r),s(7,7,341,602),n(`MIDGARD AWAITS`,177,52,`bold 26px Georgia,serif`,i,291),c(177,68,283),t?e.drawImage(t,47,79,682,380,22,90,310,173):u(22,90,310,173),s(22,90,310,173),[`Walk the streets of Prontera. Find a guild,`,`choose a profession and head out beyond`,`the city walls with friends.`].forEach((e,t)=>n(e,177,293+t*19,`15px Georgia,serif`,a,308)),c(177,360,285),n(`SYSTEM REQUIREMENTS`,177,394,`bold 16px Arial`,i,300),[`Windows 95 / 98 / Me / 2000 / XP`,`Pentium processor   •   CD-ROM drive`,`DirectX compatible sound & video`,`Internet connection required`].forEach((e,t)=>n(e,177,423+t*19,`13px Arial`,a,293)),u(24,512,132,65),l(175,519,154,66),e.restore(),e.save(),e.translate(1011,605),e.rotate(Math.PI/2),o(0,0,712,132,r),t&&(e.save(),e.translate(115,123),e.rotate(-Math.PI/2),e.drawImage(t,245,220,244,244,0,0,114,114),s(0,0,114,114),e.restore()),u(240,4,307,124),s(6,6,700,120),n(`PC`,60,65,`bold 34px Arial`,a,77),n(`CD-ROM`,60,89,`bold 16px Arial`,i,78),n(`RO–01`,623,63,`bold 23px monospace`,a,96),n(`WINDOWS`,623,86,`bold 13px Arial`,i,97),e.restore(),o(520,1230,350,108,r),s(527,1237,336,94),u(545,1239,183,89),l(740,1256,109,60),t){let t=f(428);for(let n of[[0,0,512,832],[520,605,355,616],[879,605,132,712],[520,1230,350,108]])nc(e,t,...n)}e.restore()}function tc(e,t){let n=f(702);for(let[r,i,a,o]of t){e.save(),e.beginPath(),e.rect(r,i,a,o),e.clip();let t=o>500?1.8:1;if(a>300&&o>600)for(let[t,s,c]of[[r,i,1],[r+a,i+o,-1]]){e.save(),e.translate(t,s),e.scale(c,c);let r=e.createRadialGradient(0,0,0,0,0,85);r.addColorStop(0,`#532913a6`),r.addColorStop(1,`#99602000`),e.fillStyle=r,e.fillRect(0,0,90,90);for(let t=0;t<19;t++)e.beginPath(),e.moveTo(0,75+n()*11),e.quadraticCurveTo(11,58+n()*9,49+n()*16,0),e.lineWidth=n()*1.8,e.strokeStyle=t%2?`#eee2bd66`:`#5e3b2150`,e.stroke();for(let t=0;t<150;t++){e.fillStyle=t%5?`#c19869de`:`#f6e8cd`;let r=n()*32;e.fillRect(r,n()*(32-r)*.9,2+n()*4,1+n()*4)}e.restore()}for(let s=0;s<4;s++){e.save(),e.translate(r+[0,a,a,0][s],i+[0,0,o,o][s]),e.rotate(s*Math.PI/2);let c=s%2?o:a;for(let r=0;r<c;r++){let i=n()*c,a=(1+Math.exp(-Math.min(i,c-i)/15)*7+Math.sin(i*.09)**6*2.6)*t;e.fillStyle=r%3?`#f9e7c198`:`#502e1a61`,e.fillRect(i,n()*4,n()*5,n()*a)}e.strokeStyle=`#f0debf70`,e.lineWidth=.8;for(let t=0;t<6;t++){let t=n()*38;e.beginPath(),e.moveTo(t,0),e.lineTo(0,(40-t)*n()),e.stroke()}e.restore()}for(let t=0;t<a*.45;t++){let s=r+n()*a,c=i+n()*o;e.strokeStyle=t%2?`#eedcaa54`:`#37251d30`,e.lineWidth=.45+n()*.7,e.beginPath(),e.moveTo(s,c),e.lineTo(s+n()**5*48,c+(n()-.5)*13),e.stroke()}e.restore()}}function nc(e,t,n,r,i,a){e.save(),e.translate(n,r),e.beginPath(),e.rect(0,0,i,a),e.clip();for(let n=0;n<4;n++){e.save(),e.translate([0,i,i,0][n],[0,0,a,a][n]),e.rotate(n*Math.PI/2);let r=n%2?a:i,o=e.createLinearGradient(0,0,0,24);o.addColorStop(0,`#46200fec`),o.addColorStop(.22,`#7b482e59`),o.addColorStop(.34,`#ffd99e22`),o.addColorStop(1,`#b3763400`),e.fillStyle=o,e.fillRect(0,0,r,24);for(let n=0;n<r/51;n++){let n=t()*r,i=e.createRadialGradient(n,3,0,n,3,22);i.addColorStop(0,`#caa57b32`),i.addColorStop(1,`#d6b88600`),e.fillStyle=i,e.fillRect(n-24,0,48,26);for(let r=0;r<24;r++)e.fillStyle=r%3?`#eed49f46`:`#56362130`,e.fillRect(n+(t()-.5)*42,t()**2*22,t()*5,.5+t()*1.25)}let s=15+t()**1.8*74;for(let n=0;n<3;n++){let n=s*(.4+t()),r=s*(.45+t());e.beginPath(),e.moveTo(-1,r);for(let i=1;i<=12;i++){let a=i/12;e.lineTo(a*n,r*(1-a)*(1-.38*a)+t()*2.3)}e.strokeStyle=`#35190f62`,e.lineWidth=3.3,e.stroke(),e.strokeStyle=`#fff2ceba`,e.lineWidth=1.2,e.stroke()}for(let n=0;n<r/33+2;n++){let i=n===0?0:n===1?r:t()*r,a=n<2?13+t()*16:1+t()**3*12,o=8+t()*30;for(let n=0;n<o*3;n++){let n=t()*2-1,r=a*(1-Math.abs(n))*(.55+t()*.8),s=i+n*o;e.fillStyle=`#efe1bee0`,e.fillRect(s,0,1+t()*2,r+2),e.fillStyle=t()<.62?`#97633bca`:`#e3b577dd`,e.fillRect(s,0,1+t()*2,r)}}e.restore()}e.restore()}var rc=[`Ragnarok Online`,`Secret of Mana`,`Ogre Battle`,`The Legend of Zelda`,`A Link to the Past`,`Super Mario Bros. 3`,`Super Metroid`],ic={},ac=[[0,0,512,832],[1026,0,508,223],[1026,230,508,223],[512,0,512,593],[1024,859,508,223],[5,851,510,590],[1024,1089,508,223],[1024,466,512,374],[520,605,355,616],[879,605,132,712],[520,1230,350,108],...[0,1,2,3].map(e=>[520,1350+e*46,490,44])];function oc(e,t,n){let[r,i,a,o]=ac[n],s=Math.min(a/t.width,o/t.height),c=t.width*s,l=t.height*s;e.fillStyle=`#121311`,e.fillRect(r,i,a,o),e.drawImage(t,r+(a-c)/2,i+(o-l)/2,c,l)}function sc(e){let t=c(1536,1536,()=>{}),n=t.image.getContext(`2d`),r=(e,t,r,i,a,o)=>{n.font=i,n.textAlign=`center`,n.fillStyle=a,n.fillText(e,t,r,o)};function i(e){let i=n,a=(t,n,r,a,o)=>{if(!e)return;let s=e.width/1536,c=t%2*384+(t>=4?768:0)+4,l=Math.floor(t%4/2)*384+4,u=Math.min(376,376*a/o),d=Math.min(376,376*o/a);i.drawImage(e,(c+(376-u)/2)*s,(l+(376-d)/2)*s,u*s,d*s,n,r,a,o)};i.fillStyle=`#151515`,i.fillRect(0,0,1536,1536),ec(i,null,r),[1,2,4,6].forEach((e,t)=>{r(rc[e].toUpperCase(),765,1381+t*46,`italic bold 26px Arial`,e===4?`#fecd65`:`#fff3cf`,452)});for(let[e,t]of[[1,0],[2,230],[4,859],[6,1089]]){a(e,1030,t,430,223);let n=i.createLinearGradient(0,t,0,t+197);n.addColorStop(0,`#10141adf`),n.addColorStop(1,`#11111100`),i.fillStyle=n,i.fillRect(1030,t,430,204),i.save(),i.shadowColor=`#130e0b`,i.shadowBlur=4,i.shadowOffsetY=3,e===1?r(`Secret of Mana`,1244,t+70,`italic bold 65px Georgia,serif`,`#fff7d4`,391):e===2?(i.fillStyle=`#110e133a`,i.fillRect(1030,t,430,183),r(`OGRE BATTLE`,1245,t+92,`bold 63px Georgia,serif`,`#ff5840`,387),r(`The March of the Black Queen`,1245,t+129,`italic 24px Georgia,serif`,`#fff2d7`,387)):e===4?(i.fillStyle=`#dda63f72`,i.fillRect(1030,t,430,192),i.shadowColor=`#ffec91`,r(`THE LEGEND OF`,1245,t+49,`bold 19px Georgia,serif`,`#402019`,325),r(`ZELDA`,1245,t+128,`bold 108px Georgia,serif`,`#991e17`,352),r(rc[e],1245,t+164,`bold italic 29px Georgia,serif`,`#302018`,357)):(r(`SUPER`,1245,t+35,`italic 900 28px sans-serif`,`#ffe99f`,235),r(`METROID`,1245,t+92,`italic 900 71px sans-serif`,`#ff7043`,385)),i.restore(),i.fillStyle=`#131217`,i.fillRect(1030,t+192,430,31),r(`SUPER NINTENDO`,1278,t+217,`italic bold 15px sans-serif`,`#fa5141`,240),i.save(),i.translate(1509,t+114),i.rotate(-Math.PI/2),r({1:`SNS-K2-USA`,2:`M/SNS-OB-USA`,4:`SNS-ZL-USA`,6:`SNS-RI-USA`}[e],0,0,`bold 18px monospace`,`#d3b99b`,176),i.restore()}i.fillStyle=`#0e0c0e`,i.fillRect(512,0,512,597),i.save(),i.globalCompositeOperation=`screen`,a(3,544,245,284,284),i.restore(),i.strokeStyle=`#b59052`,i.lineWidth=2,i.strokeRect(530,14,476,564),i.save(),i.translate(766,0),i.transform(1,0,-.085,1,12,0),r(`The Legend of`,0,90,`italic 44px Georgia,serif`,`#e73526`,399),r(`ZELDA`,0,203,`bold 155px Times,serif`,`#e8382d`,436),i.restore(),r(`ENTERTAINMENT SYSTEM`,768,239,`bold 19px sans-serif`,`#ba8a54`,423),i.beginPath();for(let e=0;e<72;e++){let t=e*Math.PI/36,n=e%2?53:60;i.lineTo(907+n*Math.cos(t),442+n*Math.sin(t))}i.closePath(),i.fillStyle=`#c6984b`,i.fill(),i.strokeStyle=`#ffe3aa`,i.stroke(),i.beginPath(),i.arc(907,442,48,0,2*Math.PI),i.stroke(),r(`CLASSIC`,907,426,`bold 12px sans-serif`,`#412617`,72),r(`1987`,907,454,`bold 29px serif`,`#412617`,83),r(`EDITION`,907,472,`bold 12px sans-serif`,`#412617`,72),r(`NES-ZL-USA     •     MADE IN JAPAN`,768,549,`19px monospace`,`#e4bf86`,428),a(5,5,851,510,590),i.fillStyle=`#ffcf32`,i.fillRect(5,851,510,158),r(`SUPER MARIO`,260,925,`italic 900 66px sans-serif`,`#163662`,467),r(`BROS. 3`,260,992,`italic 900 73px sans-serif`,`#25354a`,421),i.fillStyle=`#17161a`,i.fillRect(5,1359,510,82),r(`NES–UM–USA    •    MADE IN JAPAN`,259,1405,`bold 23px sans-serif`,`#f4ddbb`,457),i.fillStyle=`#292a26`,i.fillRect(1024,466,512,374),r(`CAUTION`,1280,531,`bold 40px sans-serif`,`#f0e9ca`,443);for(let[e,t]of[`KEEP THE CONNECTOR CLEAN AND DRY.`,`DO NOT BEND OR EXPOSE TO HEAT.`,`STORE IN A PROTECTIVE SLEEVE.`,`高温多湿を避けて保管してください。`].entries())r(t,1280,590+e*46,`20px monospace`,`#ded7b9`,465);r(`MADE IN JAPAN`,1280,805,`bold 20px monospace`,`#ede2ba`,325),e&&tc(i,ac);let o=f(87);for(let e=0;e<23e3;e++)i.fillStyle=e%3?`#fbeec318`:`#20190a22`,i.fillRect(o()*1536,o()*1440,o()*4,1.3);t.needsUpdate=!0}i();let a=`./materials/game-paintings.webp`;e.itemStart(a),Vt(a).then(e=>new L().loadAsync(e)).then(async e=>{i(e),await Promise.all(Object.entries(ic).map(async([e,r])=>{try{let i=await Vt(`./materials/`+r);oc(n,await new L().loadAsync(i),e),t.needsUpdate=!0}catch{}}))}).catch(()=>e.itemError(a)).finally(()=>e.itemEnd(a));let o;function s(){return o??=Vt(`./materials/ragnarok-press.webp`).then(e=>new L().loadAsync(e)).catch(()=>null).then(e=>e?(n.save(),ic[0]&&(n.beginPath(),n.rect(520,605,491,733),n.clip()),ec(n,e,r),tc(n,[ac[0],...ac.slice(8,11)]),n.restore(),t.needsUpdate=!0,e):null)}return{ink:new Y({map:t,roughness:.64,emissiveMap:t,emissive:`#ffebd9`,emissiveIntensity:.245}),refineCover:s}}function cc(e,t,n,r,i,a,o,s,c){let[l,u,d,f]=ac[n],p=new _e(o,s),m=p.attributes.uv;for(let e=0;e<m.count;e++)m.setXY(e,(l+2+(d-4)*m.getX(e))/1536,1-(u+2+(f-4)*(1-m.getY(e)))/1536);e.put(p,t,r,i,a,n===7?[0,Math.PI,0]:c)}function lc(){let e=new Uint16Array(524288),t=e=>Math.exp(-e*e),n=D.toHalfFloat;for(let r=0;r<256;r++){let i=(r+.5)/256;for(let a=0;a<512;a++){let o=(a+.5)/512,s=o+.34*(i-.58),c=.018+.028*t((i-.61)*5),l=.18*t((i-.3)*8),u=.58*t((i-.763)*20),d=t((s-.872)*114)*t((i-.59)*6)+.58*t((o-.302)*44)*t((i-.65)*4),f=(t((s-.799)*46)*t((i-.555)*7)+.85*t((o-.585)*29)*t((i-.56)*5)+.73*t((o-.194)*26)*t((i-.49)*5))*(.94-.8*t((s-.825)*220)-.58*t((i-.536)*85)),p=3.7*t((i-.694+.09*(s-.81))*146)*t((s-.835)*7),m=(a+r*512)*4;e[m]=n(c+l+u+3.65*d+1.02*f+p),e[m+1]=n(c+.91*l+.83*u+3.27*d+1.59*f+p),e[m+2]=n(c*.91+.8*l+.72*u+2.4*d+1.84*f+p),e[m+3]=n(1)}}let r=new fe(e,512,256,ae,Ft);return r.mapping=303,r.minFilter=r.magFilter=x,r.needsUpdate=!0,r}function uc(e){let{position:t,normal:n,uv:r}=e.attributes;for(let e=0;e<t.count;e++){let i=Math.abs(n.getX(e)),a=Math.abs(n.getY(e)),o=Math.abs(n.getZ(e)),s=i>Math.max(a,o)?t.getZ(e):t.getX(e),c=a>Math.max(i,o)?t.getZ(e):t.getY(e);r.setXY(e,.5+s/.139,.5+c/.139)}}function dc(){let e=c(768,768,(e,t,n)=>{let r=f(8924),i=e.createImageData(t,n);for(let e=0;e<n;e++)for(let n=0;n<t;n++){let a=(e*t+n)*4,o=r()+r()-1,s=Math.sin(n*.009+.36*Math.sin(e*.014))*Math.sin(e*.036+n*.022),c=152+o*38+s*11;i.data[a]=c,i.data[a+1]=c,i.data[a+2]=c,i.data[a+3]=255}e.putImageData(i,0,0);for(let i=0;i<375;i++){let a=r()*t,o=r()*n,s=5+r()**4*112;e.save(),e.translate(a,o),e.rotate((r()-.5)*(i%4?1:3.14)),e.lineWidth=.32+r()*.63,e.strokeStyle=i%3?`#fff9`:`#1116`,e.beginPath(),e.moveTo(0,0),e.quadraticCurveTo(s*.5,1,s,(r()-.5)*s*.15),e.stroke(),e.restore()}for(let[t,n,r]of[[680,504,80],[140,159,87],[337,686,59]]){let i=e.createRadialGradient(t,n,5,t,n,r);i.addColorStop(0,`#ffffff49`),i.addColorStop(1,`#ffffff00`),e.fillStyle=i,e.fillRect(t-r,n-r,r*2,r*2)}});return e.colorSpace=``,e.wrapS=e.wrapT=Oe,e}function fc(e){let t=e.clone(),n=t.name===`cassette`,r=t.name===`plated`,i=t.name===`print`;return!n&&!r&&!i||(n&&(t.color.set(`#8a898e`),t.roughness=.58,t.metalness=.15,t.roughnessMap=t.bumpMap,t.bumpScale=19e-5),i&&(t.emissiveIntensity=.065,t.roughness=.53,t.bumpScale=35e-6),t.onBeforeCompile=e=>{e.vertexShader=`varying vec3 mould;
`+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
mould=position*1000.;`),e.fragmentShader=`varying vec3 mould;
`+e.fragmentShader.replace(`#include <color_fragment>`,`
      #include <color_fragment>
      float fibre=texture2D(roughnessMap,vRoughnessMapUv).g;
      vec2 p=vec2(abs(mould.x),mould.y);
      float rubbed=clamp((fibre-.59)*3.,-.54,.57);
      float tooth=fract(sin(dot(floor(mould.xy*6.),vec2(12.771,78.233)))*43758.54);
      ${i?`diffuseColor.rgb*=1.+rubbed*.22;
        diffuseColor.rgb+=max(0.,rubbed-.37)*.36;`:`
        float outer=min(abs(67.-p.x),abs(43.-abs(p.y)));
        float dirt=exp(-.32*outer)*(.66+.32*sin(p.x*.29+p.y*.2)+tooth*.48);
        float seam=exp(-1.7*abs(mould.z));
        float ao=0.;
        if(mould.z>0. && p.x>51. && p.y>-4. && p.y<35.){
          float groove=mod(p.y+2.5,9.);
          ao=max(0.,1.-smoothstep(0.,2.1,abs(groove-5.6)));
        }
        float lip=length(max(abs(p-vec2(0.,-22.))-vec2(41.,12.),0.));
        if(lip>0.)ao=max(ao,exp(-lip*.99));
        if(mould.z<0. || mould.z>8.42 || abs(p.y)>45.)ao=0.;
        float hand=length((p-vec2(61.,-12.))*vec2(1.,.46));
        float oil=clamp(.36*exp(-.065*hand)+.21*sin(mould.x*.078+p.y*.11)*sin(p.x*.16-p.y*.085)+rubbed*.21,0.,.7);
        float aging=clamp(.6*dirt+oil,0.,1.);
        diffuseColor.rgb*=vec3(1.,.99,.97)-aging*vec3(.11,.24,.47);
        diffuseColor.rgb*=.96+.09*sin(mould.x*.043+p.y*.046);
        diffuseColor.rgb*=1.-.52*ao-.5*seam+.48*rubbed+.11*(tooth-.5);
        if(tooth>.986)diffuseColor.rgb*=.68;
        diffuseColor.rgb+=max(0.,rubbed-.39)*.45;
      `}
    `),n&&(e.fragmentShader=e.fragmentShader.replace(`#include <roughnessmap_fragment>`,`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+.07-.24*oil+.12*rubbed,.17,.8);
    `))},t.customProgramCacheKey=()=>t.name),t}function pc(){let e=f(1603),t=new Uint8Array(131072);for(let n=0;n<256;n++){let r=.45+e()*.45,i=e()<.24?.65:e()*.26;for(let a=0;a<128;a++){let o=a/128,s=4*(a*256+n),c=Math.abs(n%32-15.5),l=o<r&&c<6,u=e()<.036?100:0,d=Math.max(16,203+e()*46-u-(l?i*254:0)-(c>14?113:0));t.set([d,d,d,255],s)}}let n=new fe(t,256,128);return n.generateMipmaps=!0,n.minFilter=Be,n.magFilter=x,n.needsUpdate=!0,n}var mc=pc(),hc=new Y({name:`edge board`,vertexColors:!0,roughness:.52,metalness:.13}),gc=new Y({name:`edge contacts`,vertexColors:!0,metalness:.83,roughness:.43,map:mc,roughnessMap:mc});function _c(){let e=[],t=[],n=[],r=[],i=new J;function a(a,o,s,c=0){let l=e.length/3;for(let[r,l,u,d,f,p=0]of[o,s]){i.set(f);for(let o of[-1,1])e.push(r+o*d/2,l,a*u),t.push(i.r,i.g,i.b),n.push((c+(o>0?.98:.02))/8,p)}for(let e of a>0?[0,1,2,2,1,3]:[0,2,1,2,3,1])r.push(l+e)}function o(){let i=new _t;return i.setAttribute(`position`,new U(e,3)),i.setAttribute(`color`,new U(t,3)),i.setAttribute(`uv`,new U(n,2)),i.setIndex(r),i.scale(.001,.001,.001),i.computeVertexNormals(),i}return{strip:a,geometry:o}}function vc(e,t,n,r){let i=_c(),a=_c(),o=t?36:23,s=t?93.5:61,c=f(795+r);i.strip(1,[0,1,-.28,s,7882278],[0,1,.28,s,13870697]);for(let t of[-1,1]){let r=[0,1,.28,s,10778936],l=[0,1.36,.6,s,2584910];i.strip(t,r,l),i.strip(t,l,[0,10,.6,s,205078]);let u=t*s/2,d=new ge([new V(-.28,1),new V(.28,1),new V(.6,1.36),new V(.6,10),new V(-.6,10),new V(-.6,1.36)]),f=new N(d).scale(.001,.001,.001),p=new U(new Float32Array(3*f.attributes.position.count),3);for(let e=0;e<p.count;e++)p.setXYZ(e,.2,.12,.04);f.setAttribute(`color`,p),e.put(f,hc,u*.001,n,0,[0,t*Math.PI/2,0]);for(let e=0;e<o;e++){let n=(e-(o-1)/2)*2.5,r=Math.floor(c()*8),s=c()<.19?10051600:13797924,l=[n,1,.31,1.5,14129467,0],u=[n,1.36,.635,1.86,16764010,.07],d=[n,5.8,.635,1.86,s,.92],f=[n,6.1,.635,1.26,6898713,1];a.strip(t,l,u,r),a.strip(t,u,d,r),a.strip(t,d,f,r);let p=e%2?.47:-.47,m=[n,6.62,.614,.26,5477731],h=[n+p,7.09,.614,.26,4423508];if(i.strip(t,[n,6.07,.614,.26,6333300],m),i.strip(t,m,h),i.strip(t,h,[n+p,9.8,.614,.26,1587491]),c()<.55){let e=(e,t)=>[n+p,7.75+e,.63,t,11766338];i.strip(t,e(-.38,.31),e(-.16,.76)),i.strip(t,e(-.16,.76),e(.16,.76)),i.strip(t,e(.16,.76),e(.38,.31)),i.strip(t,[n+p,7.56,.65,.38,1054998],[n+p,7.94,.65,.38,1054998])}}}e.put(i.geometry(),hc,0,n),e.put(a.geometry(),gc,0,n)}function yc(e,t,n,r,i,a,o,s){let c=t?.097:.085,l=(a-c)/2,u=o+(s-6e-4)/2;for(let r of[-1,1])e.box(0,u,r*.00714,a,s+.0014,.00246,n,46e-5),e.box(r*(c+l)/2,u,0,l,s+.0014,.0122,n,42e-5),t||e.box(r*.032,u+6e-4,0,.0016,s,.012,n,35e-5);e.box(0,o+s,0,a-.001,.001,.012,r),vc(e,t,o,i)}var bc=[[-.053,-.034],[.053,-.034],[0,.01]],xc=[[-.055,-.029],[.055,-.029]],Sc=.00305,Cc=[0,Math.PI,0];function wc(e,t,n,r){let i=new me;i.absarc(t,n,Sc+r,0,Math.PI*2),e.holes.push(i)}function Tc(){let e=[[2.26,-2.55,0,.12],[2.34,-2.42,0,.2],[2.34,-2.22,0,.35],[2.24,-2.12,0,.48],[1.98,-2.12,.34,.21],[1.9,-2.04,.42,.35],[1.9,-1.25,.42,.8],[1.82,-1.08,.39],[1.63,-.97,.27],[1.32,-.94],[.68,-.96],[.45,-1.02]],t=[],n=[],r=[],i=[];for(let[a,o,s=0,c=1]of e){let e=t.length/3;for(let l=0;l<48;l++){let u=l*Math.PI*2/48,d=a-s*Math.max(0,Math.cos(6*u)),f=d*Math.cos(u),p=d*Math.sin(u);if(t.push(f,p,o),i.push(c,c,c),r.push(.5+f/5,.5+p/5),e){let t=e+l,r=e+(l+1)%48;n.push(t-48,r-48,t,t,r-48,r)}}}let a=t.length/3;t.push(0,0,-1.03),i.push(1,1,1),r.push(.5,.5);for(let e=0;e<48;e++)n.push(a-48+e,a-48+(e+1)%48,a);let o=new _t;return o.setAttribute(`position`,new U(t,3)),o.setAttribute(`uv`,new U(r,2)),o.setAttribute(`color`,new U(i,3)),o.setIndex(n),o.computeVertexNormals(),o.scale(.001,.001,.001)}var Ec=new Y({name:`gamebit`,color:`#aba89b`,metalness:.84,vertexColors:!0,roughness:.35}),Dc=Tc(),Oc=new Te([new V(.00302,-65e-5),new V(.00292,-.0025),new V(0,-.0025)],36).rotateX(Math.PI/2);function kc(e,t,n,r,i){let a={depth:.0067,bevelThickness:75e-5,bevelSize:68e-5,bevelSegments:2,curveSegments:18},o=n?-1:1,s=n?bc:xc,c=92e-5,l=c+a.depth+a.bevelThickness;e.put(new Xe(t,{...a,curveSegments:4}),r,0,0,-o*c,n?void 0:Cc);for(let[e,n]of s)wc(t,o*e,n,a.bevelSize);if(e.put(new Xe(t,a),r,0,0,o*c,n?Cc:void 0),n)for(let[t,n,i]of[[-.053,.014,.11],[.017,.086,.111]]){let o=45e-5,c=n/2-o,l=i/2-o,u=new ge([new V(-c,l),new V(c,l),new V(c,-l),new V(-c,-l)]);u.closePath();for(let[e,n]of s)Math.abs(e-t)<c&&wc(u,t-e,n-.011,o);e.put(new Xe(u,{...a,depth:8e-4,bevelThickness:o,bevelSize:o}),r,t,.011,-.0084,Cc)}for(let[t,r]of s){let a=o*(n?.00965:l);e.put(Oc.clone(),i,t,r,a,n?Cc:void 0),e.put(Dc.clone(),Ec,t,r,a,[0,n?Math.PI:0,t*71+r*43])}}function Ac(e){let t=c(1024,1024,t=>{let n=f(e);t.fillStyle=`#000`,t.fillRect(0,0,1024,1024),t.translate(512,512),t.lineCap=`round`,t.strokeStyle=`#fff`,t.fillStyle=`#fff`;for(let e=0;e<46;e++){let r=e<14?491+n()*20:e<23?163+n()*24:195+n()*273,i=n()*6.28,a=.06+n()**2*1.6;for(let e=0;e<6;e++)t.beginPath(),t.arc(0,0,r+n()**2*8,i+n()*a*.55,i+a),t.globalAlpha=.08+n()**3*.57,t.lineWidth=.38+n()*1.15,t.stroke()}for(let e=0;e<62;e++){t.save(),t.rotate(n()*6.28),t.translate(196+n()*286,0),t.rotate(n()*Math.PI);let e=19+n()**3*285;for(let r=0;r<5;r++)t.globalAlpha=r?.06+n()*.19:.41+n()*.55,t.lineWidth=r?.68:1.45,t.beginPath(),t.moveTo(-e*.52,0),t.quadraticCurveTo(0,-3,e*(.1+n()*.52),2),t.stroke(),t.translate(0,1+n()*5);t.restore()}for(let[e,r]of[[.63,471],[.94,485],[3.6,456],[4.44,187]]){t.save(),t.rotate(e+n()*.38),t.translate(r,0),t.rotate(n()-.5),t.scale(1,.78);let i=t.createRadialGradient(-28,7,6,-28,7,102);i.addColorStop(0,`#ffffff0a`),i.addColorStop(.45,`#ffffff96`),i.addColorStop(1,`#ffffff00`),t.strokeStyle=i,t.fillStyle=i,t.globalAlpha=.31,t.fillRect(-137,-113,244,233);for(let e=1;e<=30;e++)t.beginPath(),t.ellipse(8,e*.24,4.2*e,3.7*e,-.2,.7+n(),4.8+n()),t.lineWidth=1.5+n(),t.globalAlpha=.35+n()*.62,t.stroke();t.restore()}for(let e=0;e<3500;e++){let e=.6+n()**5*2.6;t.globalAlpha=.18+n()*.74,t.fillRect(n()*1024-512,n()*1024-512,e,e*.77)}});return t.colorSpace=``,t}function jc(e){let t=new K;t.name=`Installation CD-ROM`;let n=(e,n,r,i=0)=>{let a=new Z(new Tt(e,n,160),r);a.position.z=i,t.add(a)},r=new Y({color:`#caf0eb`,metalness:.64,roughness:.19,side:2});for(let e of[.06,.0075,.019]){let n=new Z(new Nt(e,e,.0012,160,1,!0),r);n.rotation.x=Math.PI/2,t.add(n)}n(.0075,.019,new at({color:`#d3edff`,roughness:.14,metalness:.36,transparent:!0,opacity:.34,depthWrite:!1,side:2}));for(let e of[.0075,.0087,.014,.016,.0186,.0596])n(e,e+36e-5,r,61e-5);let i=Ac(238),a=c(768,768,()=>{});function o(e){let t=a.image.getContext(`2d`);if(t.save(),t.imageSmoothingQuality=`high`,t.fillStyle=`#142739`,t.fillRect(0,0,768,768),e){t.save(),t.beginPath(),t.arc(384,384,328,0,Math.PI*2),t.clip(),t.drawImage(e,9,14,750,481,142,8,484,269),t.drawImage(e,9,476,750,402,167,502,434,220);let n=t.createLinearGradient(0,0,0,768);for(let[e,t]of[[0,`#0a234800`],[.289,`#0a234800`],[.358,`#142739`],[.655,`#142739`],[.694,`#14273900`],[1,`#14273900`]])n.addColorStop(e,t);t.fillStyle=n,t.fillRect(0,0,768,768);let r=t.createLinearGradient(0,0,768,0);for(let[e,t]of[[0,`#142739`],[.19,`#142739`],[.29,`#14273900`],[.71,`#14273900`],[.81,`#142739`],[1,`#142739`]])r.addColorStop(e,t);t.fillStyle=r,t.fillRect(0,0,768,310);let i=t.createLinearGradient(167,0,601,0);i.addColorStop(0,`#142739`),i.addColorStop(.105,`#14273900`),i.addColorStop(.895,`#14273900`),i.addColorStop(1,`#142739`),t.fillStyle=i,t.fillRect(0,490,768,278),t.restore()}t.strokeStyle=`#d7bc79`,t.lineWidth=2;for(let e of[133,139,329,334,367])t.beginPath(),t.arc(384,384,e,0,7),t.stroke();t.textAlign=`center`,t.fillStyle=`#fae5b5`,e||(t.font=`italic bold 86px Georgia,serif`,t.fillText(`Ragnarok`,384,170),t.font=`bold 28px Georgia,serif`,t.fillText(`O N L I N E`,384,213)),t.font=`bold 23px monospace`,t.fillText(`PC`,165,381),t.fillText(`CD-ROM`,603,381),t.font=`bold 15px Arial`,t.fillText(`INSTALLATION`,165,407),t.fillText(`RO • 01`,603,407),t.save(),t.translate(384,384),t.fillStyle=`#c4d3d4`;let n=`COMPACT DISC   •   DATA TRACK   •   DO NOT PLAY IN AN AUDIO CD PLAYER   •   `.repeat(2);t.font=`18px monospace`;for(let e of n)t.fillText(e,0,-343),t.rotate(2*Math.PI/n.length);t.restore();let r=f(964);t.save(),t.translate(384,384),t.fillStyle=`#e4d9b599`;for(let e=0;e<960;e++){let n=e%3?375-r()**3*23:123+r()**4*25;t.rotate(r()*6.28),t.fillRect(n,0,1+r()*3,1+r()**4*6)}t.restore(),t.globalCompositeOperation=`screen`,t.globalAlpha=.88,t.drawImage(i.image,0,0,768,768),t.restore(),a.needsUpdate=!0}o(),e?.then(e=>{e&&o(e)});let s=c(1024,64,e=>{e.fillStyle=`#afafaf`,e.fillRect(0,0,1024,64);let t=f(231);e.fillStyle=`#161616`;for(let n=0;n<110;n++)e.fillRect(175+t()*510,6,1+t()*3,33);e.font=`bold 21px monospace`,e.fillText(`RO-PC  01  0702   IFPI`,708,35)});n(.019,.0597,new Ot({uniforms:{matrixCode:{value:s},wear:{value:Ac(9821)}},vertexShader:`
      varying vec2 p;
      varying vec3 eye;
      void main(){
        p=position.xy;
        vec4 v=modelViewMatrix*vec4(position,1.);
        eye=(-v.xyz)*mat3(modelViewMatrix);
        gl_Position=projectionMatrix*v;
      }`,fragmentShader:`
      varying vec2 p;
      varying vec3 eye;
      uniform sampler2D matrixCode;
      uniform sampler2D wear;
      vec3 streak(vec2 d,vec2 ray,float intensity){
        // Each track acts as a circular diffraction grating. Resolve the
        // angular separation along the groove and across it independently.
        float q=dot(d,ray);
        float t=dot(vec2(-d.y,d.x),ray);
        float x=abs(q)+.36*t;
        vec3 bands=.5+.5*cos(vec3(0.,2.1,4.2)+15.*x+5.*t);
        return intensity*pow(clamp(bands,0.,1.),vec3(2.1))*exp(-11.*t*t);
      }
      void main(){
        vec3 v=normalize(eye);
        vec2 d=normalize(p);
        float r=length(p)*1000.;
        vec2 ray=reflect(-v,vec3(0,0,1)).xy;
        vec3 silver=vec3(.23,.28,.32)+vec3(.205,.24,.25)*sin(d.x*5.+ray.y*6.+d.y*2.);
        silver+=vec3(.9,.97,1.)*exp(-30.*abs(dot(ray+d*.19,vec2(.73,.64))+.13));
        vec3 colour=silver+streak(d,ray+vec2(.86,.46),1.54)+streak(d,ray+vec2(-.55,.76),.95)+streak(d,ray+vec2(.32,-.92),.58);
        // Warm tube and cool window panes reflected in the metal below the lacquer.
        vec2 q=ray+vec2(.72*p.x,1.2*p.y);
        float pane=exp(-pow(abs(6.*(q.x-.24)),4.))*exp(-pow(abs(3.6*(q.y+.1)),4.));
        float bars=smoothstep(0.,.028,abs(q.x-.27))*smoothstep(0.,.017,abs(q.y+.105));
        colour+=pane*bars*vec3(.43,.56,.65);
        colour+=vec3(1.,.85,.56)*exp(-48.*abs(q.y+.46*q.x+.21));
        colour*=.94+.044*sin(r*22.)+.022*sin(r*53.);
        if(r<23.5 || r>58.4)colour=silver*1.34;
        if(r<22.2)colour*=.32+texture2D(matrixCode,vec2(atan(d.y,d.x)/6.283185+.5,(r-19.)/3.2)).r;
        if(abs(r-23.4)<.18 || abs(r-57.9)<.11 || abs(r-24.)<.09)colour*=.42;
        // Scratched polymer scatters the spectrum. The marks stay in disc
        // space while the two long light sources sweep through them.
        float scuff=texture2D(wear,.5+p/.12).r;
        vec2 light=ray+vec2(.65,.18);
        float glint=pow(abs(dot(d,light))/max(length(light),.001),8.);
        float haze=clamp(scuff*1.94,0.,1.);
        colour=mix(colour,vec3(.085,.113,.14),haze*.9);
        colour+=vec3(.91,.97,1.)*haze*(.14+1.1*glint+.6*pane);
        gl_FragColor=vec4(colour,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}),6e-4);let l=new Tt(.019,.05965,160),{position:u,uv:d}=l.attributes;for(let e=0;e<u.count;e++)d.setXY(e,.5-u.getX(e)/.12,.5+u.getY(e)/.12);let p=new Z(l,new Y({map:a,bumpMap:i,bumpScale:-42e-6,side:1,metalness:.32,roughness:.31}));return p.position.z=-6e-4,t.add(p),t}function Mc(e,t,n){let r=new O,i=new Map,a=new Map;for(let t of e)for(let e of t.children){let t=e.material;i.has(t)||i.set(t,fc(t)),a.set(e,t)}r.environmentIntensity=1.06;let o=new k(31,1,.01,5);r.add(new T(`#fff6dd`,`#a2c7cd`,1.21));for(let[e,t,n,i,a]of[[-2,3,4,`#fff2d7`,1.96],[3,1,-2,`#ffbb5d`,4],[-4,-1,1,`#9fe8ff`,1.4]]){let o=new A(i,a);o.position.set(e,t,n),r.add(o)}let s=document.querySelector(`#game-viewer`),c=s.querySelector(`strong`),l=s.querySelector(`[data-reset]`),u=new nt,f=d(),p=d(),m=new se,h=new se,g,_,v,y,b,x,S=0,C;function w(){h.setFromEuler(new Ze(-.12,-.29,.028,`YXZ`))}let E=!1,D=[`ragnarok_online`,`secret_of_mana`,`ogre_battle`,`zelda`,`link_to_the_past`,`mario_3`,`super_metroid`];function j(e,t){!E&&_&&!x&&(e||t)&&(E=!0,Js(C===0?`pc_box_turn`:`cartridge_turn`,D[C]));let n=new se().setFromEuler(new Ze(t,e,0,`YXZ`));h.premultiply(n).normalize()}s.onpointerdown=e=>{e.target.closest(`button`)||b||e.button!==0||(s.setPointerCapture(e.pointerId),b={id:e.pointerId,x:e.clientX,y:e.clientY})},s.onpointermove=e=>{if(b?.id!==e.pointerId)return;let t=2*Math.PI/Math.min(innerWidth*.82,innerHeight*.84);j((e.clientX-b.x)*t,(e.clientY-b.y)*t),b.x=e.clientX,b.y=e.clientY},s.onlostpointercapture=s.onpointercancel=s.onpointerup=e=>{b?.id===e.pointerId&&(b=null)},s.onkeydown=e=>{let t={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];t&&(e.preventDefault(),j(t[0]*.16,t[1]*.16)),e.key===`Home`&&w()},l.onclick=w,s.querySelector(`[data-return]`).onclick=()=>{x=!0},s.oncancel=e=>{e.preventDefault(),x=!0};function M(){for(let e of _.children)e.material=a.get(e);g?.removeFromParent(),v.add(_),u.decompose(_.position,_.quaternion,_.scale),_.updateMatrixWorld(!0),_=null,b=null,y.userData.reading=!1,s.close()}return{refineCover:n,open(a,o){if(!(_||!e[a]||o.userData.reading)){C=a,_=e[a],v=_.parent,y=o,o.userData.reading=!0,_.updateWorldMatrix(!0,!1),u.copy(_.matrix),f.setFromMatrixPosition(_.matrixWorld).applyMatrix4(o.matrixWorldInverse),_.getWorldQuaternion(m).premultiply(o.quaternion.clone().invert()),r.environment??=lc();for(let e of _.children)e.material=i.get(e.material);r.add(_),C===0&&(g??=jc(n()),r.add(g)),c.textContent=t[a],s.showModal(),E=!1,Js(a===0?`pc_box_open`:`cartridge_open`,D[a]),w(),S=0,x=!1}},get inHand(){return _},get focus(){return X.smoothstep(S,0,1)},get readingCamera(){return y},update(e,t,n){if(!_)return;let r=n?1:e/.41;if(S=X.clamp(S+(x?-r:r),0,1),x&&!S)return M();let i=this.focus;o.aspect=t.aspect,o.fov=X.lerp(t.fov,31,i),o.updateProjectionMatrix();let a=C===0&&t.aspect<.77,s=(C===0?a?Math.max(.307,.149/t.aspect):Math.max(.195,.215/t.aspect):.122/Math.min(1,t.aspect))/(1.27*Math.tan(31*Math.PI/360));if(_.position.copy(f).lerp(p.set(0,.004,-s),i),_.quaternion.slerpQuaternions(m,h,i),C===0){let e=X.smoothstep(i,.18,.99);_.position.x-=(a?.019:.069)*e,a&&(_.position.y+=.061*e),g.position.copy(_.position),g.position.z-=.029*(1-e),g.position.x+=(a?.046:.14)*e,g.position.y-=(a?.177:.016)*e,g.quaternion.copy(_.quaternion),g.rotateY(.61*e),g.rotateZ(-.095*e),g.visible=e>0}},render(e){let t=e.autoClear;e.autoClear=!1;try{e.clearDepth(),e.render(r,o)}finally{e.autoClear=t}}}}function Nc(e,t,n,r,i,a){let o=t?.12:.134,s=t?.133:.086,c=o/2,l=s/2,u=t?.008:.003,d=t?.022:.011,f=.0095,p=new ge,m=t?.0014:.0037;p.moveTo(-c,l-m),p.quadraticCurveTo(-c,l,-c+m,l),p.lineTo(c-m,l),p.quadraticCurveTo(c,l,c,l-m),p.lineTo(c,d-l),p.lineTo(c-u,d-l),p.lineTo(c-u,-l+f+68e-5),p.lineTo(-c+u,-l+f+68e-5),p.lineTo(-c+u,d-l),p.lineTo(-c,d-l),p.closePath(),kc(e,p,t,n,i),e.box(0,d/2,0,o-.002,s-d-.002,9e-4,i);let h=o-2*u;if(e.box(0,-l+(f+d)/2,0,h-.001,d-f+8e-4,9e-4,i),yc(e,t,n,i,a,h+.00136,-l,f),t){e.box(-.053,.011,.0088,.014,s-.023,.002,n,7e-4),e.box(.017,.011,.0088,.086,s-.022,.0017,n,6e-4);for(let t of[-1,1])for(let r=0;r<32;r++)e.box(-.036,l-.003-r*.00338,t*.0085,.019,.0021,.0019,n,5e-4);e.box(.013,.035,.0096,.064,.064,.0016,i,7e-4),cc(e,r,a,.013,.035,.01051,.062,.062),e.box(.013,l+9e-4,.001,.062,5e-4,.016,i);let t=new ge;t.moveTo(-.006,0),t.lineTo(.006,0),t.lineTo(0,-.008),t.closePath(),e.put(new Xe(t,{depth:24e-5,bevelSize:31e-5,bevelThickness:27e-5,bevelSegments:1}),n,0,-.034,.00972)}else{e.box(0,.017,.0085,.101,.046,.0016,i,7e-4),cc(e,r,a,0,.017,.0094,.098,.043);for(let t of[-1,1])for(let r=0;r<4;r++)e.box(t*.059,.031-.009*r,.0085,.014,.005,.0019,n,7e-4);e.box(0,-.022,.00859,.083,.025,64e-5,i,28e-5),e.box(0,-.022,.0089,.0818,.0239,8e-4,n,35e-5);for(let t of[-1,1])e.box(0,-.022+t*.0114,.00922,.0808,.0017,.00145,n,65e-5),e.box(t*.049,-.039,.00835,.025,7e-4,65e-5,n,29e-5);e.box(0,-.017,.00932,.056,.0047,5e-4,i,24e-5);for(let t=-7;t<=7;t++)e.box(t*.0036,-.017,.00956,.0029,.00345,72e-5,n,33e-5);let t=new ge;t.moveTo(-.006,0),t.lineTo(.006,0),t.lineTo(0,-.006),t.closePath(),e.put(new Xe(t,{depth:18e-5,bevelSize:32e-5,bevelThickness:24e-5,bevelSegments:2}),n,0,-.023,.00936),e.box(0,.04368,0,.099,33e-5,.0144,i,15e-5),cc(e,r,11+[1,2,4,6].indexOf(a),0,.04391,0,.096,.011,[-g/2,0,0]);for(let t=0;t<3;t++)e.box(0,-.025-t*.0031,-.00863,.076,.0017,.0013,n,61e-5)}cc(e,r,7,t?.012:0,t?-.015:.004,t?-.0098:-.0086,.062,t?.032:.045)}function Pc(e,t,n,r){e.box(0,0,0,.121,.208,.038,n,.0012);for(let i of[-1,1]){e.box(0,i*.104,0,.1216,.0026,.0386,n,6e-4),e.box(0,i*.1026,0,.1207,52e-5,.03875,r),e.box(i*.06025,0,0,.00138,.207,.0384,n,46e-5),cc(e,t,9,i*.061,0,0,.0379,.205,[0,i*g/2,0]),cc(e,t,10,0,i*.1054,0,.119,.0371,[-i*g/2,0,0]);for(let t of[-1,1])e.box(i*.0597,0,t*.019,.00155,.205,96e-5,n,44e-5)}cc(e,t,0,0,0,.01924,.1198,.205),cc(e,t,8,0,0,-.01924,.1198,.205,[0,g,0])}function Fc(e,n,r){let i=new K;i.name=`Kanda game rack`,i.position.set(1.02,1.153,1.482),i.rotation.y=g,e.add(i);let a=new m(i),o=n.cabinet,s=new Y({color:`#697165`,roughness:.73,metalness:.12,map:n.iron.map,emissive:`#7a4b21`,emissiveIntensity:.31});a.box(0,.2,0,.437,.409,.015,o,.007),a.box(0,.2,.009,.425,.386,.008,s,.003);let l=c(256,192,e=>{let t=e.createRadialGradient(132,0,10,132,0,153);t.addColorStop(0,`#ffca72`),t.addColorStop(1,`#140900`),e.fillStyle=t,e.fillRect(0,0,256,192)});a.face(0,.296,.0134,.416,.149,new Re({map:l,blending:2,transparent:!0,depthWrite:!1,opacity:.53}));for(let e of[-1,1]){let t=e*.215;a.box(t,.2,.062,.009,.4,.123,o,.003),a.box(t,.2,.123,.012,.4,.009,o,.003);for(let r of[.012,.39]){a.rod(d(t,r,.126),d(t,r,.13),.004,n.iron,14),a.box(t,r,.1301,.005,8e-4,4e-4,n.gasket,0,[0,0,e*.6]);for(let i=0;i<4;i++)a.box(t+e*.0046,r+(r<.1?1:-1)*(.016+i*.008),.063,.001,.004,.065,n.gasket)}a.box(0,.2+e*.2,.063,.435,.009,.124,o,.003)}a.box(0,.396,.122,.438,.026,.015,o,.004),a.face(.142,.397,.1298,.055,.019,t(`07`,{size:220,paper:`#c9b991`,color:`#403b31`})),a.box(.012,.388,.09,.138,.016,.043,n.iron,.003),a.box(.012,.379,.092,.125,.006,.034,n.berthTube,.002),a.box(.069,.11,.055,.281,.007,.093,o,.002),a.box(0,.222,.062,.421,.008,.113,o,.003);for(let e of[-1,1]){let t=e*.165;a.box(t,.245,.023,.012,.043,.014,n.brass,.003),a.rod(d(t,.229,.023),d(t,.248,.023),.003,n.steel)}a.wire([[-.165,.254,.02],[-.165,.247,.066],[-.16,.246,.088],[-.141,.246,.093],[.141,.246,.093],[.16,.246,.088],[.165,.247,.066],[.165,.254,.02]],.0024,n.brass,12),a.finish();let{ink:u,refineCover:f}=sc(r),p=dc(),h=new Y({color:`#ffbf56`,roughness:.258,metalness:.969,roughnessMap:p,bumpMap:p,bumpScale:14e-6});u.roughnessMap=p,u.bumpMap=p,u.bumpScale=6e-6;let _=new Y({color:`#a29e9c`,roughness:.68,metalness:.06,bumpMap:p,bumpScale:7e-5}),v=new Y({color:`#211e1f`,roughness:.61});return h.name=`plated`,_.name=`cassette`,u.name=`print`,Mc(rc.map((e,t)=>{let n=new K,r=new m(n);n.name=e,n.userData.roomAction=`game-`+t;let[a,o,s,c]=[[-.144,.112,.055,-.055],[-.002,.052,.054,-.14],[.14,.052,.054,-.1],[.078,.295,.06,-.17],[-.002,.16,.054,-.12],[-.079,.295,.052,-.1],[.14,.16,.056,-.16]][t];n.position.set(a,o,s),n.rotation.x=c,t===0?Pc(r,u,new Y({name:`paperboard`,color:`#ae8a6a`,map:p,bumpMap:p,bumpScale:12e-5,roughness:.92}),v):Nc(r,t===3||t===5,t===3?h:_,u,v,t),r.finish();for(let e of n.children)(e.material===h||e.material===_||e.material.name===`paperboard`)&&uc(e.geometry);return i.add(n),n}),rc,f)}function Ic(){let e=f(724),t=c(768,384,(t,n,r)=>{let i=r/2;t.fillStyle=`#d9c6a4`,t.fillRect(0,0,n,i);for(let r=0;r<n;r+=1.7+e()*3.2){t.strokeStyle=e()>.48?`#867258`:`#fcf1d5`,t.globalAlpha=.1+e()*.23,t.lineWidth=.4+e()*.8;let n=e()*i*.65-i*.15;t.beginPath(),t.moveTo(r,n),t.bezierCurveTo(r+1.4,i*.3,r-.9,i*.7,r+e(),n+i*(.4+e())),t.stroke()}t.globalAlpha=1;let a=t.createImageData(n,i);for(let t=0;t<a.data.length;t+=4){let n=(e()+e()-1)*12;a.data[t]=235+n,a.data[t+1]=226+n,a.data[t+2]=203+n,a.data[t+3]=255}t.putImageData(a,0,i)});return new Y({map:t,roughness:1,emissiveMap:t,emissive:`#ead6b4`,emissiveIntensity:.19})}function Lc(e,t,n,r,i){Math.abs(t.getX(n))>.5?e.setY(n,.01+.48*e.getY(n)):e.setXY(n,r,.51+.48*i)}function Rc(e,t,n,r){let i=new Ae(e,t,n,80,1,2),{position:a,normal:o,uv:s}=i.attributes;for(let i=0;i<a.count;i++){let c=a.getX(i),l=a.getY(i),u=a.getZ(i),d=c/e+.5,f=u/n+.5,p=4*d*(1-d),m=1e-4+32e-5*(Math.round(d*80)%4==0)+15e-5*Math.sin(d*41+r);a.setY(i,l-Math.sign(l)*m);let h=18e-5*Math.sin(39*d+r*2.1);l>0&&a.setY(i,l-m-p*(7e-4+8e-4*(1-f))+h),u<0&&a.setZ(i,u+(1-f)*(.0015*p+h+m)),Lc(s,o,i,d,o.getY(i)?f:l/t+.5)}return i.computeVertexNormals(),i}function zc(e){return 1.23*Math.exp(-12*e)-.115*Math.sin(Math.PI*e)-.035*e}function Bc(e,t,n,r,i,a,o){let s=e.geometry,c=new Ae(r,i,a,48,1,26),{position:l,normal:u,uv:d}=c.attributes,f=[],p=[],m=[],h=[0],g=[0];for(let e=1;e<=26;e++){let t=zc((e-.5)/26);h[e]=h[e-1]+Math.cos(t)/26,g[e]=g[e-1]+Math.sin(t)/26}for(let e=0;e<l.count;e++){let t=l.getX(e),s=l.getY(e),c=l.getZ(e),_=X.clamp(.5+n*t/r,0,1),v=Math.round(_*48),y=X.clamp(.5-c/a,0,1),b=Math.round(y*26),x=(v%4==0?38e-5:6e-5)+12e-5*Math.sin(v*1.82+o),S=s+Math.sign(s)*(-x+14e-5*Math.sin(3*y+o)),C=c+x*y;f.push(t,S,C);let w=(1-_)**1.1,T=(2e-4+16e-5*Math.cos(.7*v+o))*(v%4)/3;p.push(t-n*a*g[b]*w,S-Math.sign(s)*(55e-5*w*y+T),C+a*(y-h[b])*w+(.0022*w+T)*y*y),m.push(n*r*_,0,0),Lc(d,u,e,_,Math.abs(u.getY(e))>.5?y:.5+s/i)}l.array.set(p),c.computeVertexNormals();let _=c.attributes.normal.clone();l.array.set(f),c.computeVertexNormals();let v=new U(p,3),y=c.attributes.normal;for(let e=0;e<v.array.length;e++)v.array[e]-=l.array[e],_.array[e]-=y.array[e];return c.morphTargetsRelative=!0,c.morphAttributes.position=[v,new U(m,3)],c.morphAttributes.normal=[_,new U(new Float32Array(_.array.length),3)],e.geometry=c,e.updateMorphTargets(),{pose(i,a){e.morphTargetInfluences[0]=i,e.morphTargetInfluences[1]=a,t.position.x=n*r*a},dispose(){t.position.x=0,e.geometry=s,e.morphTargetInfluences=void 0,e.morphTargetDictionary=void 0,c.dispose()}}}function Vc(e,t,n,r){let i=f(250+r*31),a=[],o=[];for(let r of[!1,!0])for(let s of[-1,1]){let c=.2+i()*.8,l=Math.round(3+c*11);for(let u=0;u<l;u++){let l=s*e*(.46-i()*.056),u=r?t-i()*.002:i()*.002+7e-4,d=n*.5+i()*.003,f=7e-4+i()*.0029*c,p=(r?1:-.35)*f,m=16e-5+19e-5*i(),h=s*Math.min(e/2+45e-5,Math.abs(l)+f*(.35+i())),g=d+(i()-.15)*f,_=a.length/3;a.push(l-m,u,d,l+m,u,d,(l+h)/2-m,u+p*.74,(d+g)/2,(l+h)/2+m,u+p*.74,(d+g)/2,h,u+p,g),o.push(_,_+1,_+2,_+1,_+3,_+2,_+2,_+3,_+4)}}let s=new _t;return s.setAttribute(`position`,new U(a,3)),s.setIndex(o),s.computeVertexNormals(),s}var Hc=36,Uc=18,Wc=1.38,Gc=Array.from({length:37},(e,t)=>zc((t-.5)/Hc));function Kc(e,t,n,r){let i=new _e(1,1,Hc,Uc),a=i.clone();a.setAttribute(`position`,i.attributes.position),a.setAttribute(`normal`,i.attributes.normal);let o=a.attributes.uv;for(let e=0;e<o.count;e++)o.setX(e,1-o.getX(e));let s=new K,c={},l={value:null},u={value:1};for(let e of n){let t=e===`right`,o=new Y({color:16777215,roughness:.95,side:+!t,shadowSide:2});if(t&&(o.onBeforeCompile=e=>{e.uniforms.bookStock=l,e.uniforms.bookInk=u,e.fragmentShader=`uniform sampler2D bookStock;
uniform float bookInk;
`+e.fragmentShader,e.fragmentShader=e.fragmentShader.replace(`#include <map_fragment>`,`
          #ifdef USE_MAP
            vec4 impression = texture2D(map, vMapUv);
            if (bookInk < 1.0) {
              vec2 grain = floor(vMapUv * vec2(800.0, 1140.0));
              float fibre = fract(sin(dot(grain, vec2(31.17, 17.43))) * 4375.73);
              float path = (1.0 - vMapUv.y) * 0.81 + vMapUv.x * 0.09 + fibre * 0.036;
              float wet = smoothstep(path, path + 0.064, bookInk);
              impression.rgb = mix(texture2D(bookStock, vMapUv).rgb, impression.rgb, wet);
            }
            diffuseColor *= impression;
          #endif
        `)},o.customProgramCacheKey=()=>`room07-letterpress`),n.length===2){let n={value:null};o.userData.reverseInk=n;let i=o.onBeforeCompile.bind(o);o.onBeforeCompile=e=>{i(e),e.uniforms.bookReverse=n,e.uniforms.bookWindow={value:r},e.uniforms.reverseDensity=t?{value:1}:u,e.fragmentShader=`uniform sampler2D bookReverse;
uniform vec3 bookWindow;
uniform float reverseDensity;
`+e.fragmentShader.replace(`#include <lights_fragment_end>`,`
            #include <lights_fragment_end>
            #ifdef USE_MAP
              vec3 incoming = (viewMatrix * vec4(bookWindow, 1.0)).xyz + vViewPosition;
              float incidence = max(0.0, -dot(normal, normalize(incoming)));
              vec3 reverseInk = texture2D(bookReverse, vec2(1.0-vMapUv.x, vMapUv.y)).rgb;
              // The second impression absorbs scattered light within the stock.
              reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, .90, .72)
                * incidence * mix(.055, .32, mix(.85, dot(reverseInk, vec3(.21,.72,.07)), reverseDensity));
            #endif
          `)},o.customProgramCacheKey=()=>`room07-thin-paper-`+e}c[e]=o;let d=new Z(t?i:a,o);d.frustumCulled=!1,d.castShadow=e===n[0],d.receiveShadow=!0,s.add(d)}function d(n,r=0,o=0,s=0){let c=i.attributes.position,l=(t-.0075)/Hc,u=Math.sin(n)/Math.sin(Wc);for(let i=0;i<=Uc;i++){let a=i/Uc,d=0,f=-.0038;for(let p=0;p<=Hc;p++){let m=p/Hc;if(p){let e=n-Gc[p]*u+r*(.2+.85*m+.18*a*m);d-=l*Math.sin(e),f-=l*Math.cos(e)}let h=(85e-5+55e-5*Math.sin(m*Math.PI)+.0013*m**3*a**3)*Math.abs(Math.sin(n)),g=s?Math.max(0,.051+.75*(m-1)*(t-.0075)+.66*(a-1)*(e-.0068)):0,_=s?.026/Math.abs(s):0,v=_?g/_:0,y=g-_*Math.sin(v),b=_*(1-Math.cos(v))*Math.sign(s);c.setXYZ(i*37+p,d+.75*y*Math.sin(n)+b*Math.cos(n),(.5-a)*(e-.0068)+.66*y,f-h-o+.75*y*Math.cos(n)-b*Math.sin(n))}}c.needsUpdate=!0,i.computeVertexNormals(),i.boundingSphere&&i.computeBoundingSphere(),a.boundingSphere&&a.computeBoundingSphere()}function f(e,t){let n=c[e];n.map||(n.needsUpdate=!0),n.map=t[e],e===`right`&&(l.value=t.base??t.right);let r=c[e===`right`?`left`:`right`]?.userData.reverseInk;r&&(r.value=t[e])}return{group:s,pose:d,ink:f,develop(e){u.value=e},dispose(){i.dispose(),a.dispose();for(let e of Object.values(c))e.dispose()}}}function qc(e,t){let{h:n,d:r,book:i,blocks:a,boards:o,half:s,copy:c}=e,l=a.map((e,t)=>Bc(e,o[t],t?1:-1,s,n-.006,r-.007,c)),u=new K;u.name=`Printed signatures`,u.position.set(0,n/2,r/2),i.add(u);let d=Kc(n,r,[`left`]),f=Kc(n,r,[`right`]),p=Kc(n,r,[`left`,`right`],t);u.add(d.group,f.group,p.group),p.group.visible=!1;let m,h,g,_,v,y=0,b=0,x=0,S=1,C=1,w=0,T=!1,E=.5,D=.5;function O(){h?.dispose(),h=null,E=D,d.ink(`left`,m),f.ink(`right`,m),p.group.visible=!1;let e=_;_=null,e?.()}function k(e,t,n,r){if(h&&(_=null,O()),x=t?Math.max(0,b*Math.sign(t)):0,y=0,b=0,v=void 0,h=m,C=S,S=h&&t?0:1,m=e,D=n,_=r,!h||!t)return O();g=Math.sign(t),w=0,T=!1;let i=g>0;d.ink(`left`,i?h:m),f.ink(`right`,i?m:h),p.ink(`right`,i?h:m),p.ink(`left`,i?m:h),p.group.visible=!0}function A(e,t,n){h&&!T&&(w=n?1:Math.min(1,w+t/.56),w===1&&O()),n?S=1:h||(S=Math.min(1,S+t/1.05)),C=Math.min(1,C+t/1.05),f.develop(h&&g<0?C:S),p.develop(g>0?C:S);let r=X.smoothstep(w,0,1),i=X.lerp(E,D,r),a=e/Wc;for(let e=0;e<l.length;e++)l[e].pose(a,a*1.32*((e?i:1-i)-.5));u.visible=e>.015;let o=b,s=h||n||a<.99?0:.66*y;b=n?0:X.damp(b,s,16,t),Math.abs(b-s)<.001&&(b=s);let c=v!==e||b!==o;if(c&&(d.pose(-e,0,0,Math.min(0,b)),f.pose(e,0,0,Math.max(0,b)),v=e),!h)return c;let m=X.smoothstep(w,0,.2)*(1-X.smoothstep(w,.28,.85)),_=Math.sin(r*Math.PI);return p.pose(g*e*(1-2*r),g*_*.81,.0013*_+25e-5,g*(m+x*(1-X.smoothstep(w,0,.2)))),!0}return{set:k,hover(e){h||(y=e)},update:A,scrub(e){h&&(T=!0,w=X.clamp(e,w,1))},release(){T=!1},get turning(){return!!h},dispose(){u.removeFromParent();for(let e of l)e.dispose();h?.dispose(),m?.dispose();for(let e of[d,f,p])e.dispose()}}}var Jc=X.smootherstep,Yc=new q(1.14,1.51,.78),Xc=new se().setFromRotationMatrix(new nt().lookAt(new q(.69,1.52,.74),new q(1.566,1.48,.23),Ne.DEFAULT_UP)),Zc=new se().setFromEuler(new Ze(.37,Math.PI+.13,.12,`YXZ`)),Qc=Xc.clone().multiply(Zc);function $c(e,t=[]){let n=new O,r=new T(`#e2e8e4`,`#c6ac8c`,.96),i=new w(`#fff7e8`,.62,0,.84,.82,2);i.castShadow=!0,i.shadow.mapSize.set(1024,1024),i.shadow.camera.near=.025,i.shadow.camera.far=1.4,i.shadow.intensity=.72,i.shadow.bias=-12e-5,i.shadow.normalBias=16e-5,n.add(r,i,i.target);let a=!0,o=new k,s=new q,c=new q,l=new q,u=new se,d=new se,f,p,m,h=0,g,_,v,y,b=new se,x=new Ze(0,0,0,`YXZ`),S=0,C=0,E;function D(){let{book:e,shelf:t,home:n,rest:r,wings:i}=p;t.add(e),e.position.copy(n),e.quaternion.copy(r);for(let e of i)e.rotation.y=0;p.casing.position.z=0,m.dispose(),p=m=null,h=0}function A(n,r){if(p&&p===e.get(n)){g=!1,_=null,v=r;return}let a=!!p;p&&D(),p=e.get(n),p&&(t.find(e=>e.shelf===p.shelf)?.showStack(!1),y=p.book.position.z-p.home.z,m=qc(p,i.position),h=+!!a,f=_=null,v=r,g=!1,C=S=0)}function j(e,t,r){let{book:f,shelf:w,h:T,d:O,rest:k,home:A,wings:j}=p,M=h;h=r?+!g:X.clamp(h+t*(g?-1.45:1.13),0,1);let N=Jc(h,0,.36),P=Jc(h,.31,.98),F=Wc*Jc(h,.38,1);for(let[e,t]of j.entries())t.rotation.y=(e?-1:1)*F;p.casing.position.z=.007*F/Wc,a||=M!==h||m.turning,a=m.update(F,t,r)||a;let I=X.lerp(y,O+.05,N);if(s.copy(A),s.z+=I,h<.31)f.parent!==w&&w.add(f),f.position.copy(s),f.quaternion.copy(k);else{f.parent!==n&&n.add(f),w.updateWorldMatrix(!0,!1),w.getWorldQuaternion(u).multiply(k),l.set(0,T/2,O/2),w.localToWorld(s).add(c.copy(l).applyQuaternion(u)),e.updateWorldMatrix(!0,!1),o.copy(e,!1),e.getWorldPosition(o.position),e.getWorldQuaternion(o.quaternion),P===1&&(o.clearViewOffset(),o.zoom=1),o.fov=X.lerp(e.fov,32,P),o.updateProjectionMatrix();let p=C;C=r?S:X.damp(C,S,13,t),Math.abs(S-C)<1e-4&&(C=S),a||=C!==p;let m=Math.abs(C)*(1-X.smoothstep(o.aspect,.65,.95));x.set(.12,Math.PI+C*(Math.PI/2-Wc),.025,`YXZ`),b.setFromEuler(x),d.copy(Zc).slerp(b,m).invert().premultiply(Qc);let h=Math.tan(X.degToRad(16)),g=.054-.017*Math.abs(C)-.023*m+Math.max(T/((1.63+.25*Math.abs(C))*h),O*(1.09-.51*Math.abs(C)-.085*m)/(o.aspect*h));c.set(C*O*.49,-T*.035,g).applyQuaternion(d).add(Yc),o.position.lerp(c,P),o.quaternion.slerp(d,P),o.updateMatrixWorld(),f.quaternion.slerpQuaternions(u,Qc,P),s.lerp(Yc,P),f.position.copy(s).sub(c.copy(l).applyQuaternion(f.quaternion)),a||=i.target.position.distanceToSquared(s)>1e-12,i.position.set(.24,.23,.27).applyQuaternion(Xc).add(s),i.target.position.copy(s),E=o}if(h===1&&!g&&v){let e=v;v=null,e()}if(h===0&&g){let e=_;_=null,D(),e?.()}}return{hover(t){f=e.get(t)},open:A,print(e,t,n,r){a=!0,m.set(e,t,n,r)},scrub(e){m?.scrub(e)},release(){m?.release()},curlCorner(e){m?.hover(e)},framePage(e){m?.hover(0),S=e,a=!0},close(e){if(!p)return e?.();g=!0,_=e,f=null},update(n,r,i){for(let t of e.values()){if(t===p)continue;let e=t.home.z+(t===f?.022:0),r=i?e:X.damp(t.book.position.z,e,17,n);t.book.position.z=Math.abs(r-e)<4e-5?e:r}p&&j(r,n,i);for(let e of t)e.update(p,f)},get focus(){return Jc(h,.31,1)},get inHand(){return p?.book.parent===n?p.book:null},get readingCamera(){return p?.book.parent===n?o:null},pageAt(e,t,n,r=!1){if(!E||h<.96||g)return 0;let i=new dt;i.setFromCamera(new V((e-n.left)*2/n.width-1,1-(t-n.top)*2/n.height),E);let{book:a,h:o,d:s}=p;a.updateWorldMatrix(!0,!1),i.ray.applyMatrix4(new nt().copy(a.matrixWorld).invert());for(let e of[1,-1]){let t=new q(e*Math.cos(Wc),0,-Math.sin(Wc)),n=new kt().setFromNormalAndCoplanarPoint(t,new q(0,o/2,s/2-.0038)),a=i.ray.intersectPlane(n,new q);if(!a)continue;let c=-e*a.x/Math.sin(Wc),l=.005;if(c>=0&&c<=s+l&&a.y>=-.005&&a.y<=o+l&&(!r||a.y<o*.23&&c>s*.73))return e}return 0},render(e){let t=e.autoClear,r=e.shadowMap.needsUpdate;e.shadowMap.needsUpdate=a,a=!1,e.autoClear=!1,e.clearDepth(),e.render(n,o),e.autoClear=t,e.shadowMap.needsUpdate=r}}}var el=[[`web-design`,`Web Design`,`WEB DESIGN`,`#537e88`],[`game-development`,`Game Development`,`GAME DEV`,`#738579`],[`3d`,`3D`,`3D`,`#939678`],[`procedural-film`,`Procedural Film`,`FILM`,`#a26755`],[`illustration`,`Illustration`,`ILLUSTRATION`,`#ad966e`],[`game-combat`,`Game Combat`,`COMBAT`,`#73828b`],[`ui`,`UI`,`UI`,`#b3a881`],[`video-editing`,`Video Editing`,`EDITING`,`#976e54`],[`media`,`Media`,`MEDIA`,`#799287`],[`codex`,`Codex`,`CODEX`,`#9a8874`],[`workflow`,`Workflow`,`WORKFLOW`,`#79909a`]].map(([e,t,n,r],i)=>({id:e,title:t,spine:n,dye:r,number:i+1}));function tl(e,t,n,r){let i=new Map,a=[],o=n(`materials`,`bookend-ash`),s=new Y({map:o,roughness:.68,emissiveMap:o,emissive:`#ffe9cc`,emissiveIntensity:.65}),c=new Y({color:`#98a69c`,roughness:.61,metalness:.24,normalMap:t.panel.normalMap,normalScale:new V(.055,.055)}),l=n(`materials`,`book-buckram`),u=n(`materials`,`book-spines`);u.wrapS=u.wrapT=rt;let f=new Y({map:u,color:`#fff0d6`,roughness:.94,emissiveMap:u,emissive:`#f3d7ac`,emissiveIntensity:.13}),p=Ic(),h=new Y({color:`#b49974`,roughness:1,side:2});for(let[n,o]of[el.slice(0,5),el.slice(5)].entries()){let u=new K;u.name=n?`Room 07 companion library`:`Room 07 skill library`,u.position.set(...n?[.989,2.017,1.483]:[1.349,1.105,1.484]),u.rotation.y=g,e.add(u);let _=n?.306:.218,v=new m(u);v.box(0,0,.096,_,.009,.189,c,.0028),v.box(0,-.002,.188,_,.014,.004,c,.0015),v.box(0,.114,.006,_,.222,.005,c,.0015);let y=new ge;y.moveTo(.007,.004),y.lineTo(.184,.004),y.lineTo(.184,.025),y.quadraticCurveTo(.095,.104,.016,.221),y.quadraticCurveTo(.008,.231,.007,.218),y.closePath();let b=new Xe(y,{depth:.0018,bevelEnabled:!0,bevelThickness:5e-4,bevelSize:6e-4,bevelSegments:2,curveSegments:12}).rotateY(-g/2);for(let e of[-1,1])v.put(b.clone(),c,e*(_/2-.0016));b.dispose();for(let e of[-1,1]){let n=e*(_/2-.016);v.box(n,-.021,.005,.019,.063,.005,t.iron,.0015),v.rod(d(n,-.045,.007),d(n,-.006,.131),.003,t.steel,10),v.rod(d(n,-.041,.009),d(n,-.041,.012),.003,t.brass,16),v.rod(d(n,.004,.151),d(n,.007,.151),.0035,t.brass,16)}let x=new ge;x.moveTo(.012,.006),x.lineTo(.172,.006),x.lineTo(.172,.117),x.bezierCurveTo(.172,.153,.114,.181,.047,.181),x.lineTo(.012,.181),x.closePath();{let e=_/2-.01,t=new Xe(x,{depth:.009,bevelEnabled:!0,bevelThickness:.0024,bevelSize:.003,bevelSegments:5,curveSegments:20}),n=t.attributes.position,r=t.attributes.uv;for(let e=0;e<n.count;e++){let i=n.getX(e)/.176,a=n.getY(e)/.185,o=n.getZ(e),s=1-Math.abs(t.attributes.normal.getZ(e));r.setXY(e,i+s*o*5.4,a+s*o*2.1)}t.rotateY(-g/2),t.translate(e,0,0),v.put(t,s)}v.finish();let S=_-.045;for(let[e,n]of o.entries()){let a=n.number-1,s=new K;s.name=n.title+` field manual`,s.userData.roomAction=`book-`+n.id;let c=.214+.005*Math.cos(a*1.85),_=S/o.length-.0036,v=.147+.005*Math.cos(a*3);s.position.set(-S/2+(e+.5)*S/o.length,.0055,.095+.0018*Math.cos(a*2)),s.rotation.z=.003*Math.sin(a*2.3),u.add(s);let y=new K;y.name=`Sewn case and headbands`,s.add(y);let b=new m(y),x=new Y({color:n.dye,map:l,normalMap:r.normalMap,normalScale:new V(.16,.16),roughness:.93,emissiveMap:l,emissive:n.dye,emissiveIntensity:.66}),C=[],w=[],T=[],E=(_-.004)/2;for(let e of[-1,1]){let t=new K;t.name=e>0?`Front cover and left signatures`:`Back cover and right signatures`,t.position.set(0,c/2,v/2),s.add(t),C.push(t);let n=new Z(Rc(E,c-.006,v-.007,a),p);n.name=`Cut paper`,n.position.set(e*E/2,0,-v/2),n.castShadow=n.receiveShadow=!0,t.add(n),w.push(n);let r=.003,i=new ge,o=v/2;i.moveTo(-o+r,0),i.lineTo(o-r,0),i.quadraticCurveTo(o,0,o,r),i.lineTo(o,c-r),i.quadraticCurveTo(o,c,o-r,c),i.lineTo(-o+r,c),i.quadraticCurveTo(-o,c,-o,c-r),i.lineTo(-o,r),i.quadraticCurveTo(-o,0,-o+r,0);let l=new Xe(i,{depth:.0018,bevelEnabled:!0,bevelSize:3e-4,bevelThickness:3e-4,bevelSegments:2,curveSegments:5}),u=l.attributes.position,d=l.attributes.uv;for(let e=0;e<u.count;e++)d.setXY(e,.5+u.getX(e)/v,u.getY(e)/c);l.rotateY(-g/2),l.translate(e*(_/2-.001)+9e-4,-c/2,-v/2);let f=new Z(l,x);f.castShadow=f.receiveShadow=!0,t.add(f),T.push(f)}b.box(0,c/2,v/2-.002,_,c,.008,x,.0036),b.put(Vc(_,c,v,a),h);let D=[],O=[],k=[];for(let e=0;e<=16;e++){let t=e/16,n=(t-.5)*1.92,r=Math.sin(n)*_*.5/Math.sin(.96),i=v/2+.0025+.004*(Math.cos(n)-Math.cos(.96));if(D.push(r,.001,i,r,c-.001,i),O.push((a+.004+.992*t)/el.length,.001,(a+.004+.992*t)/el.length,.999),e<16){let t=2*e;k.push(t,t+2,t+1,t+2,t+3,t+1)}}let A=new _t;A.setAttribute(`position`,new U(D,3)),A.setAttribute(`uv`,new U(O,2)),A.setIndex(k),A.computeVertexNormals(),b.put(A,f);for(let e of[.0021,c-.0021])b.rod(d(-_*.41,e,v/2-.003),d(_*.41,e,v/2-.003),.0014,t.brass,8);b.finish(),i.set(n.id,{book:s,shelf:u,wings:C,blocks:w,boards:T,half:E,copy:a,casing:y,h:c,d:v,home:s.position.clone(),rest:s.quaternion.clone()})}a.push(nl(u,o.map(e=>i.get(e.id))))}return $c(i,a)}function nl(t,n){let r=new K;r.name=`Shelved bindings`,t.updateWorldMatrix(!0,!0);let i=t.matrixWorld.clone().invert(),a=new Map;for(let{book:e}of n)e.traverseVisible(e=>{if(!e.isMesh)return;let t=[e.material.uuid,!!e.geometry.index,e.castShadow,e.receiveShadow,e.renderOrder].join(`/`);a.has(t)||a.set(t,[]),a.get(t).push(e)});for(let t of a.values()){let n=t.map(e=>e.geometry.clone().applyMatrix4(new nt().multiplyMatrices(i,e.matrixWorld))),a=e(n);for(let e of n)e.dispose();let o=t[0],s=new Z(a,o.material);s.castShadow=o.castShadow,s.receiveShadow=o.receiveShadow,s.renderOrder=o.renderOrder,s.raycast=(e,n)=>{for(let r of t)r.raycast(e,n)},r.add(s)}t.add(r),r.visible=!1;function o(e){if(r.visible!==e){r.visible=e;for(let{book:t}of n)t.visible=!e}}return o(!0),{shelf:t,showStack:o,update(e,r){o(e?.shelf!==t&&r?.shelf!==t&&n.every(({book:e,home:t})=>e.position.z===t.z))}}}var rl={asahi:`Asa lager`,cola:`Cola`,tea:`Green Tea`};function il(e){let t=new F(1,1);t.type=Ft,t.minFilter=t.magFilter=x;let n={behind:{value:t},liner:{value:e},resolution:{value:new V(1,1)},live:{value:!1}},r=new Ot({uniforms:n,transparent:!0,depthWrite:!1,vertexShader:`
      varying vec3 viewPoint, glassNormal, reflected;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.);
        viewPoint = view.xyz; glassNormal = normalize(normalMatrix * normal);
        vec3 world = (modelMatrix * vec4(position,1.)).xyz;
        reflected = reflect(normalize(world-cameraPosition), normalize(mat3(modelMatrix)*normal));
        gl_Position = projectionMatrix * view;
      }`,fragmentShader:`
      uniform sampler2D behind, liner;
      uniform vec2 resolution; uniform bool live;
      uniform mat4 projectionMatrix;
      varying vec3 viewPoint, glassNormal, reflected;
      void main() {
        vec3 incident=normalize(viewPoint), n=normalize(glassNormal);
        float facing=clamp(-dot(incident,n),0.,1.);
        vec3 through=refract(incident,n,1./1.49);
        vec3 exitPoint=viewPoint+through*(.006/max(.2,-dot(through,n)));
        vec4 projected=projectionMatrix*vec4(exitPoint,1.);
        vec2 uv=clamp(.5+.5*projected.xy/projected.w,.5/resolution,1.-.5/resolution);
        vec3 dir=normalize(reflected);
        vec2 envUV=vec2(atan(dir.z,dir.x)*.15915494+.5,asin(clamp(dir.y,-1.,1.))*.31830989+.5);
        vec3 coat=texture2D(liner,envUV).rgb;
        float fresnel=.039+.961*pow(1.-facing,5.);
        vec3 transmitted=live ? texture2D(behind,uv).rgb : coat;
        gl_FragColor=vec4(mix(transmitted*vec3(.956,.989,.975),coat,fresnel),live ? 1. : .23);
      }`});return r.onBeforeRender=e=>{let r=e.getRenderTarget();n.live.value=!!r?.depthTexture&&!r.samples,n.live.value&&((t.image.width!==r.width||t.image.height!==r.height)&&(t.dispose(),t.image={width:r.width,height:r.height},t.needsUpdate=!0,n.resolution.value.set(r.width,r.height)),e.copyFramebufferToTexture(t))},r}function al(e,t,n,r,i,a){let o=new K;o.name=rl[n],o.userData.roomAction=`drink-`+n,e.add(o),o.position.set(r,.353,.105);let s=new m(o),c=i(`materials`,`can-`+(n===`asahi`?`asa`:n)),l=new at({map:c,roughness:.34,metalness:n===`asahi`?.69:.26,clearcoat:.78,clearcoatRoughness:.18,envMap:a,envMapIntensity:.82,emissiveMap:c,emissive:16777215,emissiveIntensity:.09}),u=new Y({color:`#c3c9c6`,roughness:.26,metalness:.92,envMap:a});s.put(new Nt(.033,.033,.103,72,1,!0,Math.PI),l,0,.062,0),h(s,[[.022,0],[.028,.002],[.032,.009],[.033,.011]],0,0,0,u,72),h(s,[[.033,.113],[.032,.117],[.028,.121],[.028,.124],[.026,.125],[.025,.122],[0,.122]],0,0,0,u,72);let d=new G(.006,.0017,6,16);d.scale(.74,1.3,1),s.put(d,u,0,.124,.001,[Math.PI/2,0,0]),s.oval(0,.1226,-.01,.009,5e-4,.006,t.iron),s.oval(0,.124,-.004,.0024,.0012,.0024,u);let p=new at({color:`#c1d4cb`,metalness:.14,roughness:.08,transparent:!0,opacity:.48,depthWrite:!1,envMap:a}),g=f(n.length+179),_=new I(new Qe(1,7,5),p,70),v=new Ne;for(let e=0;e<_.count;e++){let t=g()*Math.PI*2,n=38e-5+g()**2*.0011;v.position.set(.033*Math.sin(t),.014+g()*.096,.033*Math.cos(t)),v.rotation.y=t,v.scale.set(n,n*1.25,n*.53),v.updateMatrix(),_.setMatrixAt(e,v.matrix)}return o.add(_),s.finish(),o}function ol(e,n,r,i){let a=new K;a.name=`Under-bench refrigerator`,a.userData.roomAction=`fridge`,a.position.set(1.253,.021,.78),a.rotation.y=-Math.PI/2,e.add(a);let o=new m(a),s=c(256,128,(e,t,n)=>{let r=e.createLinearGradient(0,0,0,n);for(let[e,t]of[[0,`#f5fff5`],[.28,`#bfd8d7`],[.56,`#738d89`],[.71,`#b8c9bd`],[1,`#4b605d`]])r.addColorStop(e,t);e.fillStyle=r,e.fillRect(0,0,t,n),e.fillStyle=`#283130`,e.fillRect(42,32,98,67),e.fillStyle=`#fffcef`,e.fillRect(164,21,67,8)});s.mapping=303;let l=new at({envMap:s,clearcoat:.62,clearcoatRoughness:.22,color:`#c1cbc0`,roughness:.32,metalness:.04,emissive:`#759e9a`,emissiveIntensity:.16});for(let e of[-1,1])o.box(e*.322,.37,0,.045,.72,.51,n.cabinet,.009),o.box(e*.295,.37,0,.012,.66,.48,l,.004);o.box(0,.37,-.236,.61,.67,.036,l,.008),o.box(0,.705,0,.65,.047,.51,n.cabinet,.009),o.box(0,.085,0,.65,.14,.5,n.iron,.008),o.box(0,.156,0,.6,.014,.46,l,.004);let u=il(s),d=new at({color:`#bfd5c9`,envMap:s,roughness:.22,clearcoat:.7});for(let e of[.345,.548]){for(let t of[-1,1])o.box(t*.284,e-.008,-.012,.027,.02,.415,l,.006),o.box(t*.293,e-.039,-.01,.016,.017,.34,l,.005);o.box(0,e,-.014,.584,.016,.414,u,.003),o.box(0,e,.193,.584,.019,.011,d,.003)}for(let e=0;e<18;e++)o.box(-.251+e*.029,.074,.257,.017,.031,.006,n.gasket,.002);let f=new Re({color:`#c5e7df`});o.box(0,.657,-.208,.238,.012,.009,f,.003);for(let e=0;e<8;e++)o.box(-.109+e*.031,.605,-.215,.015,.005,.008,n.gasket,.001);for(let e=0;e<7;e++){let t=.189+e*.06;o.box(0,t,-.211,.49,.011,.018,l,.004)}o.box(.014,.193,-.203,.062,.007,.006,n.gasket,.002),o.finish();let p=a.children.filter(e=>e.material===u);p.forEach(e=>{e.visible=!1});let h=new K;h.position.set(-.328,0,.254),a.add(h),h.userData.roomAction=`fridge`;let g=new m(h);g.box(.328,.419,0,.657,.595,.047,n.cabinet,.014),g.box(.328,.419,-.026,.624,.561,.014,n.gasket,.009),g.box(.328,.419,-.035,.593,.537,.015,l,.009),g.wire([[.538,.62,.023],[.538,.614,.049],[.602,.614,.049],[.602,.62,.023]],.009,n.steel,10),g.face(.145,.597,.024,.176,.042,t(`冷蔵  /  COLD`,{paper:`#2c3934`,color:`#d5d4b2`})),g.finish();let _=new K;_.visible=!1,a.add(_);let v=Object.fromEntries(Object.keys(rl).map((e,t)=>[e,al(_,n,e,(t-1)*.154,r,s)])),y=c(96,96,(e,t,n)=>{let r=e.createRadialGradient(t/2,n/2,0,t/2,n/2,t/2);for(let[e,t]of[[0,.54],[.54,.5],[.67,.28],[.82,.09],[1,0]])r.addColorStop(e,`rgba(23,32,27,`+t+`)`);e.fillStyle=r,e.fillRect(0,0,t,n)}),b=new Re({map:y,transparent:!0,depthWrite:!1}),x=new _e(.101,.101),S=new Map;for(let e of Object.values(v)){let t=new Z(x,b);t.rotation.x=-Math.PI/2,t.position.copy(e.position),t.position.y+=6e-4,t.renderOrder=2,t.raycast=()=>{},_.add(t),S.set(e,t)}let C=new K;C.name=`Cold-chain label`,C.userData.roomAction=`file-tea`,C.position.set(.154,.384,.052),_.add(C);let w=new m(C);w.box(0,0,0,.055,.051,.002,n.chalk,.001),w.face(0,0,.0011,.053,.048,t(`V / 冷蔵`,{paper:`#d0c3a0`,color:`#38423c`})),w.finish(),C.visible=!1;let T=new Map(Object.values(v).map(e=>[e,e.position.clone()])),E=!1,D=null;return{hinge:h,get open(){return E},get teaExposed(){return E&&D===v.tea},action(e){return(D===v[e]?`Return `:`Take `)+rl[e]},toggle(){return E=!E,a.userData.roomAction=E?`inspect`:`fridge`,E&&(_.visible=!0,i?.()),E?`Fridge open · select a can`:`Fridge closed`},take(t){let n=v[t];return!n||!E&&n!==D?`Open the fridge first`:(C.visible=n===v.tea&&D!==n,D&&(_.add(D),S.get(D).visible=!0,D.position.copy(T.get(D)),D.rotation.set(0,0,0)),n===D?(D=null,rl[t]+` returned`):(D=n,S.get(n).visible=!1,e.add(n),n.position.set(.943,.881,.823),n.rotation.y=-Math.PI/2,rl[t]+` on the workbench`))},update(e,t){let n=E?-1.75:0;if(h.rotation.y===n)return;let r=X.damp(h.rotation.y,n,8,e);h.rotation.y=t||Math.abs(r-n)<.001?n:r,_.visible=E||h.rotation.y!==0,p.forEach(e=>{e.visible=_.visible})}}}var sl=class{constructor(e=.1,t=6){this.maxEdgeLength=e,this.maxIterations=t}modify(e){e.index!==null&&(e=e.toNonIndexed());let t=this.maxIterations,n=this.maxEdgeLength*this.maxEdgeLength,r=new q,i=new q,a=new q,o=new q,s=[r,i,a,o],c=new q,l=new q,u=new q,d=new q,f=[c,l,u,d],p=new J,m=new J,h=new J,g=new J,_=[p,m,h,g],v=new V,y=new V,b=new V,x=new V,S=[v,y,b,x],C=new V,w=new V,T=new V,E=new V,D=[C,w,T,E],O=e.attributes,k=O.normal!==void 0,A=O.color!==void 0,j=O.uv!==void 0,M=O.uv1!==void 0,N=O.position.array,P=k?O.normal.array:null,F=A?O.color.array:null,I=j?O.uv.array:null,L=M?O.uv1.array:null,R=N,z=P,ee=F,B=I,H=L,te=0,ne=!0;function re(e,t,n){let r=s[e],i=s[t],a=s[n];if(R.push(r.x,r.y,r.z),R.push(i.x,i.y,i.z),R.push(a.x,a.y,a.z),k){let r=f[e],i=f[t],a=f[n];z.push(r.x,r.y,r.z),z.push(i.x,i.y,i.z),z.push(a.x,a.y,a.z)}if(A){let r=_[e],i=_[t],a=_[n];ee.push(r.r,r.g,r.b),ee.push(i.r,i.g,i.b),ee.push(a.r,a.g,a.b)}if(j){let r=S[e],i=S[t],a=S[n];B.push(r.x,r.y),B.push(i.x,i.y),B.push(a.x,a.y)}if(M){let r=D[e],i=D[t],a=D[n];H.push(r.x,r.y),H.push(i.x,i.y),H.push(a.x,a.y)}}for(;ne&&te<t;){te++,ne=!1,N=R,R=[],k&&(P=z,z=[]),A&&(F=ee,ee=[]),j&&(I=B,B=[]),M&&(L=H,H=[]);for(let e=0,t=0,s=N.length;e<s;e+=9,t+=6){r.fromArray(N,e+0),i.fromArray(N,e+3),a.fromArray(N,e+6),k&&(c.fromArray(P,e+0),l.fromArray(P,e+3),u.fromArray(P,e+6)),A&&(p.fromArray(F,e+0),m.fromArray(F,e+3),h.fromArray(F,e+6)),j&&(v.fromArray(I,t+0),y.fromArray(I,t+2),b.fromArray(I,t+4)),M&&(C.fromArray(L,t+0),w.fromArray(L,t+2),T.fromArray(L,t+4));let s=r.distanceToSquared(i),f=i.distanceToSquared(a),_=r.distanceToSquared(a);s>n||f>n||_>n?(ne=!0,s>=f&&s>=_?(o.lerpVectors(r,i,.5),k&&d.lerpVectors(c,l,.5),A&&g.lerpColors(p,m,.5),j&&x.lerpVectors(v,y,.5),M&&E.lerpVectors(C,w,.5),re(0,3,2),re(3,1,2)):f>=s&&f>=_?(o.lerpVectors(i,a,.5),k&&d.lerpVectors(l,u,.5),A&&g.lerpColors(m,h,.5),j&&x.lerpVectors(y,b,.5),M&&E.lerpVectors(w,T,.5),re(0,1,3),re(3,2,0)):(o.lerpVectors(r,a,.5),k&&d.lerpVectors(c,u,.5),A&&g.lerpColors(p,h,.5),j&&x.lerpVectors(v,b,.5),M&&E.lerpVectors(C,T,.5),re(0,1,3),re(3,1,2))):re(0,1,2)}}let ie=new _t;return ie.setAttribute(`position`,new U(R,3)),k&&ie.setAttribute(`normal`,new U(z,3)),A&&ie.setAttribute(`color`,new U(ee,3)),j&&ie.setAttribute(`uv`,new U(B,2)),M&&ie.setAttribute(`uv1`,new U(H,2)),ie}};function cl(e,t,n,r=.52){let i=[],a=[],o=[],s=[],c=Math.round(e/.012),l=[];for(let u=0;u<=60;u++)for(let d=0;d<=272;d++){let f=2*d/272-1,p=2*u/60-1,m=Math.max(0,(Math.abs(f)-.73)/.27),h=.73+.27*Math.sqrt(Math.max(0,1-m*m)),_=f*e*.5,v=p*h*t*.5,y=(1-Math.abs(f)**5)*(1-Math.abs(p)**5),b=(f+1)*g*c+.16*Math.sin(p*4.7+f*6.3)+.07*Math.sin(p*12.5-f*8.1),x=(.5+.5*Math.cos(b))**2.05,S=Math.exp(-4.1*(f*f+(p-.12)**2)),C=n*(r+(1.01-r)*y-.13*S)-.0033*ll(f,p)-.0046*x*(1-.36*ll(f,p));if(l.push(x),i.push(_,C,v),a.push(_/.2664,v/.2667),u<60&&d<272){let e=u*273+d,t=e+1,n=e+272+1;o.push(e,n,t,t,n,n+1)}u===0&&s.push(u*273+d)}for(let e=1;e<=60;e++)s.push(e*273+272);for(let e=271;e>=0;e--)s.push(16380+e);for(let e=59;e>0;e--)s.push(e*273);let u=s;for(let[e,c]of[[1.022,r*.9],[1.034,r*.69],[1.032,r*.42],[1.018,.13],[.974,.025]]){let d=[];for(let o of s){d.push(i.length/3);let s=i[3*o],u=i[3*o+2],f=Math.abs(u)/(t/2),p=.0031*l[o]*f**4*Math.sin(g*c/r);i.push(s*e,n*c,u*e-Math.sign(u)*p);let m=(r-c)*n;a.push(a[2*o]+Math.sign(s)*m*(1-f)/.2664,a[2*o+1]+Math.sign(u)*m*f/.2667)}for(let e=0;e<s.length;e++){let t=(e+1)%s.length;o.push(u[e],u[t],d[e],u[t],d[t],d[e])}u=d}let f=new _t;f.setAttribute(`position`,new U(i,3)),f.setAttribute(`uv`,new U(a,2)),f.setIndex(o),f.computeVertexNormals();let p=s.filter((e,t)=>t%6==0).map(e=>d(i[e*3]*1.008,n*r*.7,i[e*3+2]*1.008));return f.userData.welt=new ee(new Ve(p,!0),p.length*2,.00165,8,!0),f}function ll(e,t){return Math.max(Math.abs(e),Math.abs(t))**14}function ul(e,t,n,r,i,a){let o=t+r,s=n+i;return e.moveTo(t+a,n),e.lineTo(o-a,n),e.quadraticCurveTo(o,n,o,n+a),e.lineTo(o,s-a),e.quadraticCurveTo(o,s,o-a,s),e.lineTo(t+a,s),e.quadraticCurveTo(t,s,t,s-a),e.lineTo(t,n+a),e.quadraticCurveTo(t,n,t+a,n),e.closePath(),e}function dl(e,t,n=.0014){return new Xe(e,{depth:t,bevelSize:n,bevelThickness:n,bevelSegments:3,curveSegments:10})}function fl(){let e=new ge;e.moveTo(-.139,-.143),e.quadraticCurveTo(-.182,-.143,-.186,-.105),e.bezierCurveTo(-.195,-.018,-.191,.092,-.172,.126),e.bezierCurveTo(-.15,.163,-.098,.178,-.056,.178),e.lineTo(.056,.178),e.bezierCurveTo(.098,.178,.15,.163,.172,.126),e.bezierCurveTo(.191,.092,.195,-.018,.186,-.105),e.quadraticCurveTo(.182,-.143,.139,-.143),e.closePath(),e.holes.push(ul(new me,-.071,.125,.142,.037,.012));let t=dl(e,.007,.0032),n=new sl(.02,9).modify(t);t.dispose();let{position:r,normal:i}=n.attributes,a=new q;function o(e,t){let n=X.smoothstep(t,-.114,-.065)*(1-X.smoothstep(t,.063,.111)),r=(Math.abs(e)-(.1+.045*t))/.018;return .011-.019*(e/.19)**2+.0045*n*Math.exp(-r*r)}for(let e=0;e<r.count;e++){let t=r.getX(e),n=r.getY(e);r.setZ(e,r.getZ(e)+o(t,n)),a.fromBufferAttribute(i,e),a.x-=a.z*(o(t+2e-4,n)-o(t-2e-4,n))/4e-4,a.y-=a.z*(o(t,n+2e-4)-o(t,n-2e-4))/4e-4,a.normalize(),i.setXYZ(e,a.x,a.y,a.z)}return n}function pl(){let e=new ge;e.moveTo(-.063,0),e.lineTo(.063,0),e.lineTo(.068,.316),e.bezierCurveTo(.068,.35,.03,.344,.03,.37),e.quadraticCurveTo(.034,.397,.013,.397),e.lineTo(-.013,.397),e.quadraticCurveTo(-.034,.397,-.03,.37),e.bezierCurveTo(-.03,.344,-.068,.35,-.068,.316),e.closePath();for(let t of[.121,.23])e.holes.push(ul(new me,-.006,t,.028,.073,.014));for(let t of[.172,.195,.218,.241,.264])e.holes.push(ul(new me,-.051,t,.021,.012,.005));return dl(e,.008)}function ml(){let e=new ge;return e.moveTo(.076,.385),e.lineTo(.182,.385),e.quadraticCurveTo(.242,.385,.242,.454),e.lineTo(.211,.771),e.quadraticCurveTo(.209,.789,.194,.786),e.lineTo(.227,.453),e.quadraticCurveTo(.23,.401,.182,.401),e.lineTo(.076,.401),e.closePath(),dl(e,.015).rotateY(-g/2)}function hl(){return dl(ul(new ge,-.225,-.21,.45,.42,.052),.019,.003).rotateX(-g/2)}function gl(e,t,n){let r=new K;r.name=`Olive moquette operator chair`,r.position.set(.67,.033,.116),r.rotation.y=2.48,e.add(r);let i=new m(r),a=new at({color:`#b29a73`,map:n?.map??null,normalMap:n?.normalMap??null,normalScale:new V(.97,.97),roughness:.98,roughnessMap:n?.surface??null,displacementMap:n?.surface??null,displacementScale:.0048,displacementBias:-.0023,metalness:0,specularIntensity:.22,anisotropy:.46,anisotropyRotation:g/2,sheen:.4,sheenColor:`#ad9d7c`,sheenRoughness:.79});a.name=`Scanned olive ribbed corduroy`,a.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
       // Repeated contact polishes the pile in the middle of the seat and
       // back, while the outward shoulders keep their longer, matte nap.
       float pressure=0.;
       #ifdef USE_MAP
       pressure=exp(-dot(vMapUv*vec2(1.9,2.3),vMapUv*vec2(1.9,2.3)));
       #endif
       roughnessFactor=.71+.26*roughnessFactor-.13*pressure;`)};let o=new Y({color:`#a7a9a0`,map:t.iron.map,metalness:.58,roughness:.5,normalMap:t.steel.normalMap,roughnessMap:t.steel.roughnessMap,normalScale:new V(.14,.14)});o.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <map_fragment>`,`#include <map_fragment>
       #ifdef USE_MAP
       diffuseColor.rgb = diffuse * (.23 + 1.8 * sampledDiffuseColor.rgb);
       #endif`)};let s=o.clone();s.onBeforeCompile=o.onBeforeCompile,s.color.set(`#90988e`),s.roughness=.66;let c=new Y({color:`#393b2c`,roughness:.74}),l=.031,u=new Nt(l,l,.014,26);u.rotateZ(g/2);let f=new I(u,t.rubber,10);f.name=`Twin rolling casters`,f.instanceMatrix.setUsage(W),f.castShadow=f.receiveShadow=!0,r.add(f);let p=[];for(let e=0;e<5;e++){let n=e*2*g/5+.21,r=Math.sin(n),a=Math.cos(n),o=(e,t)=>d(r*e,t,a*e);i.rod(o(.026,.116),o(.212,.075),.021,t.iron,8,.014),i.rod(o(.183,.086),o(.24,.075),.014,t.iron,10,.011),i.rod(o(.232,.045),o(.232,.076),.01,t.steel,16),p.push({pivot:o(.232,.033),heading:n,spin:0})}let h=new Ne;function _(e,t){let n=Math.hypot(e,t),i=Math.atan2(e,t)-r.rotation.y;for(let[e,t]of p.entries()){let r=i-t.heading;t.heading+=Math.atan2(Math.sin(r),Math.cos(r))*(1-Math.exp(-n/.035)),t.spin+=n*Math.cos(i-t.heading)/l;let a=Math.cos(t.heading),o=-Math.sin(t.heading);h.rotation.set(t.spin,t.heading,0,`YXZ`);for(let n=0;n<2;n++){let r=(2*n-1)*.011;h.position.copy(t.pivot),h.position.x+=a*r-.007*Math.sin(t.heading),h.position.z+=o*r-.007*Math.cos(t.heading),h.updateMatrix(),f.setMatrixAt(e*2+n,h.matrix)}}f.instanceMatrix.needsUpdate=!0}_(0,0),f.boundingSphere=new oe(d(0,.033,0),.282),f.boundingBox=new qe(d(-.282,.002,-.282),d(.282,.064,.282)),r.userData.rollCasters=_,i.rod(d(0,.071,0),d(0,.22,0),.033,t.iron,32,.03),i.rod(d(0,.207,0),d(0,.40299999999999997,0),.019,t.steel,36);for(let e=0;e<6;e++)i.rod(d(0,.264+e*.012,0),d(0,.271+e*.012,0),.026,t.gasket,28);i.finish();let v=new K;v.name=`Swivel seat and backrest`,v.position.y=.04,v.rotation.y=1.68,r.add(v);let y=new m(v);y.box(0,.375,0,.159,.043,.167,t.iron,.009),y.wire([[.043,.37,.012],[.108,.364,.025],[.137,.351,.044],[.158,.347,.043]],.006,t.steel,12),y.rod(d(.146,.345,.043),d(.181,.345,.043),.0095,t.rubber,20),y.box(0,.399,0,.391,.028,.361,t.iron,.013),y.box(0,.425,0,.419,.02,.389,c,.009),y.put(hl(),o,0,.405,0);let b=cl(.446,.411,.091,.64);y.put(b.userData.welt,c,0,.424,0),y.put(b,a,0,.424,0);let x=new ge;x.moveTo(-.15,.423),x.lineTo(.15,.423),x.lineTo(.15,.548),x.bezierCurveTo(.137,.55,.143,.516,.118,.516),x.quadraticCurveTo(0,.509,-.118,.516),x.bezierCurveTo(-.143,.516,-.137,.55,-.15,.548),x.closePath(),y.put(dl(x,.008),s,0,0,.224);for(let e of[-.144,.144]){y.put(ml(),o,e+.0075);for(let t of[.545,.6,.655,.71]){let n=.227-(t-.453)*.099;y.rod(d(e,t,n-.0022),d(e,t,n+.002),.0031,s,14)}}y.box(0,.393,.163,.105,.012,.153,s,.004),y.box(0,.408,.235,.113,.04,.016,s,.004),y.put(pl(),s,0,.413,.229);for(let e of[-.058,.058])y.box(e,.597,.23,.005,.234,.013,s,.002);for(let e of[.112,.175])y.rod(d(0,.382,e),d(0,.389,e),.0085,o,6);let S=new K;S.name=`Sprung chair back`,S.position.set(0,.868,.196),S.rotation.x=.095,v.add(S);let C=new m(S);C.put(fl(),o);for(let e of[-.083,.083])C.oval(e,.124,.006,.0028,.0028,.0026,s);let w=cl(.357,.254,.05);C.put(w.userData.welt,c,0,-.011,.009,[-g/2,0,0]),C.put(w,a,0,-.011,.009,[-g/2,0,0]),C.box(0,-.062,.021,.123,.079,.009,o,.004);for(let e of[-.0415,.0415])C.box(e,-.065,.0355,.008,.049,.027,s,.0035);C.rod(d(-.048,-.065,.043),d(.048,-.065,.043),.008,o,28);for(let e of[-.049,.049])for(let t of[-.087,-.036])C.rod(d(e,t,.025),d(e,t,.0265),.0062,s,24),C.oval(e,t,.0266,.0051,.0051,.0016,o),C.box(e,t,.0281,.006,85e-5,3e-4,c,0,[0,0,e>0?.37:-.23]);return C.finish(),y.finish(),S}function _l(e,t,n){let r=`browse`,i=[],a=0,o,s,c=!1,l=new AbortController;function u(t=``){r=`browse`;let n=i[a],o=[`GUESTBOOK  /  Latest notes`,``];n&&(o.push(n.by,n.text),i.length>1&&o.push(`Page ${a+1}/${i.length} · PREV / NEXT`)),t&&o.push(t),o.push(``,`WRITE · REFRESH · BACK`),e(o)}async function d(e=``){s?.abort();let t=new AbortController;s=t,u(e||`Receiving notes…`);try{let n=await fetch(`/api/guestbook`,{cache:`no-store`,signal:t.signal});if(!n.ok)throw Error();let o=await n.json();if(t.signal.aborted||r!==`browse`)return;i=o.flatMap(({alias:e,message:t,posted_at:n})=>{let r=e+`  /  `+new Date(n*1e3).toLocaleDateString();return(t.replace(/\s+/gu,` `).trim().match(/.{1,160}/gu)||[]).map(e=>({by:r,text:e}))}),a=0,u(e||(i.length?``:`Be the first to leave a note.`))}catch{!t.signal.aborted&&r===`browse`&&u(`Couldn’t read notes. Type REFRESH to retry.`)}}function f(t=``){r=`review`;let i=[`GUESTBOOK  /  Review public note`,o.alias||`Visitor`,o.message];t&&i.push(t),c&&o.alias&&n()&&i.push(`Also signing private puzzle stats with this name.`),i.push(`Publish this note? [Y/n]`),e(i)}async function p(t){r=`sending`,e([`GUESTBOOK`,`Sending your note…`]);try{let e=await fetch(`/api/guestbook`,{method:`POST`,headers:{"Content-Type":`application/json`},body:JSON.stringify({...o,signAs:t}),signal:l.signal});if(l.signal.aborted)return;if(!e.ok){f(e.status===429?`Please wait a minute, then try again.`:`Couldn’t send. Press Enter to retry.`);return}o=void 0,d(`Your note is in the guestbook.`)}catch{l.signal.aborted||f(`Couldn’t confirm delivery. Press Enter to retry.`)}}function m(){r=`message`,e([`GUESTBOOK  /  Write a public note`,`Enter your note (up to 400 characters).`,`/CANCEL to discard.`],o?.message||``)}return{open:d,commands(){if(r===`browse`){let e=[`WRITE`,`REFRESH`,`BACK`];return a+1<i.length&&e.push(`NEXT`),a>0&&e.push(`PREV`),e}if(r===`review`){let e=[`YES`,`NO`,`EDIT`,`CANCEL`];return o.alias&&n()&&e.push(c?`UNSIGN`:`SIGN`),e}return r===`sending`?[]:[`CANCEL`]},get writingText(){return r===`message`||r===`name`},close(){l.abort(),s?.abort()},submit(l){let h=l.trim(),g=h.replace(/^\//,``).toUpperCase();if(r!==`sending`){if(h.toUpperCase()===`/CANCEL`||r===`review`&&g===`CANCEL`)o=void 0,d();else if(r===`message`){if(!h){m();return}o={message:h,alias:o?.alias||``,id:crypto.randomUUID()},r=`name`,e([`GUESTBOOK  /  Signature`,`Type a display name, or press Enter for Visitor.`,`/CANCEL to discard.`],o.alias)}else if(r===`name`){if(h.length>32){e([`Use a name up to 32 characters, or press Enter for Visitor.`],h);return}h!==o.alias&&(c=!1),o.alias=h,f()}else r===`review`?!h||g===`Y`||g===`YES`?p(c&&o.alias?n():void 0):g===`N`||g===`NO`||g===`EDIT`?m():(g===`SIGN`||g===`UNSIGN`)&&o.alias&&n()?(c=g===`SIGN`,f()):f(`Press Enter for yes, or type N to edit.`):g===`WRITE`?(c=!1,s?.abort(),m()):g===`BACK`||g===`EXIT`?t():g===`REFRESH`||g===`GUESTBOOK`?d():(g===`NEXT`&&a+1<i.length&&a++,g===`PREV`&&a>0&&a--,u(i.length?``:`Be the first to leave a note.`))}}}}var vl=[{title:`Saltmere`,subject:`Coastal field observatory`,discipline:`WEB DESIGN  /  THREE.JS`,figure:`WAGASA UMBRELLA`,illustration:`                                 ..:-=+**ox%%#####%#%xo=,                         :-+*ox%@@@@@@@@@@@@@@@@@@@##@##=,                    +oxx%#@@@@@@@@@@@@@@@@@@@@@@@@####%*,                 :+o%x%%%#####@@@@@@@@@@@@@@@@@@#%%#%*:,              .=o%#%%%#####@@@@@@@@@@@@@@@@@##%%%%x+:,            :*%##########@@@@@@@@@@@@@@@@#%%%%%x*-.,          -x#@#####@@@@@@@@@@@@@@@@@@#%%%%xxo*=.,        =%@@##@@##@@@@@@@@@@@@@@@#%%xxxxoo+-.,      =%@@@@#@###@@@@@@@@@@###%xxxxxoo+-:,    -%@@@@@#####@@@@@@@#%%%xxxxxo*+-:,  -o####@@@@@#%###%%%xxxxxxoo*=:=o.,.+xxx%%%%%%%%xxxxxxxooo**=-..    :o=,+ooooxxooxxxooooo*++=:=.           **.,:=+*oo****++=-::.     x-            =o-,                      *=             .o+,                                       +o:,                                        :o=,                                         .**.,                                           =o-,                                ..          .+=.,                            .=**+==-=+*++++++**x*-::--:.,                        -+o%@#oo%%%%%%xxx%%x%%%%%#%%%%%%%=,                    .=*oxoo==*@@@@@@@@@@@@@@@@@@@@@@##%#@@o==-:..,                   .-==-:::..%@@@@@@@@@@@@@@@@@@@#@@@@@#%xo%#x*+=-.,                   ::::.:-::-x#@##%%%#%#%xxxx%x%%xxooo*+*+=----==:.,                    ..::-=:=-+ox+=+=++=o+-:-:--::::::-....`.split(`,`),url:`https://threeui.com/saltmere`,notes:[`Five specimens orbit above a blue-hour woodland.`,`Brush particles off the wagasa or sound the contour map.`]},{title:`Cozy Village Builder`,subject:`From farmstead to castle`,discipline:`GAME DEV  /  WORLD BUILDING`,figure:`WALLED VILLAGE`,illustration:[``,`             :-         .                 :+`,`             +o:     :=o*o*o:             +#*.`,`            .%x+  -*x%x*o*%x-.            x%%-`,`            +@*+..*#%++xx%o=oooo**=-----:=#%x.`,`            x#=-=+*=+ooox+--*oo*oxoxxxxxo%%ox==-:.`,`            o#+oo*+-::::.:+-=*****+*****ox*+**xxxxxo*+=:`,`           .%x****+=+==+=+::*+o##%%xxxoxx**++++***oooox@:`,`          .o%o*+*o*==+---:-*=:+x@@@@@@###xx+*oxxoo+oox*#%.`,`         :o=+***x*=+++***o+-++=%%%#@#@####%x%xx%%%xxxxxx%*`,`        -%*-=*oxo*+----==-.+=--*%%#@@@@#xxxxo%###%xx%%##%o:`,`       -x*=--+%%x+*****+++o=-*+=*%%##@@x**o*+#@@@xoo****+*:`,`      =xo+----x%o**+===++*=--+**ox%%%%#%%%xo%###%xx%%%%x=*.`,`     =oo**+=--o%xxxxx*+=--==-+*++oxx%##########%%%%xxxx==-`,`    -o**o*=++oxox%%#o:=*+++*%x=-=*ooxxx%#@#####xx%%%%#x=-`,`   -oo+xo=--x@%+*+o*::=x%###o===-=o*ooxxx%##%x*ooo***o=*=:.`,`   :**oo++=--x%+=+*---:o%%#%+-==:=+**o%%xoox*++*o*++:---++o=:.`,`    o*oo==--=x@*:---::=x#%%xx+=-+****oxxoo***+*===++:=-  =*oo*=-`,`    =%+o*=-+++x+=-=--*ox%#%o+oo=+oox%x%xoo%*-=++++=*+:     -o%x*.`,`     *%+*=+==**++==x#%xooxoo*==+*o*ooo**xx***+:-==-=.        -+:`,`      ox**+**+*****++**++**++****+*+****++****-:::`,`      .****o************ox******+****o*o**+=-:.`,`        .:--=+**ooooo***o+=+**o**o**+=-:..`,`              ..:--====++=-=**=-::.`,`                            .`],url:`https://x.com/MengTo/status/2127674297443623209`,notes:[`Hunt, farm and gather resources for the village.`,`Build up the settlement until you can raise a castle.`]},{title:`Tideworks`,subject:`Cyberpunk night driving`,discipline:`GAME DEV  /  PROCEDURAL CITY`,figure:`NIGHT DRIVER`,illustration:[``,`                             ::-:-=---=-+*-`,`                     .:-.:-+*%%%%%#%%%xxoox*.`,`                    :*++===+***+*+=+======+-`,`                :++*#@+=o++-:--:+=--====+=++-:.`,`              .*%x***ox%#x=+****xxxx%%%%%ooxoo+-:`,`           -:-x#*=++****+o+*ooo*x**+=----++++x%%xo+:`,`         .-oooo+=%x+-+**-xo+**++o++++++====+=-=*%%xo*-`,`         :==**+=oooxx****x+=+++=*=+++++==++++++=*%%%##=`,`         :==o*oooo*oo=**o%+=++*+o*oooooxx%%%%####%%%x%x`,`         :o-+*xxxxxxxxx*oxxxxxx%%%%%%%%%%%%%%%%%%%%%x%%.`,`         .o-=+**xo**o*ooooxxxxoxxoxxxxxx%%%%%%xxxxxxoo%=`,`         .x-:-+*++*+++==++**oxxxxxxxxxxoooooooooox####%+`,`         .o=..:+*++.:++=+++*oxoxxxooxxx%%##########%%xo=`,`          .-=-..-*+:::++=+=*%#########%%xxxoooooo***++++`,`            .==-.:+----+===+*xxxxoooo***oooo%o=+=++=+--=`,`             .-++..:+-:=-===++=*+=+==+=o#%#%%*-===:=---.`,`               .==::+-:=-----===-+=-=-=-+*oo*-x=:-=---:`,`                 :=:+=:--:--::=-----::::-==+**++::::.`,`                  .=-=:----::::::.:::::-=+++=:.`,`                   .:::-::::::::::::::..:::.`,`                    .-::::::::::...`,`                     :--:::::..`,`                       :-::.`,``],url:`https://x.com/MengTo/status/2126904192682033293`,notes:[`Drive at night through a procedurally built city.`,`The fleet uses procedural car bodies alongside a cast made with Tripo.`]}];function yl(e){let t=e.replace(/\s/g,``).toLowerCase();return vl.find(e=>e.title.replace(/\s/g,``).toLowerCase()===t)}function bl(){return[`ROOM 07  /  PROJECT DIRECTORY`,...vl.map(e=>e.title.padEnd(22)+e.subject),`Type OPEN followed by a project name. VISIT opens its public page.`]}function xl(e){let t=yl(e);return t?[t.title.toUpperCase()+`  /  `+t.subject,...t.notes,`VISIT  /  Open project page`]:[`Choose a name from PROJECTS. Example: OPEN SALTMERE`]}function Sl(e){Js(`project_click`),window.open(e.url,`_blank`,`noopener,noreferrer`)}var Cl=`
  vec3 panelTransmission(vec2 uv) {
    vec2 cell = uv * vec2(480., 270.);
    vec2 footprint = fwidth(cell);
    float rowDetail = 1. - smoothstep(.28, .75, footprint.y);
    float stripeDetail = 1. - smoothstep(.19, .48, footprint.x);
    float rowGap = smoothstep(.31, .49, abs(fract(cell.y) - .5));
    vec3 stripeDistance = abs(fract(cell.x + .5 - vec3(1., 3., 5.) / 6.) - .5);
    vec3 aperture = 1. - smoothstep(vec3(.08), vec3(.24), stripeDistance);
    vec3 phosphors = mix(vec3(1.), .48 + 1.62 * aperture, stripeDetail);
    float gapDepth = mix(.55, .78, 1. - smoothstep(.12, .28, footprint.y));
    return (1. - gapDepth * rowGap * rowDetail) * phosphors;
  }`;function wl(){let e=document.createElement(`canvas`);e.width=1728,e.height=972;let t=e.getContext(`2d`);t.scale(1.5,1.5);let n=new xt(e);n.colorSpace=jt,n.magFilter=x,n.anisotropy=2;let r=new Re({map:n,toneMapped:!1}),i={value:0},a={value:new we},o={value:0},s=globalThis.matchMedia?.(`(prefers-reduced-motion: reduce)`)??{matches:!1};r.onBeforeCompile=e=>{e.uniforms.rasterTime=i,e.uniforms.cursorBox=a,e.uniforms.cursorStart=o,e.fragmentShader=Cl+`
uniform float rasterTime, cursorStart; uniform vec4 cursorBox;
`+e.fragmentShader.replace(`#include <map_fragment>`,`
      vec2 st=vMapUv;
      float band=fract(st.y-.13*rasterTime);
      vec3 rgb=texture2D(map,st).rgb;
      if (all(lessThan(abs(st-cursorBox.xy),cursorBox.zw)) && fract((rasterTime-cursorStart)*.88)<.58)
        rgb=vec3(.17,.67,.54);
      rgb *= panelTransmission(st) * (1. + .035 * exp(-band * 18.));
      diffuseColor.rgb*=rgb;`)},r.name=`Kanda operator console LCD`;let c=`#73d6c3`,l=`#edbd7c`,u=new Map,d=new TextEncoder;t.fillStyle=`#153338`,t.fillRect(0,0,1152,78),t.font=`400 27px "JetBrains Mono",monospace`,t.fillStyle=c,t.fillText(`神田通信室  /  KANDA SERVICE`,38,51),t.font=`22px monospace`,t.textAlign=`right`,t.fillStyle=l,t.fillText(`KS–07   ● LOCAL`,1114,50),va(e=>{t.save(),t.fillStyle=`#153338`,t.fillRect(585,0,567,78),t.font=`22px monospace`,t.textAlign=`right`,t.fillStyle=l,t.fillText(e?ba(e):`KS–07   ● LOCAL`,1114,50,512),t.restore(),n.needsUpdate=!0}),t.textAlign=`left`,t.font=`29px "JetBrains Mono",monospace`,t.fillStyle=`#081b20`,t.fillRect(0,78,1152,570);let f=[];return{material:r,update(e){i.value=s.matches?0:e},paint(e,r,s,p,m,h=[]){let g=[],_;function v(e,n,r=!1){let i=``,a=0;for(let o of e)t.measureText(i+o).width>1050&&(g.push({line:i,color:n}),i=``),r&&a===s+2&&(_=[g.length,t.measureText(i).width]),i+=o,a+=o.length;r&&a===s+2&&(_=[g.length,t.measureText(i).width]),g.push({line:i,color:n})}let y=0;e.forEach((e,t)=>{let n=u.get(e);if(n)g.push(...n);else{let t=g.length;v(e,e.startsWith(`› `)?c:`#bfe1cc`),n=g.slice(t),u.size>100&&u.clear(),u.set(e,n)}t<p&&(y+=n.length)});let b=g[y+m],x=b?45+d.encode(b.line).length*(1e4/4800):0,S=!!b;S&&(g.length=y+m),!S||r?v(`› `+r,c,!0):_=[g.length,0];let C=_?.[0]??g.length-1;for(let e of h)g.push({line:e,color:e.startsWith(`▸`)?l:c});let w=Math.max(0,C+h.length-12);if(_){let e=(46+_[1])/1152,t=1-(133.5+(_[0]-w)*39)/648;(a.value.x!==e||a.value.y!==t)&&(o.value=i.value),a.value.set(e,t,8/1152,1.5/648)}else a.value.set(0,0,0,0);let T=g.slice(w,w+13),E=!1;for(let e=0;e<Math.max(f.length,T.length);e++){let n=T[e],r=f[e];if(n?.line===r?.line&&n?.color===r?.color)continue;let i=126+e*39;t.fillStyle=`#081b20`,t.fillRect(0,i-30,1152,39),n&&(t.fillStyle=n.color,t.fillText(n.line,38,i)),E=!0}return f=T,E&&(o.value=i.value,n.needsUpdate=!0),x}}}function Tl(e,t,n,r){let i=document.querySelector(`#command`),a=document.querySelector(`#terminal-output`),o=document.querySelector(`#terminal-suggestions`),s,c,l=[],u=0;function d(){l=[],u=0,o.textContent=``}function f(){let e=i.value.trimStart();if(s?.writingText&&!e.startsWith(`/`))return[];let t=e.replace(/^\//,``).toUpperCase(),n;return s?n=s.commands():t.startsWith(`OPEN `)?n=vl.map(e=>`OPEN `+e.title):t.startsWith(`LAMP `)?n=[`LAMP ON`,`LAMP OFF`]:(n=[`GUESTBOOK`,`PROJECTS`,`OPEN`,`VISIT`,`FILES`,`HELP`,`STATUS`,`WEATHER`,`TUNE`,`LAMP`,`SCOPE`,`ECHO`,`CLEAR`,`EXIT`,`PASSWORD`,`LOGIN`,`ARCHIVE`],r?.journal.accepted&&n.push(`RED`,`BLUE`)),n.filter(e=>e.toUpperCase().startsWith(t))}function p(){if(!l.length)return[];let e=Math.max(0,Math.min(u-2,l.length-4)),t=l.slice(e,e+4).map((t,n)=>(e+n===u?`▸ `:`  `)+t);return t.push(`↑↓ choose  ·  Tab complete`),t}function m(){o.textContent=p().join(`
`)}function h(e){let t=i.value.trimStart().startsWith(`/`)?`/`:``,n=!s&&[`OPEN`,`LAMP`].includes(e);i.value=t+e+(n?` `:``),i.setSelectionRange(i.value.length,i.value.length),d(),j()}function g(){d(),s?.close(),s=c=void 0,i.maxLength=256,i.value=``,a.textContent=`Back at the service prompt.`,j()}function _(e,t){c=e,t!==void 0&&(i.value=t),i.value.trimStart().startsWith(`/`)&&l.length&&(l=f(),u=0,m()),a.textContent=e.join(`
`),j()}function v(){w&&!s&&(i.value=``,i.maxLength=400,s=_l(_,g,()=>{if(document.querySelector(`#share-counts`)?.checked)try{return localStorage.getItem(`room07.player`)}catch{}}),s.open())}let y=[`回線接続  /  Service bus connected.`,``,``,`FILES lists your letters. Rearrange them and type PASSWORD, then your answer.`,``,``,``,`PROJECTS to browse · GUESTBOOK to write · / for commands.`],b=vl[0],x=[],S=0,C=``,w=!1,T,E=0,D=0,O=!1,k=!1,A=globalThis.matchMedia?.(`(prefers-reduced-motion: reduce)`);function j(){if(!w)return;if(c){e.paint(c,i.value,i.selectionStart??i.value.length,c.length,0,p());return}A?.matches&&(E=y.length);let t=e.paint(y,i.value,i.selectionStart??i.value.length,E,D,p());t?T||=setTimeout(()=>{T=void 0,D++,j()},t):(E=y.length,D=0,clearTimeout(T),T=void 0)}function M(e){e=e.trimStart().replace(/^\//,``);let[i,...a]=e.trim().toLowerCase().split(/\s+/),o=a.join(` `);switch(i){case`guestbook`:return v(),[];case`projects`:return bl();case`open`:return b=yl(o)??b,xl(o);case`visit`:return Sl(b),[`Opening `+b.title+` …`];case`files`:return r?.journal.status()??[];case`password`:case`login`:return r?.journal.login(o||r.journal.letters.map(e=>e.letter).join(``))??[];case`red`:case`blue`:return r?.journal.choose(i)?(r.archive(),[`Transfer complete. Type ARCHIVE to reopen.`]):[`Line locked. Enter the password first.`];case`archive`:return r?.journal.ending?(r.archive(),[`Archive open.`]):[r?.journal.accepted?`Choose RED or BLUE.`:`Archive locked. Find the five cards.`];case`help`:return[`PROJECTS      List projects. OPEN name selects it. VISIT opens its page.`,`GUESTBOOK     Read or leave a public note`,`FILES / PASSWORD phrase / ARCHIVE`,`STATUS        Read the workbench instruments`,`WEATHER       Tokyo weather and air quality`,`TUNE          Select the next receiver preset`,`LAMP ON/OFF   Switch the service lamp`,`SCOPE         Hold or release the trace`,`ECHO text     Print a message`,`CLEAR / EXIT  Clear the log / leave the LCD`];case`weather`:return xa();case`status`:return t.status();case`tune`:return[t.tune()];case`scope`:return[t.scope()];case`lamp`:return[`on`,`off`].includes(o)?[t.lamp(o===`on`)]:[`Usage: LAMP ON or LAMP OFF`];case`echo`:return[e.trimStart().replace(/^echo\s?/i,``)];case`clear`:return y=[],E=D=0,[];case`exit`:return n(),[];default:return r&&!r.journal.accepted&&r.journal.complete?r.journal.login(e):[`Unknown command. Type HELP.`]}}function N(e,t=!1){if(d(),s){i.value=``,s.submit(e),j();return}let n=!!e.trim();n&&!t&&Js(`terminal_command`),n&&(x.push(e),x.length>80&&x.shift()),S=x.length,i.value=C=``,E===y.length&&E++,y.push(`› `+e);let r=n?M(e):[];if(y.push(...r),y.length>80){let e=y.splice(0,y.length-80);E<e.length&&(D=0),E=Math.max(0,E-e.length)}s||(a.textContent=r.join(`
`)),j()}return i.addEventListener(`input`,e=>{d(),!e.isComposing&&i.value.trimStart().startsWith(`/`)&&(l=f(),m()),w&&!k&&!e.isComposing&&(e.inputType===`insertText`?t.keypress?.(e.data):e.inputType?.startsWith(`delete`)&&t.keypress?.(`Backspace`)),j()}),i.addEventListener(`select`,j),i.addEventListener(`keyup`,()=>{k=!1,j()}),i.addEventListener(`blur`,()=>{k=!1,d(),j()}),i.addEventListener(`keydown`,e=>{if(!w)return;e.stopPropagation();let r=e.key===`Backspace`||e.key===`Delete`,a=e.isComposing&&/^(Key[A-Z]|Digit\d)$/.test(e.code);if(k=!e.ctrlKey&&!e.metaKey&&(e.key.length===1||r||a),k&&!e.repeat&&t.keypress?.(r?`Backspace`:e.key),!(e.isComposing||e.keyCode===229)&&!(e.ctrlKey||e.altKey||e.metaKey)){if(e.key===`Tab`&&!e.shiftKey){if(i.selectionStart!==i.value.length||i.selectionEnd<i.value.length)return;let t=l.length?l:f();if(!t.length||!i.value.trim()&&!l.length||(e.preventDefault(),e.repeat))return;l.length||t.length===1?h(t[u]):(l=t,m(),j())}else if(l.length&&[`ArrowUp`,`ArrowDown`].includes(e.key))e.preventDefault(),u=(u+(e.key===`ArrowDown`?1:-1)+l.length)%l.length,m(),j();else if(e.key===`Escape`&&l.length)e.preventDefault(),d(),j();else if(e.key===`Escape`)e.preventDefault(),e.repeat||t.keypress?.(`Escape`),s?g():n();else if(e.key===`Enter`){if(e.preventDefault(),e.repeat)return;t.keypress?.(`Enter`),!s?.writingText&&l.length&&i.value.trim().replace(/^\//,``).toUpperCase()!==l[u].toUpperCase()?h(l[u]):N(i.value)}else[`ArrowLeft`,`ArrowRight`,`Home`,`End`].includes(e.key)?e.repeat||t.keypress?.(e.key):!s&&[`ArrowUp`,`ArrowDown`].includes(e.key)&&(e.preventDefault(),e.repeat||t.keypress?.(e.key),S===x.length&&(C=i.value),S=X.clamp(S+(e.key===`ArrowUp`?-1:1),0,x.length),i.value=x[S]??C,i.setSelectionRange(i.value.length,i.value.length),j())}}),{openGuestbook:v,submitArrangement(){s&&g(),N(`PASSWORD`,!0)},open(){if(w||(b=e.project??vl[0],O?y.push(...xl(b.title).slice(0,1)):y.splice(5,2,...xl(b.title).slice(0,2))),y[0]===`回線接続  /  Service bus connected.`){let e=r?.journal,t=5-(e?.letters.length??0)/2;y[2]=t===1?`FILES has the location of the last card.`:t>1?`Check the stores, bunks, overheads and landing.`:`All fragments of the transmission are on file.`,y[1]=e?.accepted?`Archive unlocked.`:t===0?`All five paper cards recovered.`:t===1?`Archive locked. One paper card is missing.`:`Archive locked. ${t} paper cards are missing.`}O&&!w&&(E=y.length,D=0),O=!0,w=!0,i.hidden=!1,e.connect(!0),j(),i.focus({preventScroll:!0})},close(){w&&(w=!1,clearTimeout(T),T=void 0,i.blur(),i.hidden=!0,s&&g(),e.connect(!1))}}}function El(e){let t=.5+.5*Math.sin(e*1.27+.63*Math.sin(e*.71)),n=.5+.5*Math.sin(e*3.83+.44*Math.sin(e*1.14));return .19+.62*t+.14*n}function Dl(e){let t=[.19,.51,.83,.51],n=(e%18+18)%18/4.5,r=Math.floor(n),i=Math.min(1,(n-r)*2.65),a=i*i*(3-2*i);return t[r]+(t[(r+1)%t.length]-t[r])*a}function Ol(e){let t=(t,n,r)=>{let i=(e+n)/t,a=(i-Math.floor(i))*t;return Math.exp(-a/r)*(1-Math.exp(-a/.023))};return 1-.2*t(8.73,1.29,.18)-.1*t(11.21,4.12,.115)-.012*(.5+.5*Math.sin(e*2.6+Math.sin(e*.92)))}function kl(){let e=document.createElement(`canvas`),t=e.width=768,n=e.height=480,r=e.getContext(`2d`),i=r.createRadialGradient(.47*t,.48*n,9,.49*t,.5*n,.62*t);i.addColorStop(0,`#128d94`),i.addColorStop(.5,`#107b82`),i.addColorStop(.84,`#0b525b`),i.addColorStop(1,`#031b1d`),r.fillStyle=i,r.fillRect(0,0,t,n);let a=f(901);for(let e=0;e<19e3;e++)r.fillStyle=e%3?`rgba(118,187,149,.045)`:`rgba(0,12,16,.096)`,r.fillRect(a()*t,a()*n,1,1.3);let o=new xt(e);o.colorSpace=jt,o.anisotropy=4;let s=new Re({map:o,color:new J(1.3,1.5,1.52)});s.name=`Oscilloscope phosphor`;let c=new Uint8Array(1280),l=new fe(c,320,1,ae);l.minFilter=l.magFilter=x;let u={value:0},d={value:0};s.onBeforeCompile=e=>{e.uniforms.scopeVideo=u,e.uniforms.scopeTear=d,e.uniforms.scopeSweep={value:l},e.fragmentShader=`uniform float scopeVideo,scopeTear; uniform sampler2D scopeSweep;
`+e.fragmentShader.replace(`#include <map_fragment>`,`#include <map_fragment>
        vec2 uv = vMapUv;
        if (scopeVideo>.5) {
          float strip=step(.86,fract(uv.y*7.+scopeTear*2.));
          diffuseColor.rgb=texture2D(map,clamp(uv+vec2(.035*strip*scopeTear,0.),0.,1.)).rgb;
        } else {
        vec4 acquisition = texture2D(scopeSweep, vec2((uv.x*319.+.5)/320., .5));
        vec2 unpack16 = vec2(65280.,255.)/65535.;
        float signal = uv.y-dot(acquisition.rg,unpack16);
        float afterimage = uv.y-dot(acquisition.ba,unpack16);
        // Widen the pixel footprint at steep edges. Preserve the energy of
        // a thin line when this tube is seen at the far end of the bench.
        float footprint = max(fwidth(signal), .0002);
        float spot = max(.006, footprint*.65);
        float core = exp(-2.*signal*signal/(spot*spot))*min(1.,.006/spot);
        float halo = exp(-abs(signal)*69.);
        float crest = smoothstep(.50,.66,uv.y);
        float after = exp(-abs(afterimage)*165.);
        diffuseColor.rgb += vec3(1.7,3.15,2.90)*core
          + vec3(.033,.62,.58)*halo*(1.+.45*crest) + vec3(.004,.105,.07)*after;
        }
      `)};let p=-1/0;function m(e){if(e===p)return;let t=El(e),n=.345+.012*Math.sin(e*1.2),r=.045+.023*t,i=n+.129+.029*t,a=.688+.025*Math.sin(e*1.46),o=Math.abs(e-p)<.24;for(let s=0;s<320;s++){let l=s/319,u=Math.max(0,l-n),d=(.146+.116*t)*Math.exp(-(((l-n)/r)**2))-(.102+.074*t)*Math.exp(-(((l-i)/.049)**2))+(.028+.055*t)*Math.exp(-(((l-a)/.064)**2))+.015*Math.exp(-(((l-.11)/.025)**2))+.025*Math.sin(u*(55+12*t))*Math.exp(-u*7),f=Math.round((.465+d-.0016*Math.sin(s*8.2+e*11))*65535),p=s*4,m=f>>>8,h=f&255;c[p+2]=o?c[p]:m,c[p+3]=o?c[p+1]:h,c[p]=m,c[p+1]=h}p=e,l.needsUpdate=!0}return m(1),{mat:s,draw:m,cover(e,t=0){s.map=e||o,u.value=+!!e,d.value=t}}}function Al(){let e=document.createElement(`canvas`);e.width=768,e.height=480;let t=e.getContext(`2d`),n=e.width,r=e.height;t.lineWidth=1.45,t.strokeStyle=`rgba(140,185,146,.69)`,t.beginPath();for(let e=0;e<=10;e++){let n=24+e*72;t.moveTo(n,20),t.lineTo(n,r-20)}for(let e=0;e<=8;e++){let r=20+e*55;t.moveTo(24,r),t.lineTo(n-24,r)}t.stroke(),t.lineWidth=1.2,t.beginPath();for(let e=1;e<50;e++){let n=24+e*14.4;t.moveTo(n,236),t.lineTo(n,244)}for(let e=1;e<40;e++){let n=20+e*11;t.moveTo(379,n),t.lineTo(389,n)}t.stroke();let i=new xt(e);return i.colorSpace=jt,i.anisotropy=4,new Re({map:i,transparent:!0,opacity:.58,depthWrite:!1})}var jl=Object.freeze({width:.214,height:.135}),Ml=Object.freeze({width:jl.width*.79,height:jl.height*.51}),Nl=.498,Pl=.274,Fl=.195,Il=[[.119,.804,.03,`輝度`],[.274,.81,.013,`焦点`],[.4,.816,.02,`位置`],[.556,.811,.022,`掃引`],[.699,.143,.01,``],[.749,.121,.012,``],[.808,.161,.016,`垂直`],[.906,.185,.018,`水平`],[.689,.397,.011,``],[.751,.392,.012,``],[.809,.365,.017,`感度`],[.905,.41,.019,`同期`],[.698,.837,.014,`入力`],[.794,.843,.013,`校正`],[.898,.805,.021,`時間軸`]],Ll=e=>(e-.5)*Nl,Rl=e=>.164+(.5-e)*Pl;function zl(e){let t=c(1536,846,(e,t,n)=>{let r=f(7061),i=e.createLinearGradient(0,0,t*.25,n);i.addColorStop(0,`#c1bfb0`),i.addColorStop(.48,`#aaad9f`),i.addColorStop(1,`#ada894`),e.fillStyle=i,e.fillRect(0,0,t,n);for(let i=0;i<21e3;i++)e.fillStyle=i%3?`#302c2512`:`#eee9ce2b`,e.fillRect(r()*t,r()*n,1+r()*2.1,1.1);for(let[i,a,o]of Il){let s=t*i,c=n*a,l=t*o/Nl,u=e.createRadialGradient(s+2,c+2,l*.67,s+3,c+4,l*1.75);u.addColorStop(0,`#4a483e80`),u.addColorStop(.63,`#62573e40`),u.addColorStop(1,`#60594200`),e.fillStyle=u,e.fillRect(s-l*2,c-l*2,l*4,l*4);for(let t=0;t<13;t++){let n=r()*Math.PI*2;e.strokeStyle=t%3?`#625b462e`:`#f0deac57`,e.lineWidth=.7+r()*.8,e.beginPath(),e.arc(s,c,l*(1.02+r()*.42),n,n+.06+r()*.4),e.stroke()}}e.scale(t/Nl,n/Pl);function a(t,n,r,i,a=`center`){e.save(),e.translate(n*Nl,r*Pl),e.scale(.001,.001),e.fillStyle=`#1d211a`,e.textAlign=a,e.font=`600 `+i+`px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif`,e.fillText(t,0,0),e.restore()}function o(t,n,r,i){e.beginPath(),e.moveTo(t*Nl,n*Pl),e.lineTo(r*Nl,i*Pl),e.stroke()}e.lineWidth=.00112,e.strokeStyle=`#4a5146`,o(.648,.035,.648,.942),o(.665,.535,.976,.535),o(.665,.686,.839,.686),a(`神田計測`,.667,.059,4.8,`left`),a(`KANDA   /   KS–07`,.831,.062,3.4,`left`),a(`広帯域オシロスコープ`,.027,.068,3.6,`left`),a(`mV/DIV`,.71,.295,3.5),a(`ms/DIV`,.892,.295,3.5),a(`掃引`,.675,.595,5,`left`),a(`SWEEP`,.675,.639,3.6,`left`),a(`RUN`,.775,.618,3.8),a(`HOLD`,.925,.618,3.8);for(let[t,n,r,i]of Il){let o=t*Nl,s=n*Pl,c=r+.0044;for(let t=0;t<13;t++){let n=(.76+t/12*1.47)*Math.PI;e.beginPath(),e.moveTo(o+Math.cos(n)*c,s+Math.sin(n)*c);let r=c+(t%3==0?.0032:.0014);e.lineTo(o+Math.cos(n)*r,s+Math.sin(n)*r),e.stroke()}i&&a(i,t,Math.min(.97,n+(r+.01)/Pl),4.3)}let s=.898*Nl,c=.805*Pl,l=.88*Math.PI,u=1.24*Math.PI,d=[`0.1`,`0.2`,`0.5`,`1`,`2`,`5`,`10`];e.lineWidth=.001,e.strokeStyle=`#35392e`,e.beginPath(),e.arc(s,c,.036,l,l+u),e.stroke();for(let t=0;t<=18;t++){let n=l+u*t/18,r=t%3==0,i=Math.cos(n),o=Math.sin(n),f=r?.031:.0336;e.beginPath(),e.moveTo(s+f*i,c+f*o),e.lineTo(s+.036*i,c+.036*o),e.stroke(),r&&a(d[t/3],(s+.041*i)/Nl,(c+.041*o+.0015)/Pl,3.6)}a(`µs / DIV`,.899,.963,3.8);for(let[e,t,n]of[[.69,.217,`×1`],[.75,.212,`×10`],[.685,.468,`INT`],[.749,.468,`EXT`]])a(n,e,t,3.7);a(`CH  1`,.716,.706,3.3),a(`CAL  1 V`,.818,.708,3.2),a(`POWER`,.773,.735,2.65)});return r(new Y({map:t,color:`#f2f1e9`,metalness:.07,roughness:.54}),e,void 0,.0035)}function Bl(e,t,n,r,i,a){e.moveTo(t+a,n),e.lineTo(t+r-a,n),e.quadraticCurveTo(t+r,n,t+r,n+a),e.lineTo(t+r,n+i-a),e.quadraticCurveTo(t+r,n+i,t+r-a,n+i),e.lineTo(t+a,n+i),e.quadraticCurveTo(t,n+i,t,n+i-a),e.lineTo(t,n+a),e.quadraticCurveTo(t,n,t+a,n),e.closePath()}function Vl(e,t,n){let r=[],i=[],a=[],o=0;for(let[e,[t,s,c,l,u]]of n.entries()){let d=new me;Bl(d,-t/2,-s/2,t,s,c);let f=d.getPoints(8);o=f.length;for(let[t,c]of f.entries()){let d=c.y/s+.5;if(r.push(c.x,c.y,X.lerp(l,u,d)),a.push(t/(o-1),e/(n.length-1)),!e||!t)continue;let f=e*o+t,p=f-1,m=f-o,h=m-1;i.push(h,m,p,m,f,p)}}let s=new _t;s.setAttribute(`position`,new U(r,3)),s.setAttribute(`uv`,new U(a,2)),s.setIndex(i),s.computeVertexNormals(),e.put(s,t,-.0668,.2068,Fl)}function Hl(e,t){let n=[[e*.73,0],[e*.96,.0013],[e,.004],[e*.92,t-.002],[e*.85,t],[e*.15,t+8e-4],[0,t+8e-4]],r=new Te(n.map(([e,t])=>new V(e,t)),72),i=r.attributes.position;for(let e=0;e<i.count;e++){let n=i.getX(e),r=i.getZ(e),a=i.getY(e),o=a>.002&&a<t?.938+.062*Math.cos(18*Math.atan2(r,n)):1;i.setXYZ(e,n*o,a,r*o)}return r.computeVertexNormals(),r}function Ul(e,t,n){let i=new Y({color:`#313833`,roughness:.46,metalness:.12}),a=new Y({color:`#545952`,roughness:.39,metalness:.29}),o=r(new Y({color:`#a7aa9f`,normalMap:t.iron.normalMap,normalScale:new V(.11,.11),roughnessMap:t.iron.roughnessMap,roughness:.31,metalness:.34}),t.enamelWear,void 0,.0025);e.face(0,.164,Fl,Nl,Pl,zl(t.enamelWear));let s=[.234,.154,.016,.023,.044],c=[.25,.172,.02,.0235,.0445];Vl(e,o,[[.256,.179,.021,.001,.001],[.253,.175,.02,.019,.039],c]),Vl(e,new Y({color:`#967557`,metalness:.74,roughness:.34,normalMap:t.iron.normalMap,normalScale:new V(.055,.055),roughnessMap:t.iron.roughnessMap}),[c,[.246,.168,.019,.025,.046],s]),Vl(e,new Y({color:`#354440`,metalness:.13,roughness:.43,roughnessMap:t.iron.roughnessMap}),[s,[.228,.15,.015,.021,.041],[.212,.134,.013,.014,.014],[.209,.131,.012,.01,.01]]);let l=new _e(jl.width,jl.height,64,36),u=l.attributes.position;for(let e=0;e<u.count;e++){let t=u.getX(e),n=u.getY(e),r=X.clamp(t,-.094,.094),i=X.clamp(n,-.0545,.0545),a=t-r,o=n-i,s=Math.hypot(a,o);s>.013&&(t=r+.013*a/s,n=i+.013*o/s);let c=.72,l=(t*t+n*n)/(c+Math.sqrt(c*c-t*t-n*n));u.setXYZ(e,t,n,.011-l)}l.computeVertexNormals();let f=l.clone(),p=l.clone(),m=new at({name:`CRT faceplate glass`,color:new J(8e-4,.0023,.0024),metalness:0,roughness:.142,ior:1.52,specularIntensity:.21,transparent:!0,depthWrite:!1,blending:5,blendSrc:201,blendDst:205});m.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <opaque_fragment>`,`#include <opaque_fragment>
       float glassCos = clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
       gl_FragColor.a = .045 + .955*pow(1.-glassCos,5.);`)},e.put(l,n,-.0668,.2068,.2039),e.put(f,Al(),-.0668,.2068,.2072),e.put(p,m,-.0668,.2068,.2094);for(let[n,[r,o,s]]of Il.entries()){let c=Ll(r),l=Rl(o),u=s*.9+.006;e.rod(d(c,l,.1955),d(c,l,.19920000000000002),s*1.065,a,36);let f=Hl(s,u);e.put(f,i,c,l,.198,[Math.PI/2,0,0]);let p=.198+u;e.rod(d(c,l,p-1e-4),d(c,l,p+.0011),s*(n%3==0?.71:.57),s<.015?a:i,40);let m=s<.015,h=.74+n*1.53,g=Math.cos(h)*s,_=Math.sin(h)*s,v=m?.55:.32;e.rod(d(c+v*g,l+v*_,p+.0013),d(c+.86*g,l+.86*_,p+.0013),Math.max(55e-5,s*.044),m?t.iron:a,7)}let h=d(-.043,.051,Fl);e.rod(h,d(h.x,h.y,.208),.0092,o,6),e.rod(d(h.x,h.y,.208),d(h.x,h.y,.219),.0065,t.steel,16),e.rod(d(h.x,h.y,.218),d(h.x,h.y,.233),.0064,t.rubber,14,.0041);for(let[n,r]of[[.026,.04],[.977,.043],[.023,.958],[.976,.956]]){let i=Ll(n),a=Rl(r);e.rod(d(i,a,Fl),d(i,a,.197),.0031,o,14),e.box(i,a,.1975,.004,65e-5,.001,t.gasket,2e-4,[0,0,-.58])}e.rod(d(Ll(.765),Rl(.749),Fl),d(Ll(.765),Rl(.749),.198),.002,t.redLED,16);let g=new Ne;g.name=`CRT phosphor plane`,g.position.set(-.0668,.2068,.2204),e.parent.add(g);let _=Ll(.85),v=Rl(.605);e.rod(d(_,v,Fl),d(_,v,.201),.0092,o,6);let y=new Te([[.0037,0],[.0031,.013],[.0043,.02],[.0038,.023],[0,.024]].map(([e,t])=>new V(e,t)),14);y.rotateX(Math.PI/2);let b=new Z(y,a);return b.name=`Sweep hold switch`,b.position.set(_,v,.201),b.rotation.y=-.51,b.castShadow=b.receiveShadow=!0,e.parent.add(b),{tube:g,holdSwitch:b}}function Wl(){let e=vl.map((e,t)=>c(1152,648,(n,r,i)=>{n.fillStyle=`#05191d`,n.fillRect(0,0,r,i);function a(e,t,r,i,a){n.font=i,n.fillStyle=a,n.fillText(e,t,r)}n.fillStyle=`#103338`,n.fillRect(0,0,r,64),a(`神田  /  ROOM 07`,36,43,`bold 29px monospace`,`#a3e0d2`),a(`PROJECT DIRECTORY`,596,41,`23px monospace`,`#94c9bb`),a(`● LOCAL`,983,41,`23px monospace`,`#d8b378`),a(`> OPEN `+e.title.toUpperCase(),39,125,`24px monospace`,`#73b6aa`),t===1?(a(`COZY VILLAGE`,36,197,`bold 62px monospace`,`#c3ead6`),a(`BUILDER`,36,250,`bold 62px monospace`,`#c3ead6`)):a(e.title.toUpperCase(),33,233,`bold 93px monospace`,`#c3ead6`),a(e.subject,39,285,`30px monospace`,`#93cdc1`),a(e.discipline,40,332,`20px monospace`,`#75a99f`),n.fillStyle=`#326266`,n.fillRect(40,369,420,1),a(`NEXT TRANSMISSION`,40,410,`20px monospace`,`#b9a981`),a(vl[(t+1)%vl.length].title,40,454,`23px monospace`,`#95c8ba`),e.illustration.forEach((e,t)=>{a(e,573,111+t*12.6,`bold 13px monospace`,`#94d6c7`)}),a(`FIG. 0`+(t+1)+`   `+e.figure,590,455,`20px monospace`,`#94bbb1`),n.fillStyle=`#326266`,n.fillRect(36,491,1080,2),a(`RX–A`,38,545,`bold 20px monospace`,`#92c9c0`),a(`MHz`,225,547,`19px monospace`,`#87acaa`),a(`S`,924,548,`18px monospace`,`#83aaa2`),n.fillStyle=`#103338`,n.fillRect(0,579,r,69),a(`[ VISIT ↗ ]`,38,623,`bold 26px monospace`,`#ade4d5`),a(`KANDA FIELD TERMINAL`,487,622,`20px monospace`,`#729b94`);for(let e=0;e<14;e++)n.fillStyle=`#294a4c`,n.fillRect(951+e*11.3,530,7.5,18)}));va(t=>{for(let n of e){let e=n.image.getContext(`2d`);e.save(),e.fillStyle=`#103338`,e.fillRect(322,0,830,64),e.fillStyle=`#94c9bb`,e.font=`23px monospace`,e.fillText(`PROJECT DIRECTORY`,400,41),e.fillStyle=`#d8b378`,e.textAlign=`right`,e.fillText(t?ba(t):`● LOCAL`,1114,41,404),e.restore(),n.needsUpdate=!0}});let t=c(384,48,e=>{e.clearRect(0,0,384,48),e.font=`bold 37px monospace`,e.textAlign=`center`,e.textBaseline=`middle`,e.fillStyle=`white`,Array.from(`0123456789.:`).forEach((t,n)=>e.fillText(t,32*n+16,24))}),n=new we,r=new at({map:e[0],emissiveMap:e[0],emissive:`#b6ffff`,emissiveIntensity:1.18,metalness:.09,roughness:.3,clearcoat:.65,clearcoatRoughness:.14});return r.name=`Laptop spectrum analyzer`,r.onBeforeCompile=e=>{e.uniforms.analyzerTime={value:n},e.uniforms.lcdDigits={value:t},e.fragmentShader=Cl+`
uniform vec4 analyzerTime;
      uniform sampler2D lcdDigits;
      vec2 projectUV(vec2 uv){
        float row=floor(uv.y*31.);
        return vec2(clamp(uv.x+analyzerTime.w*.029*sin(row*7.4+floor(analyzerTime.x*45.)),0.,1.),uv.y);
      }
      float readDigit(vec2 p, float glyph) {
        return texture2D(lcdDigits, vec2((glyph + fract(p.x)) / 12., 1. - p.y)).a;
      }
      float decimalPlace(float n, float pow10) { return mod(floor(n / pow10), 10.); }
      `+e.fragmentShader.replace(`#include <map_fragment>`,`diffuseColor *= texture2D(map,projectUV(vMapUv));`).replace(`#include <emissivemap_fragment>`,`totalEmissiveRadiance *= texture2D(emissiveMap,projectUV(vEmissiveMapUv)).rgb;
      vec2 st=vEmissiveMapUv;vec2 graph=(st-vec2(.265,.13))/vec2(.49,.085);
      float u=graph.x,t=analyzerTime.x;
      float tuned=analyzerTime.z;
      float peak=.35*exp(-abs(u-.19)*44.)+.51*exp(-abs(u-.51)*58.)+.37*exp(-abs(u-.83)*52.);
      peak+=.23*exp(-abs(u-tuned)*72.);
      float fuzz=.032*sin(u*403.+t*2.8)*cos(u*73.+t*3.2)+.017*cos(u*242.+t);
      float y=.15+peak*(.69+.30*analyzerTime.y)+fuzz;
      float space=step(.0,u)*step(u,1.)*step(.0,graph.y)*step(graph.y,1.);
      float trace=1.-smoothstep(.002,.008+fwidth(graph.y),abs(graph.y-y));
      totalEmissiveRadiance+=space*(vec3(.044,.83,.91)*trace+
        vec3(.002,.055,.042)*step(graph.y,y)*(.5+.5*cos(u*289.)));
      vec2 pixel=vec2(st.x*1152.,(1.-st.y)*648.);
      vec2 freq=(pixel-vec2(129.,520.))/vec2(16.,31.);
      vec2 timeText=(pixel-vec2(977.,601.))/vec2(12.,22.);
      float ink=0.;
      if (freq.x>=0. && freq.x<5. && freq.y>=0. && freq.y<1.) {
        float cell=floor(freq.x);
        float khz=floor(6700.+800.*tuned+.5);
        float glyph=cell==1. ? 10. : decimalPlace(khz,cell==0. ? 1000. : pow(10.,4.-cell));
        ink=readDigit(freq,glyph);
      }
      if (timeText.x>=0. && timeText.x<8. && timeText.y>=0. && timeText.y<1.) {
        float cell=floor(timeText.x);
        float sec=mod(83238.+floor(t),86400.);
        float pair=cell<2. ? floor(sec/3600.) : cell<5. ? mod(floor(sec/60.),60.) : mod(sec,60.);
        float glyph=mod(cell,3.)==2. ? 11. : decimalPlace(pair,mod(cell,3.)==0. ? 10. : 1.);
        ink=max(ink,readDigit(timeText,glyph));
      }
      vec2 meter=(pixel-vec2(951.,530.))/vec2(11.3,18.);
      if(meter.x>=0. && meter.x<14. && meter.y>=0. && meter.y<=1.)
        ink=max(ink,step(fract(meter.x),.63)*step(floor(meter.x)+.7,analyzerTime.y*14.));
      totalEmissiveRadiance+=vec3(.19,.85,.94)*ink;
      totalEmissiveRadiance+=space*vec3(.035,.25,.28)*(1.-smoothstep(.0007,.0015+fwidth(u),abs(u-tuned)));
      vec3 transmission = panelTransmission(st);
      totalEmissiveRadiance *= transmission;
      diffuseColor.rgb *= transmission;`)},{mat:r,clock:n,faces:e}}function Gl(e,t){let n=[[`ESC`,`1`,`2`,`3`,`4`,`5`,`6`,`7`,`8`,`9`,`0`,`−`,`⌫`],[`TAB`,`Q`,`W`,`E`,`R`,`T`,`Y`,`U`,`I`,`O`,`P`,`@`,`[`],[`英数`,`A`,`S`,`D`,`F`,`G`,`H`,`J`,`K`,`L`,`;`,`：`,`↵`],[`⇧`,`Z`,`X`,`C`,`V`,`B`,`N`,`M`,`,`,`.`,`/`,`↑`,`⇧`],[`FN`,`CTRL`,`変換`,`　`,`　`,`　`,`　`,`　`,`かな`,`ALT`,`←`,`↓`,`→`]],r=[` ぬふあうえおやゆよわほ `,` たていすかんなにらせ゛゜`,` ちとしはきくまのりれけ `,` つさそひこみもねるめ   `,``],i=c(1040,400,e=>{e.fillStyle=`#303c39`,e.fillRect(0,0,1040,400),e.textBaseline=`top`;for(let t=0;t<n.length;t++)for(let i=0;i<13;i++){let a=n[t][i];e.fillStyle=`#dad9c0`,e.font=a.length>2?`bold 18px monospace`:`bold 30px monospace`,e.fillText(a,i*80+9,t*80+10),e.fillStyle=`#87a89a`,e.font=`20px sans-serif`,e.fillText(r[t][i]||``,i*80+45,t*80+46)}}),a=new Y({map:i,roughness:.66,metalness:.02});for(let n=0;n<5;n++)for(let r=0;r<13;r++){if(n===4&&r>=4&&r<=7)continue;let i=n===4&&r===3,o=i?.087:.0161,s=(r-6)*.0179+(i?.0357:0),c=-.066+n*.0172;e.box(s,.0228,c,o,.0067,.0154,t.black,.0023);let l=new _e(o-.0029,.0126),u=l.attributes.uv;for(let e=0;e<u.count;e++)u.setXY(e,(r+u.getX(e))/13,1-(n+1-u.getY(e))/5);e.put(l,a,s,.02622,c,[-g/2,0,0])}}function Kl(e,n,i){let a=new K;a.name=`Kanda service laptop`,a.position.set(.965,.881,.248),a.scale.setScalar(1.09),a.rotation.y=-1.242,e.add(a);let o=new m(a),s=new Y({color:`#8e7760`,roughness:.63,metalness:.22,normalMap:n.rubber.normalMap,normalScale:new V(.21,.21)});r(s,n.enamelWear,null,.002),o.box(0,.006,0,.332,.012,.217,n.gasket,.006),o.box(0,.012,0,.339,.017,.221,n.terminal,.008),o.box(0,.019,-.032,.245,.004,.096,n.gasket,.002);for(let e of[-.159,.159])for(let t of[-.089,.087])o.box(e,.01,t,.025,.023,.043,s,.007),o.rod(d(e,.021,t),d(e,.022,t),.0028,n.steel,12);for(let e of[-.151,.151])for(let t=0;t<6;t++)o.box(e,.0213,-.061+t*.008,.014,.001,.0037,n.gasket,4e-4);let l=c(640,128,e=>{e.clearRect(0,0,640,128),e.fillStyle=`#353c37`,e.font=`bold 47px monospace`,e.fillText(`KANDA  通信機`,9,55),e.font=`24px monospace`,e.fillText(`KT–12  /  FIELD TERMINAL`,10,100)}),u=new Y({map:l,transparent:!0,depthWrite:!1,roughness:.78});o.face(.099,.0211,.069,.067,.0134,u,[-g/2,0,0]);for(let e of[-.11,.108])o.box(e,.011,.111,.037,.011,.004,n.iron,.0015),o.rod(d(e-.012,.013,.114),d(e+.012,.013,.114),.0033,n.steel,14);for(let e of[.048,.056,.064])o.rod(d(e,.01,.1095),d(e,.01,.1115),.002,n.gasket,12);for(let e of[-.048,-.016,.019])o.box(-.169,.011,e,.002,.0075,.022,n.iron,.001),o.box(-.1705,.011,e,.0016,.004,.016,n.gasket,6e-4);for(let e of[-.078,-.063,-.048,-.033])o.box(.1704,.012,e,.0032,.013,.009,n.iron,.0014),o.box(.1723,.012,e,.0014,.007,.0059,n.gasket,6e-4);o.box(.169,.013,.025,.006,.016,.045,n.iron,.002);for(let e of[-.014,.014])o.rod(d(.17,.013,.025+e),d(.174,.013,.025+e),.002,n.brass,12);o.rod(d(.173,.013,.025),d(.185,.013,.025),.007,n.brass,28),o.rod(d(.182,.013,.025),d(.202,.013,.025),.0052,n.gasket,20,.0037);for(let e=0;e<4;e++)o.rod(d(.183+e*.003,.013,.025),d(.1844+e*.003,.013,.025),.0057-e*25e-5,n.rubber,20);o.box(-.021,.0196,.065,.091,.003,.048,n.iron,.002),o.box(-.021,.0214,.065,.087,.0014,.044,n.gasket,.001);for(let e of[-.044,.002])o.box(e,.0207,.095,.043,.0032,.008,n.chalk,.0012);o.put(Hl(.008,.004),n.iron,.136,.023,.073),Gl(o,n);for(let e of[-.115,.115]){let t=t=>d(e+t,.027,-.097);o.rod(t(-.0235),t(.0235),.0042,n.steel,24);for(let r of[-1,1]){let i=e+r*.017;o.box(i,.02,-.087,.012,.0045,.029,n.iron,.002),o.box(i,.024,-.095,.012,.008,.014,n.iron,.002),o.rod(t(r*.0115),t(r*.0225),.0082,n.iron,32),o.rod(t(r*.0103),t(r*.0115),.0075,n.brass,28),o.rod(t(r*.0225),t(r*.0238),.0059,n.steel,24),o.rod(d(i,.0217,-.078),d(i,.0228,-.078),.0025,n.steel,16),o.box(i,.0229,-.078,.0032,25e-5,6e-4,n.gasket)}}o.finish();let f=new K;f.name=`Hinged terminal display`,a.add(f),f.position.set(0,.027,-.097),f.rotation.x=-.41;let p=new m(f);p.box(0,.099,0,.33,.203,.014,n.terminal,.0068),p.box(0,.101,.0078,.293,.17,.0035,n.gasket,.0016);let h=Wl();p.face(0,.101,.00995,.284,.16,h.mat);for(let e of[-.154,.154]){for(let t of[.021,.18])p.rod(d(e,t,.007),d(e,t,.008),.0034,n.gasket,24),p.rod(d(e,t,.0077),d(e,t,.0085),.00265,n.steel,24),p.box(e,t,.00851,.0037,6e-4,12e-5,n.iron,0,[0,0,e*5+t]);p.box(e,.165,-.001,.012,.04,.02,s,.004)}p.box(.045,.194,.0078,.052,.004,.002,n.iron,7e-4),p.rod(d(0,.193,.007),d(0,.193,.009),.0027,n.blackGlass,20),p.box(0,.11,-.008,.264,.142,.005,n.panel,.002);for(let e=0;e<8;e++)p.box(-.105+e*.029,.118,-.012,.005,.1,.0035,n.ivory,.001);p.face(-.088,.0094,.0073,.065,.0062,t(`KANDA  /  KT–12`,{paper:`#a49c81`,color:`#332e27`}));for(let e of[-.115,.115])p.rod(d(e-.0101,0,0),d(e+.0101,0,0),.0084,n.steel,32),p.box(e,.009,.005,.02,.018,.005,n.iron,.0018),p.rod(d(e,.013,.007),d(e,.013,.0084),.0023,n.steel,16);p.finish();let _=f.children.find(e=>e.material===h.mat),v,y,b=0,x=globalThis.matchMedia?.(`(prefers-reduced-motion: reduce)`),S=document.querySelector?.(`#project-visit`);S?.addEventListener(`click`,()=>Js(`project_click`));function C(e){b=e,h.mat.map=h.mat.emissiveMap=h.faces[b];let t=vl[b];S&&(S.href=t.url,S.textContent=`Visit `+t.title+` ↗`)}C(0);let w=new m(e),T=a.localToWorld(d(.202,.013,.025)),E=a.localToWorld(d(.242,.005,.024));return w.wire([T.toArray(),E.toArray(),[1.12,.885,.557],[1.19,.89,.559],[1.211,.889,.508],[1.189,.891,.462],[1.226,.887,.417],[1.3,.886,.236],[1.327,.887,.068],[1.47,.887,-.3],[1.49,.889,-.62],[1.46,.89,-.726],i.localToWorld(d(.08,.032,-.17)).toArray(),i.localToWorld(d(.033,.078,-.164)).toArray(),i.localToWorld(d(.033,.088,-.127)).toArray()],.0031,n.wire,10),w.finish(),{lid:f,get project(){return vl[b]},isVisit(e){return e?.object===_&&_.material===h.mat&&e.uv?.x<.259&&e.uv?.y<.106},visit(e=vl[b]){Sl(e)},connect(e){e&&(v??=wl()),_.material=e?v.material:h.mat},paint(...e){return v.paint(...e)},update(e,t,n=Dl(e)){let r=performance.now()/1e3;y??=r;let i=r-y,a=Math.floor(i/8)%vl.length;a!==b&&_.material===h.mat&&C(a);let o=i%8,s=x?.matches?0:Math.max(0,1-Math.min(o,8-o)/.17);h.clock.set(e,El(e),n,s),v&&_.material===v.material&&v.update(e),f.rotation.x=-.41+65e-5*t.roll}}}var ql=Object.freeze({x:.941,z:1.122});function Jl(){let e=new Ve([[.052,.0538,0],[.059,.0602,-.001],[.069,.0608,5e-4],[.074,.0541,.0015],[.069,.044,.0015],[.057,.037,.001],[.042,.032,0]].map(e=>new q(...e))),t=[],n=[],r=[];for(let r=0;r<=36;r++){let i=r/36,a=e.getPointAt(i),o=e.getTangentAt(i),s=new q(0,0,1).cross(o).normalize(),c=o.clone().cross(s).normalize(),l=Math.abs(2*i-1)**4,u=.0038+.0034*l,d=.0053+.0031*l;for(let e=0;e<12;e++){let r=e/12*2*Math.PI,o=a.clone().addScaledVector(s,u*Math.cos(r)).addScaledVector(c,d*Math.sin(r));if(i<.18){let e=.037+(.0497-.037)*X.clamp((o.y-.0417)/.0195,0,1);o.x=Math.max(o.x,Math.sqrt(Math.max(0,(e+.0014)**2-o.z**2)))}t.push(...o.toArray()),n.push(i,e/12)}}for(let e=0;e<36;e++)for(let t=0;t<12;t++){let n=e*12+t,i=e*12+(t+1)%12,a=i+12,o=n+12;r.push(n,i,a,n,a,o)}let i=new _t;return i.setAttribute(`position`,new U(t,3)),i.setAttribute(`uv`,new U(n,2)),i.setIndex(r),i.computeVertexNormals(),i}function Yl(e,t,n,r,i){let a=t.tea.clone();a.name=`Crema`,a.color.set(`#bc8554`),a.roughness=.57,a.clearcoat=.14,a.defines={LOCAL_OBJECT_LIGHT:1};let o=f(262),s=e=>r+19e-5+Math.max(0,e-.043)*.074;for(let[t,r,c]of[[.35,1.08,.0045],[1.53,.35,.0021],[3.19,.53,.0027],[5.12,.23,.0015]]){let l=[],u=[];for(let e=0;e<=48;e++){let n=e/48,i=t+r*n,a=.0464-31e-5*Math.sin(i*45),d=c*Math.sin(g*n)**.55*(.76+.16*Math.cos(i*29)+.1*o());for(let e of[a,a-d])l.push(Math.cos(i)*e,s(e),Math.sin(i)*e);if(e){let t=e*2;u.push(t-2,t-1,t,t,t-1,t+1)}}let d=new _t;d.setAttribute(`position`,new U(l,3)),d.setAttribute(`uv`,new U(new Float32Array(l.length/3*2),2)),d.setIndex(u),d.computeVertexNormals(),e.put(d,a,n,0,i);for(let l=0;l<Math.ceil(19*r);l++){let l=t+o()*r,u=.0463-c*(.27+1.27*o()),d=22e-5+.00105*o()**2,f=new Qe(d,10,5,0,2*g,0,g/2);f.scale(1,.41,1),e.put(f,a,n+Math.cos(l)*u,s(u)+7e-5,i+Math.sin(l)*u)}}}function Xl(e,t){let n=new K;n.name=`Glazed coffee service`,n.userData.surfaceMotion=new V,e.add(n);let r={};for(let e of[`mug`,`tea`])r[e]=t[e].clone(),r[e].defines={LOCAL_OBJECT_LIGHT:1};let i=new Y({color:`#bd8e67`,map:t.mug.map,normalMap:t.mug.normalMap,roughness:.96,metalness:0});i.defines={LOCAL_OBJECT_LIGHT:1};let a=r.mug.clone();a.color.set(`#988568`),a.roughness=.22,a.clearcoat=1,a.clearcoatRoughness=.075;let o=new m(n);function s(e,t){let s=.8801;r.tea.name=`Black coffee`,r.tea.clearcoat=0,r.tea.roughness=.102,r.tea.onBeforeCompile=r=>{r.uniforms.surfaceMotion={value:n.userData.surfaceMotion},r.uniforms.cupCentre={value:new V(e,t)},r.vertexShader=`uniform vec2 cupCentre,surfaceMotion; varying vec2 brewPoint;
`+r.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
 brewPoint=(position.xz-cupCentre)/.0482;
 float radial=length(brewPoint);float edgeDamp=1.-.77*smoothstep(.84,1.,radial);
 transformed.y+=surfaceMotion.y*edgeDamp*(.00093*dot(brewPoint,vec2(.62,.78))*sin(surfaceMotion.x*8.1)+.00031*cos(radial*11.-surfaceMotion.x*12.3));`),r.fragmentShader=`uniform vec2 surfaceMotion; varying vec2 brewPoint;
        float seed(vec2 p){return fract(sin(dot(p,vec2(37.3,71.1)))*13976.57);}
        float cremaGrain(vec2 p){
          vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(seed(i),seed(i+vec2(1,0)),f.x),mix(seed(i+vec2(0,1)),seed(i+1.),f.x),f.y);
        }
      `+r.fragmentShader.replace(`#include <color_fragment>`,`#include <color_fragment>
        float radial=length(brewPoint), sector=cremaGrain(brewPoint*3.1);
        float foam=smoothstep(.94-.16*sector,1.,radial+.023*cremaGrain(brewPoint*25.))
          *smoothstep(.29,.71,sector);
        // A trace of crema folds back into the brew near the side it was poured from.
        vec2 curl=brewPoint-vec2(-.23,.10);
        float angle=atan(curl.y,curl.x),ring=length(curl)-.475-.089*sin(2.*angle)-.032*sin(5.*angle);
        float film=exp(-abs(ring)*47.)*smoothstep(-.26,.60,curl.y+.35*curl.x)
          *(.23+.77*cremaGrain(brewPoint*17.));
        foam=max(foam,film*.68);
        vec2 cell=brewPoint*42., id=floor(cell);
        vec2 local=fract(cell)-.5-.25*vec2(seed(id)-.5,seed(id+32.)-.5);
        float dist=length(local), radius=.12+.21*seed(id+65.);
        float wall=1.-smoothstep(.02,.04+min(.15,fwidth(dist)),abs(dist-radius));
        diffuseColor.rgb=mix(diffuseColor.rgb*(.75+.50*pow(radial,3.)),vec3(.23,.094,.027)*(.58+.55*wall),foam*.91);
      `).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
 roughnessFactor=mix(roughnessFactor+.056*cremaGrain(brewPoint*3.7),.39,foam);`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
            // Submillimetre capillary waves spread from the ceramic wall when
            // a coach passes. Their slopes break up the window reflection.
            vec2 origin=brewPoint-vec2(-.78,.54);
            float r=length(origin), wavelength=17.;
            float strength=(.017+.12*surfaceMotion.y)*exp(-.84*r)*smoothstep(.015,.23,r);
            vec2 tilt=origin/max(.03,r)*strength*cos(r*wavelength-surfaceMotion.x*4.1);
            vec2 back=brewPoint-vec2(.51,-.79);
            float backR=length(back);
            tilt+=back/max(.09,backR)*(.009+.038*surfaceMotion.y)*exp(-1.7*backR)*sin(backR*23.-surfaceMotion.x*4.9);
            tilt*=1.-.28*foam;
            tilt+=vec2(.48,.88)*(.006+.017*surfaceMotion.y)*cos(dot(brewPoint,vec2(7.3,12.2))+surfaceMotion.x*1.9);
            normal=normalize(normal+mat3(viewMatrix)*vec3(tilt.x,0.,tilt.y));
          `)},h(o,[[0,.0014],[.031,.0014],[.032,0],[.038,.003],[.053,.008],[.07,.012],[.0754,.0158],[.0772,.017],[.077,.018],[.0752,.0187],[.073,.019],[.047,.015],[.033,.0105],[0,.0105]],e,s,t,r.mug),h(o,[[0,.0035],[.024,.0035],[.026,5e-4],[.029,5e-4],[.03,.003],[.035,.0055],[.041,.012],[.046,.021],[.049,.032],[.0515,.042],[.054,.048],[.0545,.0505],[.0535,.052],[.0518,.0523],[.0497,.0505],[.037,.031],[.02,.017]],e,.8908,t,r.mug),h(o,[[0,1e-4],[.043,1e-4],[.0462,3e-4],[.0475,8e-4],[.0482,.0018]].reverse(),e,.9358,t,r.tea,72),Yl(o,r,e,.9358,t);let c=new G(.0532,72e-5,8,72);o.put(c,a,e,.9426,t,[g/2,0,0]);let l=new G(.0765,75e-5,8,96);o.put(l,a,e,.8979,t,[g/2,0,0]);let u=new G(.0358,72e-5,8,72);o.put(u,a,e,.8965,t,[g/2,0,0]);let d=new G(.028,.0013,7,56);o.put(d,i,e,.8922,t,[g/2,0,0]),o.put(Jl(),a,e,s,t)}s(ql.x,ql.z),o.finish({indexed:!1});for(let e of n.children){let t=new Uint8Array(e.geometry.attributes.position.count*3).fill(255);e.geometry.setAttribute(`contactLight`,new It(t,3,!0))}return n}var Zl={"blue_metal_plate-wear":[256,512,1024,2048],"book-buckram":[256,512,640],"book-spines":[1024,1760],"brown_mud-color":[256,512,1024],"brown_mud-normal":[256,512,1024],"concrete_floor_worn_001-arm":[256,512,1024,1280],"concrete_floor_worn_001-color":[256,512,1024,2048],"concrete_floor_worn_001-normal":[256,512,1024,2048],"denim_fabric_04-color":[256,512,1024],"denim_fabric_04-normal":[256,512,1024],"denim_fabric_04-rough":[256,512,1024],"gravel_stones-surface":[256,512,1024],"grey_plaster_02-surface":[256,512,1024],"japanese_cedar_bark-arm":[256,512,1024,1280],"japanese_cedar_bark-color":[256,512,1024,2048,4096],"japanese_cedar_bark-normal":[256,512,1024,2048,4096],"metal_plate_02-arm":[256,512,1024,1280],"metal_plate_02-color":[512,1024,2048],"metal_plate_02-normal":[256,512,1024,2048],"polar_fleece-normal":[256,512,1024,1536],"polar_fleece-surface":[256,512,1024,1536],"quilt-needlework":[512,1024,2048],"rain-glass-rays":[256,512,780],"ribbed_corduroy-color":[512,1024,2048],"ribbed_corduroy-normal":[256,512,1024,2048],"ribbed_corduroy-surface":[256,512,1024,2048],"rough_linen-color":[256,512,1026],"rough_linen-normal":[256,512,1026],"rough_linen-rough":[256,512,1026],"rusty_painted_metal-arm":[256,512,1024,1280],"rusty_painted_metal-color":[256,512,1024,2048],"rusty_painted_metal-normal":[256,512,1024,2048],stoneware:[256,512],"tatami-normal":[512,768],"tatami-rush":[512,768],"wood_table_worn-arm":[256,512,1024],"wood_table_worn-color":[256,512,1024],"wood_table_worn-normal":[256,512,1024],"wood_table_worn-surface":[256,512,1024]};function Ql(e,t,n,r){let i=new V,a=$l(t,n,r);return(r,o)=>{let s=e.getBoundingClientRect();i.set(2*(r-s.left)/s.width-1,1-2*(o-s.top)/s.height);let c=n.userData.fisheye??0;return i.multiplyScalar((1+c*i.lengthSq()/2)/(1+c)),n.updateMatrixWorld(),t.updateMatrixWorld(),a(i)}}function $l(e,t,n){let r=new dt,i=new qe,a=new q,o=new oe,s=[],c=[],l=new He,u=new nt;return(d,f=t.far)=>{r.setFromCamera(d,t),r.far=f,r.near=t.near,s.length=0,e.traverseVisible(e=>{if(!e.isMesh||!e.layers.test(t.layers))return;let n=e.material;if(n.visible===!1||n.depthTest===!1||n.transparent&&n.depthWrite===!1&&n.opacity<.15)return;let c=e.isInstancedMesh?e:e.geometry;if(c.boundingSphere&&!r.ray.intersectsSphere(o.copy(c.boundingSphere).applyMatrix4(e.matrixWorld))||(c.boundingBox||c.computeBoundingBox(),i.copy(c.boundingBox).applyMatrix4(e.matrixWorld),!r.ray.intersectBox(i,a)))return;let l=i.containsPoint(r.ray.origin)?0:a.distanceTo(r.ray.origin);l<r.far&&s.push({mesh:e,distance:l})}),s.sort((e,t)=>e.distance-t.distance);let p=null;for(let{mesh:e,distance:n}of s){if(n>r.far)break;c.length=0;let i=e.geometry,a=e.raycast===Z.prototype.raycast&&!Array.isArray(e.material)&&i.drawRange.start%3==0&&!e.morphTargetInfluences&&Oo(i,f<t.far);if(a){l.copy(r.ray).applyMatrix4(u.copy(e.matrixWorld).invert());let{start:t,count:n}=i.drawRange;try{for(let o of a)if(l.intersectsBox(o.box))for(let a=0;a<o.pickBounds.length;a++){if(!l.intersectsBox(o.pickBounds[a]))continue;let s=o.start+a*384,u=Math.max(t,s),d=Math.min(t+n,o.end,s+384);d<=u||(i.setDrawRange(u,d-u),e.raycast(r,c))}}finally{i.setDrawRange(t,n)}}else e.raycast(r,c);for(let e of c)e.distance>=r.far||(p=e,r.far=e.distance)}let{origin:m,direction:h}=r.ray;if(n&&h.x>1e-4){let e=(Zt.x-m.x)/h.x;if(e>=r.near&&e<r.far){r.ray.at(e,a);let t=a.z-Zt.z,i=a.y-Zt.y;if(t>=0&&t<Zt.width&&i>=0&&i<Zt.height){let r=n.pinnedAt(t,i);if(r)return{bead:r,point:a.clone(),distance:e}}}}return p}}var eu=new Map([[`Olive moquette operator chair`,`seat`],[`Kanda service laptop`,`terminal`],[`Glazed coffee service`,`coffee`],[`Bench oscilloscope`,`scope`],[`Portable field-strength meter`,`meter`],[`Kanda shortwave receiver`,`tune`],[`Sliding pocket door`,`door`],[`Pocket door trailing leaf`,`door`],[`Sewn bedding`,`bed`],[`Bed frame`,`bed`],[`Workbench blinds`,`blinds`],[`Japanese black pine`,`pine`]]);function tu(e){return e.object?.userData?.pickLabels?.find(t=>e.faceIndex>=t.start&&e.faceIndex<t.end)?.label}function nu(e){if(!e)return null;if(e.object?.material?.userData?.roomAction)return e.object.material.userData.roomAction;if(e.bead)return`rain`;for(let t=e.object;t;t=t.parent){if(t.userData.roomAction)return t.userData.roomAction;if(eu.has(t.name))return eu.get(t.name)}let{x:t,y:n,z:r}=e.point;return t>.94&&t<1.57&&n>2.341&&n<2.9&&r>-1.615&&r<1.462?`overhead-`+Math.max(0,Math.min(3,Math.round((r+1.22)/.81))):t>1.07&&t<1.5&&r>-1.17&&r<-1.02&&n>.905&&n<1.35?`lamp`:`inspect`}function ru(e,t){if(!globalThis.roomPortable)return new ie(e).load(Rt(t));let n=new te;return e.itemStart(t),Vt(t).then(e=>new L().loadAsync(e)).then(e=>{n.image=e,n.needsUpdate=!0}).catch(()=>e.itemError(t)).finally(()=>e.itemEnd(t)),n}async function iu(e){let t=await new L().loadAsync(e);return await t.decode?.(),t}async function au(e){if(typeof createImageBitmap!=`function`)return iu(e);let t=await fetch(e);if(!t.ok)throw Error(`Could not fetch room texture: `+t.status);let n=await t.blob();try{return await createImageBitmap(n,{imageOrientation:`flipY`,premultiplyAlpha:`none`,colorSpaceConversion:`none`})}catch{let e=URL.createObjectURL(n);try{return await iu(e)}finally{URL.revokeObjectURL(e)}}}var ou=[];for(let e of[0,-.4,.4,-.8,.8])for(let t of[0,-.4,.4,-.8,.8])ou.push(new V(t,e));ou.sort((e,t)=>e.lengthSq()-t.lengthSq());function su(e){let t=new Map,r=new Map,i=new WeakMap,a=new Map,o=[],s=0,c=0,l=!1,u,d,f,p=0,m=0,h=0,g=!1,_=0,v=-1/0,x=new nt,S=new nt;function C(n,i){let a=`./`+n+`/`+i+`.webp`,o=i.startsWith(`can-`);if(n!==`materials`||!o&&!Zl[i])return ru(e,a);let s=t.get(i);if(s){let e=s.texture.clone();return s.aliases.add(e),e}let c=o?new te:ru(e,`./arrival/`+i+`.webp`),l={name:i,path:a,sizes:Zl[i]??[0,1],texture:c,aliases:new Set([c]),level:0,busy:!1,retry:0};return t.set(i,l),r.set(c.source,l),c}function w(){for(let[e,t]of a){if(s>=2)break;if(e.busy||performance.now()<e.retry||(a.delete(e),t<=e.level))continue;let n=t===e.sizes.length-1?e.path:`./detail/`+e.sizes[t]+`/`+e.name+`.webp`;e.busy=!0,s++,Vt(n).then(au).then(n=>{o.push({item:e,image:n,level:t})}).catch(()=>{s--,e.busy=!1,e.retry=performance.now()+3e3,e.explicit&&E(e,t),m=0,w()})}}function T(){let e=o.shift();if(!e){a.size&&s<2&&w();return}let{item:t,image:n,level:r}=e,i=t.texture.image;if(i)for(let e of t.aliases)e.dispose();t.texture.image=n;for(let e of t.aliases)e.needsUpdate=!0;i?.close?.(),t.level=r,t.busy=!1,s--,t.affectsFixedLighting&&c++,w()}function E(e,t){t>e.level&&a.set(e,Math.max(t,a.get(e)??0))}function D(e,t){u=e,u.traverse(e=>{for(let n of[].concat(e.material??[])){if(i.has(n))continue;let e=b(n).filter(({texture:e})=>r.has(e.source));for(let{texture:i}of e){let e=r.get(i.source);e.aliases.add(i),t.has(n)&&(e.affectsFixedLighting=!0)}i.set(n,e)}})}function O(e,t,a){if(!e?.face)return;let o=e.object.material,s=i.get(Array.isArray(o)?o[e.face.materialIndex]:o);if(!s?.length)return;let c=n(e,t,a);if(!c)return;let l=e.object.geometry.attributes.finish?.getX(e.instanceId);for(let e of s){let{texture:t,finishes:n}=e;if(n&&!n.includes(l))continue;let i=r.get(t.source);if(!t.image?.width||i.level===i.sizes.length-1)continue;let a=y(c,e,i.name),o=i.level;for(;o+1<i.sizes.length&&a>i.sizes[o]*1.1;)o++;E(i,o)}w()}function k(e){for(let n of t.values())(e===`binding`&&n.name.startsWith(`book-`)||e===`fridge`&&n.name.startsWith(`can-`))&&(n.explicit=!0,E(n,n.sizes.length-1));w()}function A(e,t,n){if(!(!l||n<p||!u)){if(p=n+120,e!==f&&(f=e,d=$l(u,e)),!x.equals(e.matrixWorld)||!S.equals(e.projectionMatrix)||h!==t){x.copy(e.matrixWorld),S.copy(e.projectionMatrix),h=t,m=0,_++;for(let e of a.keys())e.explicit||a.delete(e);if(n-v<480)return}if(!g&&m<ou.length){let t=_,r=()=>{if(g=!1,globalThis.document?.hidden||t!==_||!x.equals(e.matrixWorld)||!S.equals(e.projectionMatrix)||e.userData.reading)return;v=n;let r=Math.max(4,h*S.elements[5]*.52/512);O(d(ou[m++],Math.min(r,e.far)),e,h)};g=!0,globalThis.requestIdleCallback?requestIdleCallback(r,{timeout:350}):setTimeout(r,0)}w()}}return{load:C,applyReady:T,inspect:k,index:D,update:A,point(e){l&&f&&!f.userData.reading&&O(e,f,h)},explore(){l=!0},get lightingRevision(){return c}}}function cu(){let e=f(17519),t=c(768,3072,(t,n,r)=>{t.fillStyle=`black`,t.fillRect(0,0,n,r),t.scale(n/.742,r/3.18),t.translate(-.84,1.592),t.globalCompositeOperation=`lighter`;for(let n=0;n<52;n++){let n=.88+e()*.65,r=-1.45+e()*2.99,i=7+Math.floor(e()*32),a=e()*Math.PI;for(let o=0;o<i;o++){let i=a+(e()-.5)*.84,o=.006+e()**2*.061,s=n+(e()-.5)*.095,c=r+(e()-.5)*.125;t.strokeStyle=`rgba(245,0,22,`+(.13+e()*.43)+`)`,t.lineWidth=45e-5+e()*93e-5,t.beginPath(),t.moveTo(s,c),t.quadraticCurveTo(s+.44*o*Math.cos(i+.14),c+.44*o*Math.sin(i+.14),s+o*Math.cos(i),c+o*Math.sin(i)),t.stroke()}}for(let[n,r,i]of[[1.059,.837,.053],[1.148,.366,.048],[.986,-.246,.059]]){let a=e();for(let o=0;o<28;o++){let o=a+.06+e()*.23;t.strokeStyle=`rgba(0,200,57,`+(.16+e()*.62)+`)`,t.lineWidth=9e-4+e()*.0019,t.beginPath(),t.arc(n,r,i+(e()-.5)*.0016,a,o),t.stroke(),a=o+e()*.072}}for(let n=0;n<95;n++){let n=.85+e()*.54,r=-1.5+e()*3.02,i=.018+.065*e();t.save(),t.translate(n,r),t.rotate(e()*Math.PI),t.scale(.47,1.3);let a=t.createRadialGradient(0,0,0,0,0,i);a.addColorStop(0,`rgba(0,0,200,.65)`),a.addColorStop(.52,`rgba(0,0,190,.34)`),a.addColorStop(1,`rgba(0,0,155,0)`),t.fillStyle=a,t.fillRect(-i,-i,2*i,2*i),t.restore()}t.lineCap=`round`;for(let[n,r,i,a,o,s]of[[.955,1.27,.065,.22,-.16,125],[1.119,1.118,.12,.105,.32,148],[1.038,.91,.145,.066,-.77,98],[.995,.725,.072,.16,-.14,97],[1.218,.39,.15,.11,.095,86]])for(let c=0;c<s;c++){let s=e()+e()-1,c=e()+e()-1,l=n+i*s,u=r+a*c,d=.009+.097*e()**1.75,f=d*(o+.3*s+.056*(e()-.5)),p=.006*(.4+e())*(s-.45),m=.13+.4*e();t.lineWidth=44e-5+68e-5*e(),t.strokeStyle=`rgba(182,0,218,`+m+`)`,t.beginPath(),t.moveTo(l,u),t.quadraticCurveTo(l+f*.51+p,u+d*.43,l+f,u+d),t.stroke()}for(let n=0;n<53;n++){let n=ql.x-.01+.01*e(),r=ql.z+.003+.012*e(),i=.08+.036*e(),a=e()*2*Math.PI;t.lineWidth=52e-5+e()*69e-5,t.strokeStyle=`rgba(190,0,174,`+(.2+.37*e())+`)`,t.beginPath(),t.arc(n,r,i,a,a+.078+.24*e()),t.stroke()}});return t.colorSpace=``,t}function lu(e,t){let n=su(e),i=(e,r,i=!0,a=[1,1])=>{let o=n.load(e,r);return o.colorSpace=i?jt:``,o.wrapS=o.wrapT=Oe,o.repeat.set(...a),o.anisotropy=Math.min(8,t),o},a={};for(let e of[`rusty_painted_metal`,`metal_plate_02`,`japanese_cedar_bark`,`concrete_floor_worn_001`,`wood_table_worn`])a[e===`wood_table_worn`?`woodBoards`:e]={map:i(`materials`,e+`-color`),normalMap:i(`materials`,e+`-normal`,!1),roughnessMap:i(`materials`,e+`-arm`,!1)};for(let e of[`rough_linen`,`denim_fabric_04`,`brown_mud`])a[e]={map:i(`materials`,e+`-color`),normalMap:i(`materials`,e+`-normal`,!1),roughnessMap:i(`materials`,e+`-rough`,!1)};for(let e of[`grey_plaster_02`,`wood_table_worn`,`gravel_stones`])a[e]=i(`materials`,e+`-surface`,!1);let o=(e,t=.6,n=.1,r={})=>new Y({color:e,roughness:t,metalness:n,...r}),s=(e,t,n,r,i,s={})=>o(t,n,r,{...a[e],normalScale:new V(i,i),...s}),l=i(`materials`,`blue_metal_plate-wear`,!1);a.corduroy={map:i(`materials`,`ribbed_corduroy-color`),normalMap:i(`materials`,`ribbed_corduroy-normal`,!1),surface:i(`materials`,`ribbed_corduroy-surface`,!1)};let u=[1/.2733,1/.2715];a.fleece={surface:i(`materials`,`polar_fleece-surface`,!1,u),normalMap:i(`materials`,`polar_fleece-normal`,!1,u),stitchMap:i(`materials`,`quilt-needlework`,!1)},a.fleece.stitchMap.wrapS=a.fleece.stitchMap.wrapT=rt,a.rubberGrain=i(`materials`,`rubber_tiles-grain`,!1);let d=(e,t)=>({normalMap:i(`materials`,e+`-normal`,!1),normalScale:new V(t,t),roughnessMap:i(`materials`,e+`-rough`,!1)}),p=d(`ceramic-glaze`,.14),m=i(`materials`,`stoneware`),h=d(`rubber-skin`,.28),g={normalMap:a.metal_plate_02.normalMap,normalScale:new V(.09,.09),roughnessMap:a.metal_plate_02.roughnessMap},_=(e,t=.76,n=.19,i=.019)=>r(new at({color:e,roughness:t,metalness:n,clearcoat:.49,clearcoatRoughness:.245,map:v,normalMap:a.metal_plate_02.normalMap,normalScale:new V(.11,.11)}),l,void 0,i,!0),v=i(`materials`,`enamel`),y=c(256,384,(e,t,n)=>{let r=f(712);e.fillStyle=`#d6c49b`,e.fillRect(0,0,t,n);for(let i=0;i<4100;i++)e.fillStyle=r()<.5?`#52281420`:`#fffbdb31`,e.fillRect(r()*t,r()*n,r()*5,1);e.font=`bold 32px monospace`;for(let t=0;t<6;t++){let n=t*64;e.fillStyle=`#93442b`,e.fillRect(15,n+12,8,39),e.fillRect(29,n+48,206,2),e.fillStyle=`#362d24`,e.fillText(`KS–07  /  `+String(t+1).padStart(2,`0`),35,n+42,196)}}),b=c(256,256,(e,t,n)=>{let r=e.createRadialGradient(128,128,23,128,128,124);r.addColorStop(0,`#161810cf`),r.addColorStop(.48,`#20221ab5`),r.addColorStop(1,`#1a1c1500`),e.fillStyle=r,e.fillRect(0,0,t,n)}),x=new Re({map:b,transparent:!0,opacity:.82,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1});x.userData.noShadow=!0;let S=cu(),C={contactShade:x,drawerLabels:o(`#fff4d8`,.92,0,{map:y,emissiveMap:y,emissive:`#ffdfa1`,emissiveIntensity:.062}),worktop:r(new at({color:`#b6ad98`,map:v,normalMap:a.metal_plate_02.normalMap,normalScale:new V(.08,.08),metalness:.025,roughness:.66,roughnessMap:a.metal_plate_02.roughnessMap,clearcoat:.94,clearcoatRoughness:.13}),l,S,void 0,!0),ivory:_(`#c7c4b2`),terminal:_(`#ead8b6`,.47,.19,.0039),chalk:_(`#e6e2cc`),wallGrain:a.grey_plaster_02,panel:_(`#b0ac99`),ceiling:_(`#797767`,.76,.24),cabinet:_(`#c6c3a8`,.75,.135,.005),shadow:_(`#575851`),red:_(`#9b3325`),black:_(`#363934`),olive:_(`#616857`),floor:s(`concrete_floor_worn_001`,`#96968d`,.9,.07,.6),redMetal:s(`rusty_painted_metal`,`#bb7d65`,.78,.45,.48),iron:s(`metal_plate_02`,`#b1aea0`,.68,.66,.34),steel:new at({color:`#aaa9a0`,roughness:.46,metalness:.89,anisotropy:.62,...g}),brass:new at({color:`#af945e`,roughness:.49,metalness:.84,anisotropy:.47,...g}),rubber:o(`#343631`,.96,.02,h),gasket:o(`#1d2421`,.9,.04,h),pot:new at({...p,map:m,color:`#71978b`,roughness:.44,metalness:.04,clearcoat:.8,clearcoatRoughness:.155}),earth:s(`brown_mud`,`#cab69c`,.96,0,.82),bark:s(`japanese_cedar_bark`,`#fff0cc`,.91,.005,.94,{emissiveMap:a.japanese_cedar_bark.map,emissive:`#dfc299`,emissiveIntensity:.38}),tile:o(`#656b5d`,.57,.17,p),mug:new at({...p,color:`#99937e`,map:m,roughness:.37,metalness:.018,clearcoat:.96,clearcoatRoughness:.076}),tea:new at({color:`#4a2915`,roughness:.117,metalness:0,clearcoat:.26,clearcoatRoughness:.09,ior:1.333}),wood:new at({color:`#d7c9ad`,...a.woodBoards,normalScale:new V(.25,.25),roughness:.81,metalness:.015,clearcoat:.28,clearcoatRoughness:.36,clearcoatRoughnessMap:a.woodBoards.roughnessMap}),wire:o(`#252b27`,.82,.08,h)};C.cabinet.defines={...C.cabinet.defines,PROBED_ENAMEL:1},C.cabinet.clearcoat=.26,C.cabinet.clearcoatRoughness=.43;for(let[e,t]of Object.entries({wallPhoto:`wall-panel`,servicePhoto:`service-panel`,cabPhoto:`cabinet-enamel`}))C[e]=o(`#ffffff`,.82,.26,{map:i(`objects`,t),roughnessMap:a.rusty_painted_metal.roughnessMap,normalMap:a.rusty_painted_metal.normalMap,normalScale:new V(.23,.23)});let w=(e,t)=>o(e,.38,.12,{emissive:e,emissiveIntensity:t});Object.assign(C,{tube:w(`#ffbd77`,3.8),diffuser:w(`#ffa05f`,1.85),cyan:w(`#96e3ec`,1.9),redLED:w(`#fa4122`,2.9),ice:w(`#d0e4db`,2.5),blackGlass:o(`#182b28`,.18,.32)});for(let e of[C.steel,C.brass,C.blackGlass])e.userData.railGloss=!0;C.sign=Ds(i(`objects`,`characters`),l),C.tatami=new Y({map:i(`materials`,`tatami-rush`),normalMap:i(`materials`,`tatami-normal`,!1),normalScale:new V(.72,.72),roughness:.88}),C.tatamiHeri=new Y({color:`#414e47`,normalMap:a.rough_linen.normalMap,normalScale:new V(.26,.26),roughness:.94});for(let[e,t]of Object.entries({drawerFace:`worktop-drawers`,vent:`vent-face`,receiver:`receiver`,switchbox:`switchbox`}))C[e]=o(`#f2eada`,.71,.24,{map:i(`objects`,t),roughnessMap:a.rusty_painted_metal.roughnessMap,normalMap:a.metal_plate_02.normalMap,normalScale:new V(.09,.09)});let T=i(`objects`,`upper-locker`);return C.lockerFaces=[.69,.47,.76,.58].map(e=>o(`#ffffff`,e,.1,{map:T,normalMap:a.metal_plate_02.normalMap,normalScale:new V(.09,.09),roughnessMap:a.rusty_painted_metal.roughnessMap})),C.berthTube=C.tube.clone(),C.berthTube.name=`Berth service tube`,C.enamelWear=l,C.ceiling.clearcoat=.19,C.ceiling.clearcoatRoughness=.46,{m:C,file:i,mat:o,scans:a,textures:n}}var uu={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},du={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},fu={position:`POSITION`,normal:`NORMAL`,uv:`TEXCOORD_0`,lining:`_LINING`,foldLight:`_FOLDLIGHT`,fixtureLight:`_FIXTURELIGHT`};function pu(e,t){t.translation&&e.position.fromArray(t.translation),t.rotation&&e.quaternion.fromArray(t.rotation),t.scale&&e.scale.fromArray(t.scale)}async function mu(e,t,n,r){e.byteOffset%4&&(e=new Uint8Array(e));let i=new DataView(e.buffer,e.byteOffset,e.byteLength),a=20+i.getUint32(12,!0),o=a+8;if(i.getUint32(0,!0)!==1179937895||i.getUint32(8,!0)!==e.byteLength||i.getUint32(a+4,!0)!==5130562)throw Error(`Invalid sewn bedding buffer`);let s=JSON.parse(new TextDecoder().decode(e.subarray(20,a)));function c(t){let n=s.accessors[t],r=s.bufferViews[n.bufferView],i=uu[n.componentType],a=du[n.type];if(!i||!a)throw Error(`Unknown sewn bedding attribute format`);let c=i.BYTES_PER_ELEMENT,l=r.byteStride?r.byteStride/c:a,u=n.byteOffset??0,d=n.count*l,f=u+d*c,p=o+(r.byteOffset??0);if(f>r.byteLength||p+f>e.byteLength)throw Error(`Incomplete sewn bedding attribute`);let m=new i(e.buffer,e.byteOffset+p+u,d);if(l===a)return new lt(m,a,n.normalized);let h=new pt(m,l);return new B(h,a,0,n.normalized)}let l=s.nodes[s.scenes[s.scene??0].nodes[0]],u=new K;u.name=`Sewn bedding`,pu(u,l);let d=r??an({scan:t,nap:t.roughnessMap},n);for(let e of l.children){let t=s.nodes[e],[n]=s.meshes[t.mesh].primitives,r=s.materials[n.material].name,i=d[r];if(!i)throw Error(`Unknown bedding fabric: `+r);let a=new _t;a.setIndex(c(n.indices));for(let[e,t]of Object.entries(fu))a.setAttribute(e,c(n.attributes[t]));let{min:o,max:l}=s.accessors[n.attributes.POSITION];a.boundingBox=new qe,a.boundingBox.min.fromArray(o),a.boundingBox.max.fromArray(l),a.boundingSphere=a.boundingBox.getBoundingSphere(new oe);let f=new Z(a,i);f.userData={...t.extras},f.name=t.extras.label,f.castShadow=f.receiveShadow=!0,pu(f,t),u.add(f)}return u.updateMatrixWorld(!0),u}function hu(e,t,n,r,i=!1){let a=i?Bt:Wt.bedding,o,s=e=>Lt(t.resolveURL(e)).then(e=>(o??=an({scan:n,nap:n.roughnessMap},r),mu(e,n,r,o))),c=i;t.itemStart(a);let l=s(a).catch(e=>{if(!i)throw e;return c=!1,s(Wt.bedding)});return l.then(t=>e.add(t)).catch(()=>t.itemError(a)).finally(()=>t.itemEnd(a)),async()=>{if(!c)return;let e=await l,t=await s(Wt.bedding);for(let n of e.children){let e=t.getObjectByName(n.name);n.geometry.dispose(),n.geometry=e.geometry}}}function gu(e,t){let n=new K;n.name=`Kanda shortwave receiver`,n.position.set(1.184,.883,-.63),n.rotation.y=-.66,n.scale.setScalar(1.24),e.add(n);let i=new m(n);for(let e of[-.139,.139])for(let n of[-.081,.071])i.rod(d(e,-.002,n),d(e,.012,n),.014,t.rubber,20,.012);i.box(0,.1065,0,.359,.191,.218,t.olive,.012),i.box(0,.105,.108,.363,.187,.017,t.iron,.007);let a=c(1200,632,(e,t,n)=>{let r=e.createLinearGradient(0,0,t*.65,n);r.addColorStop(0,`#b8b3a0`),r.addColorStop(.65,`#a6a493`),r.addColorStop(1,`#8e8e80`),e.fillStyle=r,e.fillRect(0,0,t,n),e.fillStyle=`#38403b`,e.font=`600 34px "Hiragino Kaku Gothic ProN",sans-serif`,e.fillText(`神田通信機`,68,56),e.font=`21px monospace`,e.fillText(`SR–7     HF COMMUNICATIONS RECEIVER`,361,49),e.lineWidth=4,e.strokeStyle=`#656a5e`,e.beginPath(),e.moveTo(37,77),e.lineTo(1163,77),e.stroke(),e.textAlign=`center`,e.font=`bold 23px sans-serif`,e.fillText(`選 局`,1022,108);for(let[t,n,r]of[[631,`帯 域`,`BAND`],[850,`音 量`,`VOLUME`],[1077,`微調整`,`FINE`]]){e.font=`bold 22px sans-serif`,e.fillText(n,t,377),e.font=`bold 18px monospace`,e.fillText(r,t,587);for(let n=-10;n<=10;n++)e.save(),e.translate(t,474),e.rotate(n*.222),e.fillRect(-1.5,-69,3,n%5?7:14),e.restore()}e.font=`bold 19px monospace`,e.fillText(`AGC   SLOW   FAST`,230,551),e.fillStyle=`#555847`,e.font=`18px monospace`,e.fillText(`455 kHz IF`,230,584)}),o=new Y({map:a,emissiveMap:a,emissive:`#fff1cb`,emissiveIntensity:.105,color:`#f3f0e3`,metalness:.13,roughness:.5,normalMap:t.iron.normalMap,normalScale:new V(.054,.054)});r(o,t.enamelWear),i.face(0,.105,.117,.35,.184,o);let s=c(1024,336,(e,t,n)=>{let r=e.createLinearGradient(0,0,0,n);r.addColorStop(0,`#063c40`),r.addColorStop(.36,`#207478`),r.addColorStop(.65,`#15585a`),r.addColorStop(1,`#092d32`),e.fillStyle=r,e.fillRect(0,0,t,n),e.font=`bold 43px monospace`,e.fillStyle=`#b1d8c4`,e.fillText(`短波`,45,76),e.font=`22px monospace`,e.fillText(`MHz     LSB    自動選局`,240,72),e.fillStyle=`#83bcab`,e.fillRect(38,98,t-76,2),e.textAlign=`center`;for(let n=0;n<=80;n++){let r=43+(t-86)*n/80,i=n%10==0;e.fillStyle=i?`#d2e7c7`:`#8fbda6`,e.fillRect(r,143,i?4:2,i?36:n%5==0?27:16),i&&(e.font=`29px monospace`,e.fillText((6.7+n*.01).toFixed(1),r,221))}e.textAlign=`left`,e.font=`21px monospace`,e.fillStyle=`#a7c6ab`,e.fillText(`BANDSPREAD   /   周波数`,42,291)});i.box(-.028,.139,.12,.241,.063,.011,t.gasket,.005);let l=new Re({map:s,color:new J(1.13,1.45,1.43)});i.face(-.028,.139,.126,.227,.052,l);let u=new K;u.name=`Motorized shortwave dial cursor`,n.add(u),u.position.set(-.028,.139,.1276);let f=new m(u);f.box(0,5e-4,0,.0011,.03,7e-4,new Re({color:new J(1.42,.68,.26)}),22e-5),f.box(0,.017,0,.0062,.004,.0012,t.brass,4e-4),f.finish();let p=new at({color:`#88b3a0`,transparent:!0,opacity:.075,roughness:.15,metalness:.06,clearcoat:.9,clearcoatRoughness:.08,depthWrite:!1});i.box(-.028,.139,.13,.232,.057,.0031,p,.0012);let h=c(480,180,(e,t,n)=>{e.fillStyle=`#b9b797`,e.fillRect(0,0,t,n),e.font=`19px monospace`,e.fillStyle=`#34483c`,e.fillText(`S`,20,46);for(let t=0;t<16;t++){let n=51+t*25;e.fillStyle=t<10?`#35473e`:`#9c4936`,e.fillRect(n,53,2,t%2?15:27),t%2==0&&(e.font=`17px monospace`,e.fillText(t<10?t+1:`+`+(t-8)*5,n-6,45))}e.fillStyle=`#425445`,e.font=`19px monospace`,e.fillText(`SIGNAL`,29,145)});i.box(-.108,.082,.121,.096,.032,.01,t.gasket,.003),i.face(-.108,.082,.127,.089,.025,new Y({map:h,emissiveMap:h,emissive:`#ffdd9f`,emissiveIntensity:.28,roughness:.7}));let _=new K;_.position.set(-.15,.083,.1282),n.add(_);let v=new m(_);v.box(0,0,0,.0016,.017,64e-5,t.red,2e-4),v.finish(),i.box(-.108,.082,.13,.093,.029,.0026,p,.001);for(let[e,n,r,a]of[[.123,.129,.027,.8],[.009,.059,.012,-.47],[.073,.059,.012,.89],[.139,.059,.012,-1.12]]){i.rod(d(e,n,.117),d(e,n,.122),r*1.16,t.iron,40),i.put(Hl(r,.0175),t.black,e,n,.122,[g/2,0,0]),i.rod(d(e,n,.1398),d(e,n,.1414),r*.54,t.iron,36);let o=Math.sin(a)*r,s=Math.cos(a)*r;i.rod(d(e+o*.22,n+s*.22,.14150000000000001),d(e+o*.77,n+s*.77,.14150000000000001),r*.047,t.chalk,8)}for(let e of[-.166,.166])for(let n of[.025,.183])i.rod(d(e,n,.117),d(e,n,.11900000000000001),.004,t.steel,12),i.box(e,n,.1192,.005,9e-4,6e-4,t.gasket,2e-4,[0,0,e+n]);i.box(0,.204,-.012,.292,.003,.124,t.shadow,.004);for(let e=0;e<20;e++)i.box(0,.206,-.069+e*.006,.283,.003,.0034,t.olive,9e-4);for(let e of[-.162,.163])i.wire([[e,.041,.11900000000000001],[e,.041,.139],[e,.049,.14600000000000002],[e,.16,.14600000000000002],[e,.168,.139],[e,.168,.11900000000000001]],.0037,t.steel,12);for(let e=0;e<3;e++){let n=-.109+e*.071;i.rod(d(n,.088,-.104),d(n,.088,-.123),.009,t.brass,16),i.rod(d(n,.088,-.121),d(n,.088,-.127),.0058,t.rubber,14)}return i.finish(),{group:n,update(e,t=Dl(e)){_.position.x=-.144+.069*El(e-.1),u.position.x=-.028+(t-.5)*.208}}}var _u=e=>d(1.009+e*.016,.901,.603+e*.004),vu=[-g/2,0,-g/2],yu=1.145,bu=.662;function xu(){let e=c(512,864,(e,t,n)=>{e.fillStyle=`#ded2aa`,e.fillRect(0,0,t,n),e.strokeStyle=`#333932`,e.lineWidth=7,e.strokeRect(12,12,t-24,n-24),e.textAlign=`center`,e.fillStyle=`#323930`,e.fillRect(28,28,456,157),e.font=`bold 93px monospace`,e.fillStyle=`#ebe2c4`,e.fillText(`KS · 07`,256,139),e.fillStyle=`#303531`,e.font=`900 151px sans-serif`,e.fillText(`SYNC`,256,357,428),e.font=`bold 146px monospace`,e.fillText(`75Ω`,256,526),e.fillRect(50,584,412,7),e.font=`bold 74px monospace`,e.fillText(`CH 1`,353,753),e.fillStyle=`#a13322`,e.fillText(`CH 2`,143,753)});return new Y({map:e,roughness:.48})}function Su(e,t){let n=yu,r=bu;e.box(n,.885,r,.088,.009,.052,t.gasket,.003),e.box(n,.895,r,.088,.015,.053,t.olive,.003),e.box(n,.902,r,.089,.002,.054,t.iron,.001),e.box(n,.904,r,.089,.0035,.054,t.olive,.0015),e.face(n,.906,r,.039,.067,xu(),vu);for(let i of[-1,1])for(let a of[-1,1]){let o=n+.038*i,s=r+.021*a;e.rod(d(o,.905,s),d(o,.9067,s),.0027,t.steel,12),e.box(o,.90675,s,.0036,2e-4,7e-4,t.shadow,0,[0,a+i*.5,0])}let i=-Math.atan(.25);e.box(1.041,.886,.611,.103,.012,.045,t.rubber,.004,[0,i,0]),e.box(1.041,.892,.611,.101,.004,.044,t.iron,.0018,[0,i,0]);for(let n=0;n<5;n++){let r=_u(n);e.box(r.x,.894,r.z,.012,.003,.034,t.brass,.001,[0,i,0]);for(let i of[-1,1]){let a=r.x-i*.0027,o=r.z+i*.0108;e.rod(d(a,.895,o),d(a,.896,o),.0049,t.gasket,12),e.rod(d(a,.896,o),d(a,.898,o),.0038,t.steel,12,.0033),e.box(a,.8981,o,.0052,3e-4,8e-4,t.gasket,0,[0,n*1.38,0])}e.rod(d(r.x,.895,r.z),r,.0032,t.brass,12),e.rod(r,d(r.x,.903,r.z),.0046,t.steel,16,.004),e.box(r.x,.9031,r.z,.0058,25e-5,9e-4,t.iron,0,[0,n*.91,0]),n<4&&e.box(r.x+.008,.897,r.z+.002,.002,.009,.042,t.rubber,8e-4,[0,i,0])}}function Cu(e,t,n,r,i,a){let o=a?r.wire:r.red,s=(e,n,r,a,o=r,s=16)=>t.rod(d(-e,.151,i),d(-n,.151,i),r,a,s,o);s(.293,.303,.012,r.steel),s(.298,.307,.013,r.brass,.013,12),s(.307,.316,.0102,r.steel),s(.315,.336,.009,o,.0047);for(let e=0;e<4;e++)s(.316+e*.004,.318+e*.004,.0097-e*8e-4,o);let c=n.localToWorld(d(-.335,.151,i)),l=n.localToWorld(d(-.36,.151,i)),u=yu+(a?-.022:.022),f=.7160000000000001;e.wire([c.toArray(),l.toArray(),[l.x-.009,.97,l.z-.009],[l.x-.011,.924,l.z+.006],[u-.043,.892,.7500000000000001+a*.013],[u-.012,.885,.7500000000000001+a*.012],[u,.89,.7370000000000001],[u,.894,f]],.0035,o,12,10);let p=(t,n,r,i,a=r,o=16)=>e.rod(d(u,.894,f-t),d(u,.894,f-n),r,i,o,a);p(0,.014,.004,o,.0069);for(let e=0;e<3;e++)p(.003+e*.003,.0043+e*.003,.0057+e*55e-5,o);p(.014,.021,.007,r.steel),p(.021,.029,.009,r.brass,.009,6),p(.025,.028,.009,r.gasket)}function wu(e,t,n,r,i){let a=_u(i?3:0),o=a.clone().add(d(.005,.001,-.046)),s=i?[[1.157,.94,.282],[1.165,.899,.338],[1.178,.887,.403],[1.164,.887,.454],[1.104,.89,.494]]:[[1.176,.943,.295],[1.198,.904,.347],[1.205,.89,.395],[1.167,.892,.438],[1.08,.894,.466]];e.wire([...n.map(e=>e.toArray()),...s,[o.x+.012,.899,o.z-.049],[o.x,.9,o.z-.026],o.toArray()],.0023,r,10,12);let c=e=>o.clone().lerp(a,e);e.rod(o,c(.69),.0043,r,14,.006);for(let t=0;t<5;t++)e.rod(c(.06+t*.086),c(.095+t*.086),.005+t*32e-5,r,14);e.rod(c(.6),c(.67),.0074,r,16),e.rod(c(.69),c(.83),.0046,t.steel,12,.0024);for(let n of[-1,1])e.rod(c(.82),a.clone().add(d(n*.0028,-.0015,0)),.0012,t.steel,8)}function Tu(e,n){let r=new K;r.name=`Portable field-strength meter`,r.position.set(1.299,.925,.324),r.rotation.set(-.91,-.78,0,`YXZ`),r.scale.set(1,.9,.45),e.add(r);let i=new m(r);i.box(0,.102,0,.296,.195,.166,n.black,.013),i.box(0,.106,.081,.281,.169,.017,n.iron,.007),i.box(-.049,.128,.093,.139,.088,.014,n.gasket,.009);let a=c(640,380,(e,t,n)=>{let r=e.createLinearGradient(0,0,t*.18,n);r.addColorStop(0,`#d3caaf`),r.addColorStop(.67,`#e4d8b6`),r.addColorStop(1,`#b8ab8f`),e.fillStyle=r,e.fillRect(0,0,t,n),e.save(),e.translate(t*.5,n*.97),e.textAlign=`center`;for(let t=0;t<=40;t++){let n=(t/40-.5)*1.63,r=t%4==0;e.strokeStyle=t>=34?`#9c4030`:`#393c32`,e.lineWidth=r?3.4:1.55,e.beginPath(),e.moveTo(Math.sin(n)*300,-Math.cos(n)*300),e.lineTo(Math.sin(n)*(r?268:284),-Math.cos(n)*(r?268:284)),e.stroke(),t%8==0&&(e.fillStyle=e.strokeStyle,e.font=`24px serif`,e.fillText(String(t/4),Math.sin(n)*241,-Math.cos(n)*241+8))}e.font=`24px "Hiragino Mincho ProN",serif`,e.fillStyle=`#4d4738`,e.fillText(`電界強度`,0,-113),e.font=`20px monospace`,e.fillText(`μV/m`,0,-78),e.restore()});i.face(-.049,.13,.101,.125,.074,new Y({map:a,roughness:.47,metalness:.02}));let o=new K;o.name=`Field meter moving coil`,o.position.set(-.049,.095,.103),r.add(o);let s=new m(o);s.rod(d(0,-.008,3e-4),d(0,.058,3e-4),.00106,n.red,9,31e-5),s.rod(d(0,.048,3e-4),d(0,.059,3e-4),59e-5,n.gasket,8,23e-5),s.box(0,-.005,4e-4,.0065,.009,.0019,n.brass,.0015),s.finish(),i.rod(d(-.049,.095,.101),d(-.049,.095,.106),.0038,n.brass,18);let l=new at({color:`#a6bab2`,transparent:!0,opacity:.105,roughness:.1,metalness:.04,clearcoat:1,clearcoatRoughness:.08,depthWrite:!1});i.box(-.049,.13,.108,.127,.076,.0024,l,.001);for(let e of[-1,1])i.rod(d(-.049+e*.075,.174,.09),d(-.049+e*.075,.174,.099),.0038,n.brass,14),i.box(-.049+e*.075,.174,.1,.0045,7e-4,55e-5,n.gasket,2e-4,[0,0,e*.5]);let u=t(`M-7　検波器`,{color:`#cdbf98`,paper:`#37413a`});i.face(.075,.085,.099,.077,.017,u);let f=c(736,720,(e,t,n)=>{e.fillStyle=`#303831`,e.fillRect(0,0,t,n),e.textAlign=`center`,e.fillStyle=`#cfc6a4`,e.strokeStyle=`#b5af91`;let r=.54*t,i=.407*n;for(let t=0;t<=16;t++){let n=(t/16-.5)*3.28;e.lineWidth=t%4==0?4:2,e.beginPath(),e.moveTo(r+198*Math.sin(n),i-198*Math.cos(n)),e.lineTo(r+(t%4==0?221:209)*Math.sin(n),i-(t%4==0?221:209)*Math.cos(n)),e.stroke()}e.font=`28px Georgia`,[`×1`,`×3`,`×10`].forEach((t,n)=>{let a=(n-1)*.95;e.fillText(t,r+246*Math.sin(a),i-246*Math.cos(a))}),e.font=`23px "Hiragino Mincho ProN",serif`,e.fillText(`零点`,125,609),e.fillText(`校正`,528,609)});i.face(.072,.102,.091,.112,.132,new Y({map:f,roughness:.62,metalness:.13,normalMap:n.iron.normalMap,normalScale:new V(.042,.042)}));let p=new at({color:`#39382e`,roughness:.39,clearcoat:.35,clearcoatRoughness:.29,normalMap:n.iron.normalMap,normalScale:new V(.054,.054)});for(let[e,t,r,a]of[[.077,.123,.026,-.68],[.036,.05,.009,.34],[.096,.05,.009,-.22]]){i.rod(d(e,t,.09),d(e,t,.099),r*1.13,n.iron,48),i.put(Hl(r,.019),p,e,t,.098,[g/2,0,0]),i.rod(d(e,t,.117),d(e,t,.1191),r*.63,n.black,48);let o=Math.sin(a)*r,s=Math.cos(a)*r;i.rod(d(e+.22*o,t+.22*s,.1195),d(e+.77*o,t+.77*s,.1195),r*.037,n.ivory,8)}for(let e=0;e<12;e++){let t=-.092+e*.0164;i.rod(d(t,.223,-.017),d(t+.0022,.223,-.017),.01228,n.gasket,32)}for(let e of[-.123,.123])i.rod(d(e,.075,-.003),d(e,.216,-.016),.006,n.iron,10),i.rod(d(e,.168,.001),d(e,.225,-.017),.007,n.black,12);i.rod(d(-.122,.223,-.017),d(.122,.223,-.017),.012,n.rubber,18),i.box(0,.103,-.086,.268,.16,.008,n.olive,.007);for(let e of[-.113,.113])for(let t of[.048,.154])i.rod(d(e,t,-.09),d(e,t,-.094),.004,n.steel,10);for(let e=0;e<11;e++)i.box(-.073+e*.014,.119,-.092,.005,.084,.003,n.gasket,.001);i.rod(d(.109,.049,-.08),d(.109,.049,-.096),.009,n.brass,14);let h=new m(e);for(let[e,[t,a]]of[[-.093,n.red],[-.041,n.black]].entries()){i.rod(d(t,.171,.091),d(t,.171,.099),.009,n.brass,16),i.rod(d(t,.171,.099),d(t,.171,.111),.007,a,16),i.rod(d(t,.171,.111),d(t,.171,.112),.003,n.gasket,12);let o=r.localToWorld(d(t,.171,.112)),s=r.localToWorld(d(t,.171,.134));h.rod(o,s,.0051,a,14);let c=-.158-e*.012,l=.195+e*.014,u=[[t,.171,.134],[t,.187,.134],[t-.013,l,.132],[c+.02,l,.121],[c,l-.016,.102],[c-.004,.117,.088],[c,.032,.114]].map(e=>r.localToWorld(d(...e)));h.oval(...s.toArray(),.0051,.0051,.0051,a),h.rod(s,u[1],.0045,a,14,.0032),wu(h,n,u,a,e)}let _=r.localToWorld(d(.109,.049,-.096)),v=_.z+.041;h.wire([_.toArray(),r.localToWorld(d(.109,.049,-.131)).toArray(),[1.453,.89,.335],[1.477,.888,.345],[1.49,.899,v-.009],[1.514,.905,v]],.0026,n.wire,8),h.rod(d(1.512,.905,v),d(1.526,.905,v),.006,n.rubber,16),h.rod(d(1.525,.905,v),d(1.54,.905,v),.008,n.brass,12);for(let e of[-.112,.112]){let t=r.localToWorld(d(e,.178,-.091));h.rod(d(t.x,.882,t.z),t,.004,n.rubber,10)}return h.finish(),i.finish(),e=>{let t=.49*El(e)+.32*El(e-.14)+.19*El(e-.31);o.rotation.z=-1.63*(t-.5)}}function Eu(e,t){let n=.961,r=.742,i=(e,t,i=0)=>d(n+e*.001,.8835+i*.001,r+t*.001),a=[],o=[-34,-30,-26,-22,-18],s=[1,12,23];for(let e of o)for(let t of[5,17])a.push([e,t]);for(let e of s)for(let t of[-15,8])a.push([e,t]);for(let e of[-29,-12])for(let t of[-17,-5])a.push([e,t]);for(let e of[-12,0,12])a.push([35,e]);let l=c(960,560,(e,t,n)=>{e.fillStyle=`#216250`,e.fillRect(0,0,t,n),e.translate(t/2,n/2),e.scale(10,10),e.lineJoin=`round`;let r=(t,n,r)=>{e.strokeStyle=n,e.lineWidth=r,e.beginPath();for(let[n,r]of t)e.lineTo(n,r);e.stroke()},i=(t,n,r,i)=>{e.fillStyle=i,e.beginPath(),e.arc(t,n,r,0,2*g),e.fill()},c=`#fff6ce`,l=e=>r(e,`#84ab67`,.93);for(let[e,t]of o.entries())l([[t,5],[t,1],[e<3?-29:-12,-5]]),l([[t,17],[t,19],[t+2,21],[27-e*2,21],[29-e*2,19],[29-e*2,14]]);for(let t of s)l([[t,-15],[t,-19],[t-3,-22],[-24,-22],[-29,-17]]),l([[t,8],[t,11],[t+3,14],[27,14],[35,12]]),e.strokeStyle=c,e.lineWidth=.25,e.strokeRect(t-2.6,-10,5.2,13);l([[35,-12],[31,-12],[26,-17],[23,-17],[23,-15]]),l([[-12,-17],[-12,-19],[-14,-21],[-23,-21],[-28,-16]]),l([[35,0],[32,0],[29,3],[29,10],[26,13],[-3,13],[-6,10],[-6,-2],[-9,-5],[-12,-5]]),r([[-41,20],[-41,-17],[-35,-23],[33,-23],[40,-16],[40,16],[34,22],[26,22]],`#819256`,1.55);for(let[e,t]of a)i(e,t,1.55,`#ebbc62`);for(let e of[-43,43])for(let t of[-23,23])i(e,t,3.2,`#cca862`),i(e,t,1.85,`#132826`);e.strokeStyle=c,e.lineWidth=.3,e.strokeRect(-37,4,22,14),e.fillStyle=c,e.font=`bold 2.6px monospace`,e.fillText(`KANDA   IF–455   •   REV. 3`,-36,26),e.fillText(`01`,-38,2);for(let[t,n]of s.entries())e.fillText(`R`+(t+1),n-1.5,-17.9);e.fillText(`L1`,-39,-10),e.fillText(`L2`,-20,-10),e.fillText(`J4`,33,17);let u=f(455);e.fillStyle=`#f5d6af29`;for(let t=0;t<8600;t++)e.fillRect(u()*96-48,u()*56-28,.14,.15)}),u=new Y({map:l,roughness:.37,metalness:.11});e.box(n,.8817999999999999,r,.096,.0034,.056,t.wood,7e-4),e.face(n,.88379,r,.096,.056,u,[-g/2,0,0]);for(let[n,r]of a)e.rod(i(n,r),i(n,r,.65),.00124,t.steel,9,68e-5);for(let n of[-29,-12]){e.rod(i(n,-11),i(n,-11,11),.0046,t.iron,16);for(let r=0;r<7;r++){let a=new G(.00466,59e-5,5,20);e.put(a,t.brass,...i(n,-11,1.8+r*1.17).toArray(),[g/2,0,0])}e.rod(i(n,-11,10),i(n,-11,11.2),.0054,t.rubber,18),e.rod(i(n,-11,11.2),i(n,-11,11.6),.0029,t.steel,12),e.box(...i(n,-11,11.6).toArray(),.0044,2e-4,8e-4,t.shadow,0,[0,n,0])}for(let[n,r]of s.entries()){e.wire([[-15,0],[-15,2],[-14,2.4],[7,2.4],[8,2],[8,0]].map(([e,t])=>i(r,e,t).toArray()),44e-5,t.steel,6);let a=(t,n,a,o)=>e.rod(i(r,t,2.4),i(r,n,2.4),a,o,12);a(-9.5,2.5,.0021,t.ivory);for(let[e,r]of[[-8,t.red],[-6,n===1?t.red:t.gasket],[-4,t.iron],[.4,t.brass]])a(e,e+.89,.00217,r)}e.box(...i(-26,11,2.45).toArray(),.02,.0047,.009,t.rubber,7e-4);for(let n of o)for(let r of[-1,1])e.rod(i(n,11+r*6),i(n,11+r*4,2.3),62e-5,t.steel,6);e.rod(i(-34,9,4.8),i(-34,9,4.93),72e-5,t.ivory,9),e.face(...i(-25,11,4.85).toArray(),.013,.004,new Y({map:c(192,64,e=>{e.fillStyle=`#252723`,e.fillRect(0,0,192,64),e.fillStyle=`#e7dbb6`,e.font=`bold 37px monospace`,e.fillText(`KA  455`,12,46)})}),[-g/2,0,0]);for(let n of[-12,0,12]){e.rod(i(35,n),i(35,n,2),.0047,t.gasket,16),e.rod(i(35,n,2),i(35,n,11),.0044,n===0?t.red:t.iron,16),e.rod(i(35,n,11),i(35,n,11.6),.0039,t.steel,16);for(let r of[-.7,.7])e.box(...i(35,n,11.6).toArray(),.0055,15e-5,38e-5,t.shadow,0,[0,r,0])}}function Du(e,n,r){let i=new K;i.name=`Bench oscilloscope`,i.position.set(1.215,.884,.99),i.rotation.y=-1.205,i.scale.set(.84,.78,.79),n.add(i);let a=new m(i),s=.289,l=.36;a.box(0,.023,0,.438,.028,.272,r.shadow,.009);for(let e of[-.183,.183])for(let t of[-.105,.105])a.rod(d(e,-.005,t),d(e,.015,t),.017,r.rubber,20,.02);let u=.1396,p=d(0,.027,.195),h=new K;h.rotation.x=-.1396,h.position.copy(p).sub(p.clone().applyQuaternion(h.quaternion)),i.add(h);let _=new m(h),v=new o(.516,s,l,3,.022),y=v.attributes.position,b=v.attributes.normal,x=d();for(let e=0;e<y.count;e++){let t=y.getY(e)+s/2+.016-p.y,n=y.getZ(e)/l+.5,r=Math.tan(u)*t;y.setZ(e,y.getZ(e)-n*r),x.fromBufferAttribute(b,e),x.z/=1-r/l,x.y+=Math.tan(u)*n*x.z,x.normalize(),b.setXYZ(e,x.x,x.y,x.z)}a.put(v,r.olive,0,.16049999999999998,0),_.box(0,.163,l*.5-.007,.521,.292,.038,r.ivory,.016);let S=kl(),C=r.redLED.clone();C.name=`Oscilloscope trigger pilot`;let{tube:w,holdSwitch:T}=Ul(_,{...r,redLED:C},S.mat);_.finish();for(let e=0;e<19;e++)a.box(.024,.307,-.12+e*.012,.322,.003,.004,r.gasket,.001);let E=gu(n,r),D=E.group,O=Tu(n,r);a.box(0,.16,-.187,.475,.23,.012,r.shadow,.01);for(let e=0;e<10;e++)for(let t=0;t<2;t++)a.box(-.069+t*.178,.087+e*.014,-.197,.145,.0045,.009,r.gasket,.002);a.box(-.18,.062,-.198,.047,.032,.023,r.rubber,.004),a.wire([[-.181,.063,-.2],[-.18,.056,-.228],[-.17,.026,-.265],[-.145,.008,-.32],[-.11,.01,-.35]],.005,r.wire,8),a.box(-.11,.018,-.367,.083,.04,.042,r.iron,.006),a.rod(d(-.11,.011,-.342),d(-.11,.011,-.356),.009,r.rubber,16),a.box(-.26,.149,-.018,.014,.232,.289,r.iron,.012),a.box(-.269,.174,-.055,.006,.129,.166,r.olive,.005);for(let e=0;e<11;e++)a.box(-.273,.125+e*.009,-.058,.006,.004,.127,r.gasket,.001);let k=t(`同期出力`,{color:`#d5c8ac`,paper:`#3e4841`});a.face(-.274,.231,.063,.101,.031,k,[0,-g/2,0]);for(let e of[.037,.092])a.rod(d(-.269,.151,e),d(-.287,.151,e),.016,r.brass,12),a.rod(d(-.284,.151,e),d(-.295,.151,e),.012,r.rubber,16),a.rod(d(-.293,.151,e),d(-.298,.151,e),.006,r.steel,14);Su(e,r);for(let[t,n]of[.037,.092].entries())Cu(e,a,i,r,n,t);for(let e of[-.14,.11])for(let t of[.049,.247])a.rod(d(-.269,t,e),d(-.277,t,e),.004,r.steel,10);a.finish(),Ou(e,r,D),ku(e,r);let A=f(819),j=c(768,1050,(e,t,n)=>{let r=e.createLinearGradient(0,0,t,n);r.addColorStop(0,`#e3dbbb`),r.addColorStop(.72,`#d8d2b7`),r.addColorStop(1,`#beb39a`),e.fillStyle=r,e.fillRect(0,0,t,n),e.fillStyle=`#38443c`,e.font=`bold 44px serif`,e.fillText(`無線機　保守記録`,51,92),e.font=`19px monospace`,e.fillText(`神田通信室　 /　 短波受信班`,55,133),e.fillText(`KS–07   •   455 kHz`,53,192),e.strokeStyle=`#718074`,e.lineWidth=2,e.strokeRect(48,242,672,492);for(let t=1;t<9;t++){let n=242+t*55;e.beginPath(),e.moveTo(48,n),e.lineTo(720,n),e.stroke()}for(let t of[180,472])e.beginPath(),e.moveTo(t,242),e.lineTo(t,734),e.stroke();e.font=`bold 21px sans-serif`;for(let[t,n]of[[65,`時刻`],[203,`点検項目`],[489,`測定値`]])e.fillText(n,t,277);e.font=`23px serif`,e.fillStyle=`#394f5b`,[[`23:04`,`中間周波数`,`455.2 kHz`],[`23:12`,`同調回路`,`調整済`],[`23:28`,`受信感度`,`2.4 μV`],[`00:05`,`電源電圧`,`12.1 V`]].forEach((t,n)=>{for(let[r,i]of[65,203,489].entries())e.fillText(t[r],i,327+n*55)}),e.font=`20px serif`,e.fillText(`備考　　降雨時に微弱な雑音あり。`,53,797),e.save(),e.translate(616,870),e.rotate(-.095),e.strokeStyle=`#a6604b`,e.lineWidth=3,e.beginPath(),e.arc(0,0,37,0,Math.PI*2),e.stroke(),e.fillStyle=`#a6604b`,e.font=`25px serif`,e.textAlign=`center`,e.fillText(`検印`,0,8),e.restore();for(let r=0;r<3800;r++)e.fillStyle=A()>.5?`#4f554311`:`#f9ecc52b`,e.fillRect(A()*t,A()*n,1+A()*2,1)}),M=new Y({map:j,side:2,roughness:.94});M.userData.benchContact=!0;let N=new _e(.21,.292,20,28),P=N.attributes.position;for(let e=0;e<P.count;e++){let t=P.getX(e),n=P.getY(e),r=Math.max(0,(t+.77*n-.171)/.047);P.setZ(e,6e-4*Math.sin(n*35)+.0083*r*r)}N.computeVertexNormals(),e.put(N,M,1.265,.883,.505,[-g/2,0,.16]);let F=d(1.215,.885,.441),I=d(1.335,.888,.482),L=e=>F.clone().lerp(I,e);e.rod(F,L(.07),48e-5,r.steel,14,.0028),e.rod(L(.07),L(.25),.0031,r.rubber,18,.0041);for(let t=0;t<6;t++)e.rod(L(.09+t*.022),L(.096+t*.022),.00375,r.shadow,14);e.rod(L(.25),L(.88),.0042,r.iron,20,.00365),e.rod(L(.88),L(.96),.00375,r.brass,18),e.rod(L(.96),I,.0027,r.black,16),e.wire([.9,.875,.73,.67].map((e,t)=>{let n=L(e);return n.y+=[.003,.006,.006,.0043][t],n.toArray()}),76e-5,r.steel,8);for(let t=0;t<4;t++){let n=1.38+t*.035;e.rod(d(n,.88,-1.12),d(n,.969+A()*.024,-1.12),.015,r.olive,12)}i.updateMatrix();let R=d(-.043,.051,.232).applyMatrix4(i.matrix),z=d(1.042,.895,1.023),ee=d(1.162,.891,1.131);e.wire([R.toArray(),[R.x-.029,R.y-.019,R.z+.009],[1.092,.889,1.005],[1.058,.889,.946],[1.002,.889,.949],[.992,.889,.984],z.toArray()],.0034,r.wire,9);let B=ee.clone().sub(z),V=e=>z.clone().addScaledVector(B,e);e.rod(V(0),V(.15),.0064,r.rubber,18,.009);for(let t=0;t<6;t++)e.rod(V(.013+t*.021),V(.024+t*.021),.0076+t*35e-5,r.iron,16);e.rod(V(.15),V(.2),.014,r.red,22),e.rod(V(.2),V(.48),.0118,r.black,24,.0102),e.rod(V(.48),V(.54),.0145,r.olive,20),e.rod(V(.54),V(.86),.01,r.rubber,22,.0044),e.rod(V(.86),V(1),.0024,r.steel,12,75e-5),Eu(e,r);let H=d(1.47,.91,-1.04),U=d(1.39,1.315,-1.11),te=d(1.16,1.3,-1.08);e.box(H.x,.89,H.z,.08,.018,.078,r.olive,.006),e.rod(d(H.x,.892,H.z),H,.019,r.iron,20);for(let t of[H,U,te])e.rod(t.clone().add(d(0,0,-.017)),t.clone().add(d(0,0,.017)),.014,r.olive,24),e.rod(t.clone().add(d(0,0,.015)),t.clone().add(d(0,0,.019)),.007,r.brass,12);e.rod(H,U,.012,r.iron),e.rod(U,te,.011,r.shadow),e.box(te.x,te.y,te.z,.16,.038,.088,r.olive,.012);let ne=r.ice.clone();ne.color.set(`#cfc2a3`),ne.emissive.set(`#ffe0ab`),ne.emissiveIntensity=.16,e.box(te.x,te.y-.018,te.z,.136,.006,.06,ne,.002);let re=!1,ie=!1,ae=!1,W=-1,oe=0,se=new q,ce,G=!1,le=0,ue=[.19,.51,.83],de=e=>ue[W]??Dl(e);function fe(){return((6700+800*de(oe))/1e3).toFixed(3)+` MHz`}return{tube:w,receiver:D,tuned:de,tune(){return W=(W+1)%(ue.length+1),(W===ue.length?`Auto scan · `:`Receiver · `)+fe()},get scopeHeld(){return ie},get meterHeld(){return ae},scope(){return ie=!ie,T.rotation.y=ie?.51:-.51,ie?`Oscilloscope · trace held`:`Oscilloscope · live trace`},meter(){return ae=!ae,ae?`Field meter · reading held`:`Field meter · live reading`},status(){return[`RX     `+fe(),`SCOPE  `+(ie?`HOLD`:`LIVE`),`METER  `+(ae?`HOLD`:`LIVE`),`LAMP   `+(re?`ON`:`OFF`)]},drawScope(e,t){if(oe=e,!ie){let n=!1;t&&(w.getWorldPosition(se),se.distanceToSquared(t.position)<1.4**2&&(se.project(t),n=Math.abs(se.x)<1.05&&Math.abs(se.y)<1.05&&Math.abs(se.z)<1));let r=performance.now();n&&!ce&&!G&&r>le&&(G=!0,Ut(()=>import(`./scope-broadcast-BRNIjLKq.js`).then(e=>{ce=e.scopeBroadcast()}),__vite__mapDeps([0,1,2]),import.meta.url).catch(()=>{le=performance.now()+3e4}).finally(()=>{G=!1}));let i=n&&ce?ce.update(r):null;S.cover(i,i?ce.tear(r):0),i||S.draw(e)}ae||O(e),E.update(e,de(e)),C.emissiveIntensity=.98+2.2*El(e),ne.emissiveIntensity=re?2.2*Ol(e):.16},setLamp(e){re=e,ne.emissiveIntensity=e?2.2:.16}}}function Ou(e,t,n){let r=-1.133;e.box(1.202,.897,r,.065,.034,.112,t.iron,.003);for(let n of[-1,1])e.rod(d(1.187,.914,r+n*.045),d(1.187,.916,r+n*.045),.0034,t.steel,12);for(let[i,a]of[t.wire,t.red].entries()){let o=-.109+i*.071,s=n.localToWorld(d(o,.088,-.124)),c=n.localToWorld(d(o,.083,-.154)),l=r+(i?-.024:.024),u=i?[[1.282,.95,-.863],[1.274,.898,-.924],[1.3,.886,-.979],[1.336,.885,-1.044],[1.332,.886,-1.124],[1.302,.891,l+.005]]:[[1.193,.943,-.916],[1.178,.897,-.969],[1.192,.886,-1.008],[1.252,.886,-1.036],[1.293,.887,-1.074],[1.291,.892,l+.008]],f=e=>d(1.234+e,.897,l);e.rod(s,c,.007,a,14,.0056),e.wire([c.toArray(),...u,f(.038).toArray()],.0043,a,10,10),e.rod(f(-.002),f(.007),.009,t.brass,6),e.rod(f(.006),f(.014),.007,t.steel,18),e.rod(f(.013),f(.039),.0066,a,14,.0048);for(let t=0;t<4;t++)e.rod(f(.016+t*.004),f(.018+t*.004),.007-t*3e-4,a,16)}}function ku(e,t){for(let n of[-1,1]){e.wire([[.984,.8865,-1.122+n*.034],[1.018,.8865,-1.123+n*.027],[1.054,.8875,-1.137+n*.013],[1.068,.8875,-1.143+n*.01]],.006,n<0?t.red:t.rubber,8);let r=n<0?t.red:t.rubber;e.oval(.984,.8865,-1.122+n*.034,.007,.006,.0065,r),e.rod(d(1.057,.8875,-1.138+n*.015),d(1.07,.8875,-1.143+n*.01),.0072,r,16,.0057);let i=new ge,a=[[-.028,n*.009],[-.01,n*.009],[.002,-n*.008],[.041,-n*.007],[.047,-n*.002],[.046,-n*8e-4],[.012,-n*.001],[-.006,n*.004],[-.027,n*.004]];for(let[e,[t,n]]of a.entries())e?i.lineTo(t,n):i.moveTo(t,n);i.closePath();let o=new Xe(i,{depth:.004,bevelThickness:65e-5,bevelSize:65e-5,bevelSegments:2});o.rotateX(-g/2),e.put(o,t.steel,1.084,.881+(n>0?.002:0),-1.15,[0,.39,0]);for(let r=0;r<5;r++)e.box(1.104+r*.003,.8885,-1.159-r*.0013+n*.003,8e-4,5e-4,.0035,t.iron,0,[0,.39,0])}e.rod(d(1.084,.881,-1.15),d(1.084,.893,-1.15),.0071,t.steel,24),e.box(1.084,.8931,-1.15,.008,45e-5,.001,t.iron,0,[0,.53,0])}function Au(e){let t=e.getAttribute(`position`);e.computeBoundingBox();let n=e.boundingBox.clone().expandByScalar(.025),r=.014,i=n.getSize(new q),a=Math.ceil(i.x/r)+1,o=Math.ceil(i.y/r)+1,s=Math.ceil(i.z/r)+1,c=new Float32Array(a*o*s),l=new q,u=new q,d=new q,f=new q;function p(e,n){e.set(0,0,0);for(let r=0;r<3;r++)e.add(f.fromBufferAttribute(t,n+r));return e.multiplyScalar(1/3)}function m(e){return f.copy(e).sub(n.min).multiplyScalar(1/r)}function h(e,t){let n=Math.floor(e.x),r=Math.floor(e.y),i=Math.floor(e.z),s=e.x-n,c=e.y-r,l=e.z-i;for(let e=0;e<2;e++)for(let u=0;u<2;u++)for(let d=0;d<2;d++)t(n+d+a*(r+u+o*(i+e)),(d?s:1-s)*(u?c:1-c)*(e?l:1-l))}for(let e=0;e<t.count;e+=7){p(l,e),p(u,e+3),d.fromBufferAttribute(t,e+6);let i=f.fromBufferAttribute(t,e).distanceTo(l),a=(l.distanceTo(u)+u.distanceTo(d))*i*1.45;for(let e=0;e<4;e++){let t=(e+.5)/4;t<.5?f.copy(l).lerp(u,2*t):f.copy(u).lerp(d,2*t-1),f.sub(n.min).multiplyScalar(1/r),h(f,(e,t)=>{c[e]+=t*a/(4*r*r*r)})}}let g=[[0,1,0],[.8,.54,.26],[-.73,.49,.47],[.23,.53,-.81],[-.58,.47,-.65],[-.63,.4,-.41],[-.05,.18,-1],[1,.42,.3],[.91,.33,-.36]].map(e=>new q(...e).normalize());function _(e,t,n,i){let l=0;for(let u=.65;;u+=1){let d=Math.round(e+u*i.x),f=Math.round(t+u*i.y),p=Math.round(n+u*i.z);if(d<0||d>=a||f<0||f>=o||p<0||p>=s||l>5)break;l+=c[d+a*(f+o*p)]*r}return Math.exp(-l*.68)}let v=new Uint8Array(c.length*3),y=new Uint8Array(c.length);function b(e){if(y[e])return;let t=e%a,n=Math.floor(e/a),r=n%o,i=Math.floor(n/o),s=g.map(e=>_(t,r,i,e));v[e*3]=Math.round(51*(s[0]+s[1]+s[2]+s[3]+s[4])),v[e*3+1]=Math.round(255*(.62*s[5]+.38*s[6])),v[e*3+2]=Math.round(255*(.58*s[7]+.42*s[8])),y[e]=1}let x=new Uint8Array(t.count*3),S=new q;for(let e=0;e<t.count;e+=7)for(let[n,r]of[[e,3],[e+3,3],[e+6,1]]){r===3?p(l,n):l.fromBufferAttribute(t,n),S.set(0,0,0),h(m(l),(e,t)=>{b(e),S.x+=t*v[e*3],S.y+=t*v[e*3+1],S.z+=t*v[e*3+2]});for(let e=0;e<r;e++)S.toArray(x,3*(n+e))}e.setAttribute(`contactLight`,new It(x,3,!0))}function ju(e,t){let n=new K;n.name=`Japanese black pine`,n.position.set(Xt.x-.025,Xt.top+5e-4,Xt.z+.065),n.scale.set(.95,1,.95),e.add(n);let r=new m(n),i=f(7829),a=(e,t)=>e+(t-e)*i(),o=d(0,1,0),s=[d(-.018,.066,.005),d(-.047,.127,.011),d(-.026,.192,.034),d(.044,.244,.021),d(.073,.283,-.01),d(.047,.331,-.019),d(.013,.369,-.018),d(.026,.412,-.004),d(.084,.456,.009),d(.111,.495,.028),d(.092,.538,.026),d(.095,.58,.018),d(.136,.626,.008),d(.13,.657,-.005)],c=[.066,.063,.044,.037,.044,.033,.03,.025,.021,.018,.016,.012,.007,.0023],l={positions:[],uv:[],indices:[]},u={positions:[],uv:[],colors:[],indices:[]},p=f(58642),_=new J(`#a29073`),v=new J(`#e3d3af`);function y(e,t,n,r,i){let a=new Ve(e);a.arcLengthDivisions=Math.min(200,Math.max(24,n*5));let o=a.computeFrenetFrames(n,!1),s=Math.max(.25,a.getLength()/.23),c=l.positions.length/3,d=Math.min(1,t[0]/.04);for(let e=0;e<=n;e++){let u=e/n,f=u*(t.length-1),p=Math.min(t.length-2,Math.floor(f)),m=X.lerp(t[p],t[p+1],f-p),h=a.getPointAt(u);for(let t=0;t<=r;t++){let a=t*2*g/r,f=a+i+.76*u+.17*Math.sin(u*6.3),p=.108*Math.cos(3*f)+.086*Math.sin(5*f-2.3*u),_=.075*d*(.5+.5*Math.cos(11*f))**4,v=m*(1+p-_),y=h.clone().addScaledVector(o.normals[e],v*Math.cos(a)).addScaledVector(o.binormals[e],v*Math.sin(a));if(l.positions.push(y.x,y.y,y.z),l.uv.push(t/r,u*s),t<r&&e<n){let n=c+e*(r+1)+t;l.indices.push(n,n+1,n+r+1,n+1,n+r+2,n+r+1)}}}if(t[0]>.024){function e(e,t,i){e=X.clamp(e,1e-4,.9999),t=X.euclideanModulo(t,1);let o=e*n,s=t*r,u=Math.floor(o),d=Math.floor(s),f=c+u*(r+1)+d,p=e=>new q().fromArray(l.positions,e*3),m=p(f).lerp(p(f+1),s-d).lerp(p(f+r+1).lerp(p(f+r+2),s-d),o-u),h=m.clone().sub(a.getPointAt(e)).normalize();return m.addScaledVector(h,i)}let i=Math.max(3,Math.round(a.getLength()/.034));for(let n=0;n<i;n++){let r=(n+.5)/i,a=Math.min(t.length-1,Math.round(r*(t.length-1))),o=Math.max(4,Math.round(2*g*t[a]/.013));for(let t=0;t<o;t++){if(p()<.47)continue;let a=(t+n%2*.46+p()*.24)/o,c=(.43+.23*p())/i,l=(.21+.16*p())/o,d=3e-4+9e-4*p(),f=r+(p()-.5)*.37/i,m=_.clone().lerp(v,.07+.26*p()),h=[[-.56,-.95],[.43,-.75],[1,-.19],[.66,.86],[-.18,1],[-.84,.38],[-1,-.27]],g=u.positions.length/3;h.forEach(([t,n])=>{let r=f+n*c*(.85+.28*p()),i=a+t*l+.16*n*l,o=e(r,i,35e-5);u.positions.push(...o.toArray()),u.uv.push(i,r*s),u.colors.push(m.r*.69,m.g*.69,m.b*.69)});let y=e(f+.13*c,a-.18*l,d);u.positions.push(...y.toArray()),u.uv.push(a,f*s),u.colors.push(m.r,m.g,m.b);for(let e=0;e<h.length;e++)u.indices.push(g+e,g+(e+1)%h.length,g+h.length)}}}}h(r,[[0,.008],[.106,.008],[.122,.015],[.127,.016],[.128,.019],[.126,.021],[.143,.039],[.149,.051],[.151,.059],[.154,.061],[.154,.063],[.152,.064],[.155,.069],[.16,.073],[.16,.079],[.157,.081],[.149,.078],[.143,.067],[.129,.03],[0,.027]],0,0,0,t.pot,80);for(let e of[.2,2.3,4.4])r.oval(.088*Math.cos(e),.006,.088*Math.sin(e),.02,.006,.016,t.pot);let b=new Qe(1,48,16);b.scale(.146,.012,.145);let x=b.attributes.position,S=b.attributes.uv;for(let e=0;e<x.count;e++){let t=x.getX(e),n=x.getZ(e),r=x.getY(e);S.setXY(e,.46+t*2.9,.57+n*2.9),x.setY(e,r+Math.max(0,r/.012)*.0017*Math.sin(84*t)*Math.cos(67*n))}b.computeVertexNormals(),r.put(b,t.earth,0,.065,0),y(s,c,70,32,.8);for(let e=0;e<6;e++){let t=2*g*e/6+a(-.18,.16),n=a(.07,.14);y([s[1],d(-.029+n*.29*Math.cos(t),.08,n*.31*Math.sin(t)),d(n*.65*Math.cos(t),.074,n*.6*Math.sin(t)),d(n*Math.cos(t),.068,n*Math.sin(t+.13))],[.034,a(.019,.025),.007,8e-4],12,9,t)}let C={positions:[],colors:[],indices:[]},w=new ye(1,0).attributes.position,T=d(0,0,0);function E(e,t,n,r,i,a,o){let s=.065+Math.sqrt(Math.max(0,1-(e/.146)**2-(t/.145)**2))*(.012+.0017*Math.sin(84*e)*Math.cos(67*t));for(let c=0;c<w.count;c++){T.fromBufferAttribute(w,c).applyEuler(o);let l=.72+.37*T.y;C.positions.push(e+n*T.x,s+r*T.y,t+i*T.z),C.colors.push(a.r*l,a.g*l,a.b*l),C.indices.push(C.indices.length)}}let D=[8812632,10389087,7102537,4540468].map(e=>new J(e));for(let e=0;e<85;e++){let t=i()*2*g,n=.139*Math.sqrt(i()),r=a(.0021,.005);E(n*Math.cos(t),n*Math.sin(t),r,r*a(.55,.8),r*a(.81,1.25),D[e%4],new Ze(i(),t,i()))}let O=f(4138),k=new J(`#62773a`),A=new J(`#afbc54`);for(let e=0;e<14;e++){let e=2*g*O(),t=.061+.055*O();for(let n=0;n<21;n++){let n=e+(O()-.5)*.57,r=t+(O()-.5)*.042,i=.004+O()*.009;E(r*Math.cos(n),r*Math.sin(n),i,i*.73,i*.89,k.clone().lerp(A,O()),new Ze(O(),n,O()))}}B(C,new Y({vertexColors:!0,roughness:.96}),`Moss and akadama`);let j={positions:[],colors:[],indices:[]},M=new J(`#557043`),N=new J(`#b6c973`),P=d(0,0,0),F=d(0,0,0),I=d(0,0,0),L=d(0,0,0),R=d(0,0,0);function z(e,t,n,r,i){let a=j.positions.length/3;P.copy(t).normalize(),F.crossVectors(P,Math.abs(P.y)>.94?d(1,0,0):o).normalize(),I.crossVectors(P,F).normalize(),L.copy(e).addScaledVector(P,n*.54),L.y+=n*.09,R.copy(e).addScaledVector(P,n),R.y+=n*.04;for(let t=0;t<2;t++){let n=t?L:e,a=r*(t?.72:1);for(let e=0;e<3;e++){let r=e*g*2/3,o=a*Math.cos(r),s=a*Math.sin(r);j.positions.push(n.x+F.x*o+I.x*s,n.y+F.y*o+I.y*s,n.z+F.z*o+I.z*s);let c=t?.98:.65;j.colors.push(i.r*c,i.g*c,i.b*c)}}j.positions.push(R.x,R.y,R.z),j.colors.push(i.r*1.23,i.g*1.23,i.b*1.15);for(let e=0;e<3;e++){let t=a+e,n=a+(e+1)%3;j.indices.push(t,n,t+3,n,n+3,t+3,t+3,n+3,a+6)}}function ee(e,t,n,r,o){let s=d(Math.cos(t),r,Math.sin(t)).normalize(),c=d(-Math.sin(t),0,Math.cos(t)),l=s.clone().cross(c).negate(),u=e.clone().addScaledVector(s,n),f=e.clone().lerp(u,.51);f.y-=n*.055,y([e,f,u],[.0022,.0015,65e-5],4,5,t);let p=Math.round(a(15,21)*o);for(let t=0;t<p;t++){let n=(t+i()*.58)/p,r=e.clone().lerp(u,n);r.y-=.002*Math.sin(g*n);let d=t*2.39996+a(-.28,.28),f=c.clone().multiplyScalar(Math.cos(d)).addScaledVector(l,Math.sin(d)),m=.23+.87*n+a(-.13,.18),h=f.multiplyScalar(a(.64,.98)).addScaledVector(s,m).normalize(),_=s.clone().cross(h).normalize(),v=a(.026,.045)*(1-.25*n)*Math.sqrt(o),y=M.clone().lerp(N,a(.16,.78)*(.53+.67*n));for(let e of[-1,1])z(r,h.clone().addScaledVector(_,e*a(.07,.18)),v*a(.89,1.08),a(57e-5,.00102),y)}}for(let[e,t,n,r]of[[6,3,.27,-.044],[6,-.6,.235,-.014],[7,1.68,.113,.025],[8,-1.49,.151,-.014],[8,.4,.171,-.023],[9,3.23,.179,-.007],[10,1.23,.122,-.009],[11,-.46,.14,-.011],[11,-2.52,.14,.009],[12,2.45,.099,.013],[12,.7,.088,.018],[13,-1.58,.057,.025]]){let i=s[e],o=d(Math.cos(t),0,Math.sin(t)),c=d(-o.z,0,o.x),l=a(.014,.041)*Math.min(1,n/.14),u=(e,t=0)=>i.clone().addScaledVector(o,n*e).addScaledVector(c,t).add(d(0,r*e-l*Math.sin(e*g),0));y([i,u(.29,-.009),u(.65,.008),u(1)],[.01+n*.031,.009,.0042,.0013],14,8,t);for(let r=0;r<8;r++){if(r===3&&(e===7||e===9||e===11))continue;let i=.13+r*.122,o=t+(r%2?1:-1)*a(.55,1.1),s=u(i,.003*Math.sin(i*g)),c=n*(1.04-i*.53)*a(.32,.59),l=s.clone().add(d(Math.cos(o)*c,a(-.016,.041),Math.sin(o)*c)),f=s.clone().lerp(l,.43);f.y-=.0035,y([s,f,l],[.0037,.0025,9e-4],5,6,o);for(let e=0;e<5;e++){let t=.12+e*.21;ee(s.clone().lerp(l,t),o+(e%2?1:-1)*a(.33,.91),a(.026,.057),a(.25,.81),a(.8,1.24))}}ee(u(.95),t,a(.033,.048),.77,1.16)}function B(e,t,r){let i=new _t;i.setAttribute(`position`,new U(e.positions,3)),e.uv&&i.setAttribute(`uv`,new U(e.uv,2)),e.colors&&i.setAttribute(`color`,new U(e.colors,3)),i.rotateY(2.5),i.setIndex(e.indices),i.computeVertexNormals();let a=new Z(i,t);return a.name=r,(e===l||e===u)&&(t.defines={...t.defines,PINE_BARK:1}),a.castShadow=a.receiveShadow=!0,n.add(a),a}B(l,t.bark,`Trunk, exposed roots and branches`),B(u,new Y({vertexColors:!0,map:t.bark.map,roughnessMap:t.bark.roughnessMap,roughness:.96,emissiveMap:t.bark.map,emissive:t.bark.emissive,emissiveIntensity:.21,normalMap:t.bark.normalMap,normalScale:new V(.52,.52),side:2}),`Fissured bark plates`);let H=new at({vertexColors:!0,roughness:.78,specularIntensity:.31});return H.defines={LOCAL_OBJECT_LIGHT:1,PINE_NEEDLES:1},Au(B(j,H,`Paired pine needles`).geometry),r.finish(),n}var Mu={x:-.38,y:2.6,z:2.51,width:1.49,height:.082,tilt:.63},Nu={x:-.37,y:1.566,z:3.663,width:2.03,depth:.072,radiance:[2.3,4.3,4.9]};function Pu(e,t,n,r){let i=n,a=new Re({color:new J(...Nu.radiance)}),o=-2.23,s=1.63,c=1.932,l=2.906;for(let n of[3.655,3.7779999999999996]){for(let t of[s,c])e.box(-1.5539999999999998/2,t,n,l,.034,.011,i,.0018),e.box(-1.5539999999999998/2,t-.011,n+.016,l,.009,.042,i,.0013);let r=l/12;for(let a=0;a<12;a++){let l=o+a*r,u=l+r,f=a%2==1;a%2==0&&e.box(l,3.562/2,n+.013,.021,.30200000000000005,.018,i,.0012),e.rod(d(l,f?c:s,n+.009),d(u,f?s:c,n+.009),.014,i,4),e.box(l,f?c:s,n-.009,.069,.052,.008,i,.002);for(let r of[-.02,.02])e.rod(d(l+r,f?c:s,n-.015),d(l+r,f?c:s,n-.008),.0053,t.iron,6)}}for(let t of[-2.14,-.99,.64]){e.box(t,1.505,3.7199999999999998,.044,.866,.122,i,.003),e.box(t,1.179,3.7209999999999996,.146,.018,.235,i,.004);for(let n of[1.635,1.927])e.box(t,n,3.723,.041,.017,.19,i,.002)}for(let n of[1.7029999999999998,1.7799999999999998])e.rod(d(o,n,3.7279999999999998),d(.676,n,3.7279999999999998),.014,t.shadow,16);let u=Nu;e.box(u.x,1.592,3.679,u.width+.07,.04,.112,r,.006),e.box(u.x,u.y,u.z,u.width,.01,u.depth,a,.003),e.box(u.x,1.574,3.6199999999999997,u.width+.08,.039,.009,r,.002);for(let t=0;t<10;t++)e.box(u.x+u.width*((t+.5)/10-.5),1.559,3.6639999999999997,.009,.012,.072,i,.002);let f=Mu,p=[f.tilt,0,0];e.box(f.x,f.y+.064,2.47,1.66,.036,.05,i,.003);for(let n of[-.64,.64])e.box(f.x+n,f.y+.025,f.z-.035,.029,.1,.072,t.iron,.004);e.box(f.x,f.y+.016,f.z-.024,f.width+.056,f.height+.033,.053,i,.005,p),e.box(f.x,f.y,f.z,f.width,f.height,.016,a,.006,p)}function Fu(e,t,n){let r=-1.94,i=new Y({color:`#536b69`,map:n.concrete_floor_worn_001.map,normalMap:n.concrete_floor_worn_001.normalMap,roughnessMap:n.concrete_floor_worn_001.roughnessMap,roughness:.79,normalScale:new V(.41,.41)}),a=new Y({color:`#3e5959`,metalness:.7,roughness:.49,normalMap:t.iron.normalMap,normalScale:new V(.13,.13)}),o=new Y({color:`#507775`,emissive:`#336c76`,emissiveIntensity:.46,roughness:.79}),s=new Re({color:new J(.34,1.01,1.17)}),c=new at({color:`#478b9e`,transparent:!0,opacity:.22,metalness:.23,roughness:.28,clearcoat:.88,clearcoatRoughness:.12,depthWrite:!1}),l=-.10999999999999988/2,u=3.77;for(let t of[-1.8699999999999999,1.79])e.box(t,1.46,6.25,.084,2.72,.118,a,.004),e.box(t,1.47,6.24,.149,2.73,.021,a,.003),e.box(t,.113,6.25,.23,.038,.23,a,.003);for(let t of[2.8,4.37])e.box(l,t,6.6,3.91,.115,1.09,i,.011),e.box(l,t-.004,6.045,3.95,.089,.036,a,.003);e.box(l,7.17/2,7.11,u,1.5700000000000003,.072,o,.007);for(let t of[r,1.83])e.box(t,7.17/2,6.59,.075,1.5700000000000003,1.02,i,.008);e.box(-.771,1.525,6.564,2.07,2.44,.79,i,.011);let f=new Y({color:`#16383c`,emissive:`#234752`,emissiveIntensity:.33,roughness:.81});e.box(-.768,1.998,6.159,1.81,1.33,.073,f,.007);for(let t=0;t<9;t++)e.box(-.769,1.445+t*.135,6.123,1.787,.05,.065,a,.003,[-.46,0,0]);for(let n=0;n<5;n++){let i=r+(n+.5)*u/5,l=u/5;if(e.box(i-l*.5,3.58,6.12,.044,1.53,.101,a,.002),e.box(i,3.247,6.143,.734,.033,.065,a,.002),e.box(i,3.58,6.162,.714,1.435,.012,c,.002),e.box(i,4.224,6.67,l*.64,.028,.057,n%3==1?t.gasket:s,.006),n!==2){let t=.37+n%3*.13;e.box(i+.065,2.87+t/2,6.76,.4,t,.31,a,.008),e.box(i+.066,2.955+t*.5,6.598,.253,t*.44,.016,f,.004);for(let n=0;n<4;n++)e.box(i-.022+n*.046,2.962+t*.5,6.585,.017,t*.29,.01,o,.002)}e.box(i,2.88,6.54,.724,.027,.731,o,.003)}e.box(l,4.159,6.11,u,.041,.064,a,.003);for(let n=0;n<3;n++)e.rod(d(-1.88,2.81,6.37+n*.157),d(1.8050000000000002,2.81,6.37+n*.157),.021,t.iron,16)}var Iu=2.546,Lu=.046,Ru=14,zu=1.515,Bu=Zt.z+Zt.width/2,Vu=Zt.width-.01,Hu=X.degToRad(55),Uu=Iu-Ru*Lu,Wu=.05,Gu=6e-4,Ku=.0026,qu={x:1.62,z:Bu,width:Vu,sill:1.231,head:2.558,division:Uu},Ju=new ge;Ju.moveTo(-.05/2,0),Ju.quadraticCurveTo(0,2*Ku,Wu/2,0),Ju.quadraticCurveTo(.0257,-.0015,Wu/2-.0012,-.0018),Ju.lineTo(Wu/2-.0015,-.0012),Ju.quadraticCurveTo(Wu/2-4e-4,-.0011,Wu/2-Gu,-6e-4),Ju.quadraticCurveTo(0,2*Ku-Gu,-.0244,-6e-4),Ju.quadraticCurveTo(-.0246,-.0011,-.0235,-.0012),Ju.lineTo(-.0238,-.0018),Ju.quadraticCurveTo(-.05/2-7e-4,-.0015,-.05/2,0);var Yu=Ju.getPoints(6),Xu=.47;function Zu(e,t,n,r){let i=Math.sin(t),a=Math.cos(t),o=1/0,s=-1/0;for(let e of Yu){let t=e.x*(i-n*a)+e.y*(a+n*i);o=Math.min(o,t),s=Math.max(s,t)}r.set(e,e+Lu+o,Math.min(Lu,s-o),Math.floor((Iu-e)/Lu+1e-6))}var Qu=`
uniform vec4 stationBlades;
float bladeShadowBelow(float height){
  float d=clamp(height-stationBlades.y,0.,stationBlades.w*${Lu});
  float i=floor(d/${Lu});
  return i*stationBlades.z+min(d-i*${Lu},stationBlades.z);
}
float stationAperture(vec3 p){
  if(p.x>=${zu})return 1.;
  float dx=${zu}-p.x,h=p.y+dx*${Xu};
  // The 42 mm platform diffuser lies 1.44 m beyond the blades. Its
  // penumbra broadens across the room as viewed from each dust sample.
  float radius=.003+dx*(.021/1.44);
  float a=h-radius,b=h+radius;
  const float railHalf=0.021490000000000002;
  float rail=max(0.,min(b,stationBlades.x+railHalf)-max(a,stationBlades.x-railHalf));
  return clamp(1.-(bladeShadowBelow(b)-bladeShadowBelow(a)+rail)/(2.*radius),0.,1.);
}`;function $u(e,t){let n=new at({color:`#293d40`,metalness:.1,roughness:.73,roughnessMap:t.iron.roughnessMap,normalMap:t.iron.normalMap,normalScale:new V(.065,.065),specularIntensity:.42,clearcoat:.06,clearcoatRoughness:.61});n.name=`Patinated aluminium blind`;let r=new Xe(Ju,{depth:Vu,bevelEnabled:!1,curveSegments:6});r.translate(0,0,-Vu/2);let i=new K;i.name=`Workbench blinds`,e.parent.add(i);let a=new I(r,n,30);a.castShadow=a.receiveShadow=!0,i.add(a);let o=new K;i.add(o);let s=new m(o);s.box(zu,0,Bu,.034,.027,Vu,n,.002),s.box(1.5005,-.009,Bu,.006,.014,Vu-.01,t.gasket,.002),s.finish();let c=new m(i);c.box(zu,2.575,Bu,.049,.033,Vu+.012,t.iron,.003),c.wire([[1.5,2.54,1.3],[1.49,2.28,1.29],[1.49,1.92,1.29]],.0027,t.rubber,5),c.oval(1.49,1.912,1.29,.007,.014,.007,t.rubber),c.finish();let l=new I(new Nt(.0011,.0011,1,5),t.wire,8);i.add(l);let u=Ru*Lu,d=Hu,f=u,p=d,h=-1,g=new Ne,_=new q,v=new we;function y(){for(let e=0;e<30;e++){let t=u-(e+1)*Lu;g.position.set(zu,Iu-(t>0?t:t*.018),Bu),g.rotation.set(0,0,d),g.scale.setScalar(1),g.updateMatrix(),a.setMatrixAt(e,g.matrix)}o.position.y=Iu-u,_.set(o.position.y,Wu*Math.sin(d)/Lu,Wu*Math.cos(d)/Lu),Zu(o.position.y,d,Xu,v);let e=0;for(let t of[-1.16,-.37,.42,1.17])for(let n of[-1,1]){let r=2.568-o.position.y;g.position.set(zu+n*(.025*Math.cos(d)+.0015),2.568-r/2,t),g.rotation.set(0,0,0),g.scale.set(1,r,1),g.updateMatrix(),l.setMatrixAt(e++,g.matrix)}for(let e of[a,l])e.instanceMatrix.needsUpdate=!0,e.computeBoundingSphere(),e.computeBoundingBox()}return y(),{rail:o,aperture:_,stationBlades:v,get skyFraction(){let e=X.clamp((_.x-qu.sill)/(qu.head-qu.sill),0,1),t=X.clamp(1-Math.abs(_.y-Xu*_.z),0,1);return e+(1-e)*t},get raised(){return h===0},get nextAction(){return h<0?`Open blinds`:[`Lower blinds halfway`,`Close blinds`,`Open blinds`][h]},cycle(){return h=(h+1)%3,f=[.025,.69,30*Lu][h],p=[0,.67,1.52][h],[`Blinds open`,`Blinds halfway`,`Blinds closed`][h]},update(e){(u!==f||d!==p)&&(u=X.damp(u,f,7,e),d=X.damp(d,p,7,e),Math.abs(u-f)+Math.abs(d-p)<.001&&(u=f,d=p),y())}}}function ed(){let e=f(41921),t=Uint8Array.from({length:40**3},()=>Math.floor(e()*256)),n=new Me(t,40,40,40);return n.format=Ke,n.minFilter=n.magFilter=x,n.wrapS=n.wrapT=n.wrapR=Oe,n.unpackAlignment=1,n.needsUpdate=!0,n}function td(){let e=new Ot({side:1,depthWrite:!1,uniforms:{weather:{value:ed()}},vertexShader:`varying vec3 direction;
      void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
      uniform highp sampler3D weather;varying vec3 direction;
      float noise3(vec3 p){return texture(weather,p/40.).r;}
      float density(vec3 p){
        float a=noise3(p),b=noise3(p*2.05+11.),c=noise3(p*4.23+3.);
        return .55*a+.31*b+.14*c;
      }
      void main(){
        vec3 ray=normalize(direction);
        float elevation=max(0.,ray.y);
        float zenith=smoothstep(-.05,.82,ray.y);
        vec3 sky=mix(vec3(.073,.173,.232),vec3(.017,.040,.083),zenith);
        // Light from the station and from the eastern business district
        // reaches different portions of the low wet cloud ceiling.
        float station=pow(max(0.,dot(ray,normalize(vec3(.18,.18,-1.)))),7.);
        float office=pow(max(0.,dot(ray,normalize(vec3(.88,.13,-.40)))),8.);
        float west=pow(max(0.,dot(ray,normalize(vec3(-.65,.12,.75)))),6.);
        float through=.0;vec3 reflected=vec3(0.);
        float viewY=max(.13,elevation+.085);
        for(int i=0;i<7;i++){
          float h=.40+.135*float(i);
          vec3 p=vec3(ray.xz*h/viewY,h);
          p.xy=mat2(.91,-.41,.41,.91)*p.xy*vec2(1.37,.77);
          float cloud=density(p*2.82+vec3(3.7,12.1,.35));
          float opacity=(.08+.27*smoothstep(.29,.74,cloud))*(1.-through);
          float lit=smoothstep(.34,.72,density(p*2.82+vec3(3.63,12.08,.07)));
          vec3 blue=mix(vec3(.035,.071,.103),vec3(.079,.180,.245),1.-lit);
          blue+=vec3(.036,.019,.012)*station+vec3(.008,.022,.028)*office+vec3(.031,.012,.014)*west;
          reflected+=blue*opacity;through+=opacity;
        }
        sky=sky*(1.-through)+reflected;
        float mist=exp(-5.*elevation);
        sky+=mist*(vec3(.018,.035,.040)+station*vec3(.025,.016,.009)+office*vec3(.007,.021,.033));
        gl_FragColor=vec4(sky,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}),t=new Z(new Qe(53,32,16),e);return t.name=`Railway rain sky`,t.renderOrder=1e3,t}function nd(e,t){let n=new K;n.name=`星野ラジオ · repair counter`,n.position.set(8.48,1.473,-5.78),n.rotation.y=-.77,e.add(n);let i=new m(n);function a(e,t,n=0,r=0,i={}){let a=new Y({color:e,roughness:t,metalness:n,emissive:e,emissiveIntensity:r,...i});return a.onBeforeCompile=e=>{e.vertexShader=`varying vec3 shopP;
`+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
shopP=position;`),e.fragmentShader=`varying vec3 shopP;
`+e.fragmentShader.replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
        { vec3 wn=inverseTransformDirection(normal,viewMatrix), we=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
        mat3 local=mat3(.718,0.,-.696,0.,1.,0.,.696,0.,.718);
        vec3 n=local*wn,e=local*we;
        vec3 delta=vec3(clamp(shopP.x,-.55,.55),1.518,-.11)-shopP;
        float d=length(delta);vec3 l=delta/max(.01,d);
        vec3 lightColor=vec3(3.9,3.18,1.86)/(1.+3.6*d*d);
        // The projecting shelves shade the plywood immediately below their lips.
        float shelf=step(shopP.z,-.25)*smoothstep(.23,.34,abs(shopP.x))*(1.-smoothstep(.68,1.08,abs(shopP.x)));
        float yShadow=smoothstep(.91,1.06,shopP.y)*(1.-smoothstep(1.061,1.092,shopP.y));
        lightColor*=1.-.74*shelf*yShadow;
        vec3 alleyFill=vec3(.18,.26,.25)*max(0.,dot(n,normalize(vec3(-.4,.48,1.))));
        reflectedLight.directDiffuse+=material.diffuseColor*(lightColor*max(0.,dot(n,l))+alleyFill);
        reflectedLight.directSpecular+=lightColor*material.specularColor*pow(max(0.,dot(n,normalize(l+e))),mix(100.,7.,material.roughness))*2.8; }
      `)},a.customProgramCacheKey=()=>`hoshino-fluorescent`,a}let o=a(`#585d51`,.46,.54,.14),s=a(`#778276`,.49,.22,.34),l=a(`#272e2b`,.6,.08,.14),u=a(`#8a6449`,.61,.04,.24);u.map=c(512,256,(e,t,n)=>{let r=e.createImageData(t,n),i=r.data;for(let e=0;e<n;e++)for(let n=0;n<t;n++){let r=(n+e*t)*4,a=e*.35+1.45*Math.sin(n*.012+e*.023)+.58*Math.sin(n*.031-e*.016),o=13*Math.cos(a)+5*Math.cos(a*2.07)+3*Math.sin(n*8.21+e*3.67);i[r]=222+o,i[r+1]=211+o,i[r+2]=192+o,i[r+3]=255}e.putImageData(r,0,0)});let f=a(`#d1b99a`,.85,0,.38),p=a(`#a76342`,.38,.54,.27),h=a(`#a5a498`,.34,.72,.16,{roughnessMap:t.metal_plate_02.roughnessMap});for(let e of[o,s]){let t=e.onBeforeCompile;r(e);let n=e.onBeforeCompile;e.onBeforeCompile=(e,r)=>{n(e,r),t(e,r),e.fragmentShader=e.fragmentShader.replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
        float drop=max(0.,.538-shopP.y);
        float lower=step(-.14,shopP.z)*step(.015,drop)*(1.-smoothstep(.34,.535,drop));
        float fastener=abs(fract((shopP.x+.244)/.48)-.5)*.48;
        float dripWidth=.006+.014*drop+.003*sin(drop*62.);
        float rust=exp(-pow(fastener/dripWidth,2.))*lower*exp(-drop*6.);
        float channels=field(shopP*vec3(41.,3.,38.))*.64+field(shopP*vec3(136.,6.,85.))*.36;
        float tide=(1.-smoothstep(.022,.14,shopP.y))*(.48+.52*channels);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.111,.042,.019),rust*.83);
        diffuseColor.rgb*=1.-lower*.30*smoothstep(.42,.73,channels)-tide*.30;
        roughnessFactor=clamp(roughnessFactor+.20*rust+.11*tide,.18,.93);
      `)},e.customProgramCacheKey=()=>`hoshino-weathered-enamel`}let _=new Re({color:new J(2.4,1.99,1.35)}),v=new Re({color:new J(.91,1.24,.87)});function y(e,t,n,r=1){let i=c(e,t,n);return new Re({map:i,color:new J().setScalar(r),side:2})}let b=y(1024,160,(e,t,n)=>{e.fillStyle=`#ddd5b6`,e.fillRect(0,0,t,n),e.fillStyle=`#6b332b`,e.fillRect(8,13,8,n-26),e.textBaseline=`middle`,e.fillStyle=`#313d37`,e.font=`bold 89px "Hiragino Mincho ProN",serif`,e.fillText(`星野ラジオ`,40,79),e.fillStyle=`#42665a`,e.fillRect(589,22,408,116),e.fillStyle=`#ede8cd`,e.font=`bold 55px "Hiragino Kaku Gothic ProN",sans-serif`,e.fillText(`修 理 受 付`,626,83)},1.42),x=y(384,256,(e,t,n)=>{e.fillStyle=`#183d37`,e.fillRect(0,0,t,n),e.strokeStyle=`#385b4c`,e.lineWidth=2;for(let r=0;r<t;r+=32)e.beginPath(),e.moveTo(r,0),e.lineTo(r,n),e.stroke();for(let r=0;r<n;r+=32)e.beginPath(),e.moveTo(0,r),e.lineTo(t,r),e.stroke();e.strokeStyle=`#cde8a1`,e.lineWidth=4,e.beginPath();for(let n=0;n<t;n++){let t=128-54*Math.sin(n*.042)-15*Math.sin(n*.084+.95);n?e.lineTo(n,t):e.moveTo(n,t)}e.stroke()},1.86),S=y(384,448,(e,t,n)=>{e.fillStyle=`#26423d`,e.fillRect(0,0,t,n),e.textAlign=`center`,e.fillStyle=`#d4cea6`,e.font=`bold 60px "Hiragino Mincho ProN",serif`,e.fillText(`本日営業`,t/2,78),e.fillRect(38,101,308,3),e.font=`38px "Hiragino Kaku Gothic ProN",sans-serif`,[`真空管交換`,`アンプ修理`,`部品あります`].forEach((n,r)=>e.fillText(n,t/2,183+r*78,t-44))});i.box(0,.86,-.39,1.52,1.72,.061,u);for(let e of[-.75,.75])i.box(e,.88,-.105,.052,1.75,.65,o,.008),i.box(e,.86,.24,.072,1.72,.041,h,.008);i.box(0,1.66,-.06,1.65,.18,.76,o,.026);for(let e=0;e<4;e++)i.box(0,1.613+e*.028,.327,1.49,.017,.013,h,.004);i.box(0,1.88,-.003,1.71,.29,.23,o,.032),i.face(0,1.88,.115,1.62,.246,b);for(let e of[-.67,.67])i.rod(d(e,1.78,-.15),d(e,2.02,-.34),.014,h);i.box(0,.555,-.045,1.45,.034,.59,u,.009),i.box(0,.543,.253,1.49,.042,.027,h,.007),i.box(0,.28,-.19,1.43,.53,.13,s);for(let e of[-.48,0,.48])i.rod(d(e,.522,-.115),d(e,.522,-.094),.008,h,10),i.box(e,.522,-.092,.01,.0019,.002,l);for(let e of[-.48,0,.48])i.box(e,.29,-.111,.433,.455,.027,o,.009),i.box(e,.455,-.088,.11,.011,.022,h,.004);for(let e of[-.499,.501]){i.box(e,1.086,-.277,.433,.028,.185,u,.005);for(let t=0;t<5;t++){let n=e-.167+t*.083;i.box(n,1.182,-.273,.078,.158+t%3*.014,.109,t%3==0?f:s,.004,[0,0,t===4?-.09:0]),i.box(n,1.19,-.215,.06,.026,.003,f)}}i.box(0,1.55,-.14,1.33,.041,.115,o,.013),i.box(0,1.524,-.126,1.24,.014,.074,_,.006),i.box(-.268,.753,-.005,.442,.33,.334,s,.024),i.box(-.266,.754,.169,.426,.31,.026,o,.01),i.box(-.315,.762,.192,.268,.222,.049,l,.018);let C=new _e(.22,.166,18,12),w=C.attributes.position;for(let e=0;e<w.count;e++){let t=w.getX(e)/.11,n=w.getY(e)/.083;w.setZ(e,.015*(1-t*t)*(1-n*n))}C.computeVertexNormals(),i.put(C,x,-.315,.762,.218);for(let e=0;e<5;e++){let t=-.135+e%2*.052,n=.817-Math.floor(e/2)*.063;i.rod(d(t,n,.183),d(t,n,.215),.017,h,16),i.box(t,n+.007,.215,.003,.012,.002,l)}i.box(-.456,.618,.188,.018,.008,.004,v);for(let e of[-1,1])i.rod(d(-.268+e*.196,.637,.089),d(-.268+e*.196,.582,.143),.009,l);i.wire([[-.12,.655,.22],[-.1,.612,.247],[.055,.595,.203],[.188,.584,.091],[.237,.606,.015]],.005,l),i.box(.171,.602,.023,.317,.051,.173,h,.008);for(let e=0;e<4;e++){let t=.055+e*.073;i.rod(d(t,.622,.023),d(t,.69,.023),.023,l,10),i.oval(t,.691,.023,.019,.03,.019,s)}for(let[e,t]of[[.474,.644],[.52,.768]]){i.rod(d(e-.095,t,-.006),d(e+.095,t,-.006),.047,p,32);for(let n of[-1,1])i.rod(d(e+n*.085,t,-.006),d(e+n*.095,t,-.006),.072,o,32);for(let n=0;n<13;n++)i.rod(d(e-.078+n*.012,t,-.006),d(e-.075+n*.012,t,-.006),.049,p,28)}i.box(-.038,1.174,-.254,.475,.22,.181,u,.018),i.box(-.132,1.176,-.156,.245,.166,.015,l,.004);for(let e=0;e<19;e++)i.box(-.248+e*.013,1.175,-.146,.004,.148,.006,f,.0015);let T=y(384,128,(e,t,n)=>{e.fillStyle=`#d3b87c`,e.fillRect(0,0,t,n),e.fillStyle=`#443a29`,e.font=`bold 23px serif`,e.fillText(`短 波  ·  受 信`,13,31);for(let t=0;t<38;t++){let n=8+t*10;e.fillRect(n,53,2,t%5?17:39),t%5==0&&(e.font=`17px monospace`,e.fillText(String(5+t),n,114))}e.fillStyle=`#ad522f`,e.fillRect(228,43,4,73)},.92);i.face(.092,1.202,-.156,.175,.064,T);for(let e of[.038,.146])i.rod(d(e,1.127,-.162),d(e,1.127,-.14),.023,l,28),i.rod(d(e,1.127,-.139),d(e,1.127,-.134),.017,h,28);i.wire([[-.18,1.279,-.26],[-.177,1.328,-.26],[-.124,1.342,-.26],[.045,1.342,-.26],[.093,1.328,-.26],[.102,1.279,-.26]],.009,l),i.box(-.034,1.051,-.273,.493,.025,.205,u,.005);let E=y(384,480,(e,t,n)=>{e.fillStyle=`#cec4ac`,e.fillRect(0,0,t,n),e.fillStyle=`#38504d`,e.font=`bold 32px "Hiragino Mincho ProN",serif`,e.fillText(`受信機 配線図`,23,58),e.strokeStyle=`#50615b`,e.lineWidth=3;for(let t=0;t<3;t++){let n=120+t*87;e.beginPath(),e.moveTo(21,n),e.lineTo(92,n);for(let t=0;t<12;t++)e.lineTo(95+t*5,n+(t%2?8:-8));e.lineTo(182,n),e.lineTo(182,n+28),e.lineTo(278,n+28),e.lineTo(278,n),e.lineTo(356,n),e.stroke(),e.beginPath(),e.arc(230,n+28,14,0,2*g),e.stroke()}e.strokeStyle=`#a2503b`,e.lineWidth=5,e.beginPath(),e.ellipse(226,236,36,28,-.19,0,2*g),e.stroke(),e.fillStyle=`#576059`,e.font=`20px monospace`,e.fillText(`HOSHINO  /  6BE6`,23,439)},.76);i.face(.405,.901,-.353,.175,.215,E,[0,0,-.075]);let D=y(320,96,(e,t,n)=>{e.fillStyle=`#baa985`,e.fillRect(0,0,t,n),e.fillStyle=`#39463d`,e.font=`bold 39px "Hiragino Mincho ProN",serif`,e.fillText(`修 理 票`,14,52),e.fillRect(12,67,293,2),e.fillStyle=`#9f5341`,e.fillRect(277,15,22,38)},.86);i.box(.341,.585,.154,.117,.016,.084,f,.003,[0,-.17,0]),i.face(.341,.595,.154,.111,.076,D,[-g/2,0,-.17]);for(let e of[.43,.72])i.rod(d(e,.012,.588),d(e,.578,.475),.013,u),i.rod(d(e,.012,.372),d(e,.578,.475),.013,u);i.box(.575,.343,.516,.326,.412,.025,u,.009,[-.19,0,0]),i.face(.575,.347,.531,.294,.376,S,[-.19,0,0]),i.finish()}var rd=[{word:`無線`,radius:.188,height:.47,shoulder:.49,ribs:21,paper:`#cc7151`,power:1.26},{word:`修理`,radius:.153,height:.51,shoulder:.32,ribs:19,paper:`#d6bd92`,power:1.02},{word:`部品`,radius:.201,height:.365,shoulder:.64,ribs:17,paper:`#b9543f`,power:.83},{word:`古書`,radius:.143,height:.44,shoulder:.34,ribs:23,paper:`#cfb581`,power:1.17}],id=3.148;function ad(e,t){let n=new K;n.name=`Chidori counter service`,e.add(n);let r=new m(n),i=f(20217),a=(e,t,n=0,r={})=>{let i=new at({color:e,roughness:t,metalness:n,...r});return i.userData.streetCounter=!0,i.onBeforeCompile=e=>{e.vertexShader=`varying vec3 counterP;
`+e.vertexShader.replace(`#include <project_vertex>`,`#include <project_vertex>
counterP=(modelMatrix*vec4(transformed,1.)).xyz;`),e.fragmentShader=`varying vec3 counterP;
`+e.fragmentShader.replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
        vec3 cn=inverseTransformDirection(normal,viewMatrix), ce=normalize(cameraPosition-counterP);
        for(int i=0;i<3;i++){
          vec3 d=vec3(7.03,3.564,-9.11+float(i)*.91)-counterP;d.z-=clamp(d.z,-.31,.31);
          float d2=dot(d,d);vec3 l=normalize(d),h=normalize(l+ce);
          vec3 energy=vec3(1.23,.88,.57)/(1.+1.55*d2);
          reflectedLight.directDiffuse+=material.diffuseColor*energy*max(0.,dot(cn,l));
          float gloss=mix(128.,8.,material.roughness);
          reflectedLight.directSpecular+=energy*pow(max(0.,dot(cn,h)),gloss)*material.specularColor*2.3;
        }`)},i.customProgramCacheKey=()=>`soba-counter`,i},o=a(`#c8d4b8`,.28,.035,{clearcoat:1,clearcoatRoughness:.16}),s=a(`#315c6a`,.29,.075,{clearcoat:.8}),l=a(`#552e26`,.26,.09,{clearcoat:1}),u=a(`#a6a79b`,.32,.7,{roughnessMap:t.metal_plate_02.roughnessMap}),p=a(`#c4a074`,.49),_=a(`#978469`,.34,.58),v=a(`#373b36`,.52),y=a(`#513518`,.16,.04,{clearcoat:1}),b=a(`#c7a772`,.61),x=a(`#679245`,.62),S=a(`#985542`,.52,.035,{normalMap:t.metal_plate_02.normalMap,normalScale:new V(.04,.04)}),C=2.452;function w(e,t,n,i,a,o=48){h(r,i,e,t,n,a,o)}for(let e of[-1.13,-.28,.59]){let t=6.91,n=-8.05+e;w(t,2.074,n,[[.014,0],[.151,.003],[.174,.017],[.178,.044],[.17,.077],[.136,.092],[.01,.098]],S);for(let[e,i,a,o]of[[.041,.177,.004,l],[-.392,.124,.008,u],[-.583,.133,.014,u]])r.put(new G(i,a,8,42),o,t,2.074+e,n,[g/2,0,0])}function T(e,t,n,a,c=!1){w(e,t,n,[[.34*a,0],[.38*a,.012],[.51*a,.018],[.78*a,a*.34],[a,a*.64],[.98*a,a*.7],[.93*a,a*.67],[.8*a,a*.41],[.43*a,.024]],o);for(let[i,o]of[[.986,.66],[.926,.56],[.61,.22]])r.put(new G(a*i,.0018,6,42),s,e,t+o*a,n,[g/2,0,0]);if(c){w(e,t+a*.49,n,[[.002,0],[.89*a,0],[.9*a,.003],[.002,.003]],y);for(let o=0;o<28;o++){let s=i()*g*2,c=(i()-.5)*.064,l=Array.from({length:5},(r,l)=>{let u=(l-2)/2,d=Math.sin(2.6*u+o)*.022+c;return[e+Math.cos(s)*u*a*.7+Math.sin(s)*d,t+a*.515+.002*i(),n+Math.sin(s)*u*a*.7-Math.cos(s)*d]});r.wire(l,.0024,b,5)}for(let o=0;o<19;o++)r.put(new G(.004+i()*.004,.0016,4,9),x,e+.035+(i()-.5)*.055,t+a*.54,n+.025+(i()-.5)*.055,[1.34+i()*.55,0,i()*2])}}let E=7.39,D=-8.47;r.box(E,C,D,.328,.014,.385,l,.007);for(let e of[-1,1])r.box(E+e*.164,2.461,D,.009,.018,.389,l,.004),r.box(E,2.461,D+e*.193,.329,.018,.009,l,.004);T(7.409,2.463,-8.497,.122,!0),r.box(E,2.464,-8.345,.035,.014,.029,o,.005);for(let e of[-.008,.008])r.rod(d(7.257,2.4699999999999998,-8.332+e),d(7.51,2.477,-8.351+e),.0026,p,7,.0042);r.oval(7.468999999999999,2.473,-8.339,.029,.01,.015,v),r.rod(d(7.4559999999999995,2.477,-8.338000000000001),d(7.353,2.48,-8.313),.005,v,8);let O=7.57,k=-7.23;w(O,C,k,[[.049,0],[.061,.012],[.063,.125],[.055,.13],[.053,.121],[.048,.02]],s);for(let e=0;e<19;e++){let e=i()*2*g,t=Math.sqrt(i())*.041,n=Math.cos(e)*t,a=Math.sin(e)*t;r.rod(d(O+n*.65,2.477,k+a*.65),d(O+n*1.46,2.663+i()*.035,k+a*1.46),.0026,p,7,.0038)}r.box(7.51,2.515,-7.46,.132,.125,.084,u,.012),r.box(7.51,2.5789999999999997,-7.46,.066,.008,.015,v,.004),r.box(7.51,2.6029999999999998,-7.46,.06,.052,.004,o,0,[.21,0,0]),r.put(new G(.225,.013,9,56),u,8.14,2.723,-8.83,[g/2,0,0]);for(let e of[-1,1])r.wire([[8.13,2.66,-8.83+e*.214],[8.13,2.67,-8.83+e*.278],[8.25,2.66,-8.83+e*.274],[8.25,2.65,-8.83+e*.21]],.009,_,8);for(let[e,t]of rd.entries()){let{height:n,radius:i,ribs:a}=t,o=7.65+e*1.98,s=-4.71+e*.05,l=id-n/2,u=c(768,512,(n,r,i)=>{let o=f(4177+e);n.fillStyle=t.paper,n.fillRect(0,0,r,i);for(let e=0;e<14500;e++){let t=o()*r,a=o()*i;n.strokeStyle=e%3?`rgba(255,225,166,.14)`:`rgba(61,34,16,.15)`,n.beginPath(),n.moveTo(t,a),n.lineTo(t+o()*4-1,a+o()*2.1),n.stroke()}for(let e=-1;e<=a;e++){let t=(e+.5)*i/a;n.strokeStyle=`rgba(65,41,28,.30)`,n.lineWidth=2.1,n.beginPath(),n.moveTo(0,t),n.lineTo(r,t+i/a),n.stroke()}n.textAlign=`center`,n.textBaseline=`middle`,n.font=`700 161px "Hiragino Mincho ProN","YuMincho",serif`;for(let e of[r*.25,r*.75])n.fillStyle=`#322c26`,[...t.word].forEach((t,r)=>n.fillText(t,e,164+r*174,150)),n.strokeStyle=`#854235`,n.lineWidth=2.5,n.strokeRect(e+74,369,21,26),n.fillStyle=`#854235`,n.font=`17px serif`,n.fillText(`印`,e+84,383),n.font=`700 161px "Hiragino Mincho ProN","YuMincho",serif`}),d=new Y({map:u,emissiveMap:u,emissive:`#ffe7bd`,emissiveIntensity:t.power,roughness:.94});d.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
         vec2 sleeve=vEmissiveMapUv;
         float bulb=exp(-12.*pow(sleeve.y-.59,2.))*(.84+.16*cos(6.283185*(sleeve.x-.73)));
         float collar=smoothstep(0.,.15,min(sleeve.y,1.-sleeve.y));
         totalEmissiveRadiance *= (.21+1.04*bulb)*(.42+.58*collar);`)};let p=a*4,m=Array.from({length:p+1},(e,r)=>{let a=r/p,o=Math.max(0,Math.sin(g*a))**+t.shoulder;return new V(i*(.34+.66*o),n*(a-.5))}),h=new Te(m,56),_=h.attributes.position;for(let t=0;t<=56;t++){let n=2*g*t/56;for(let r=0;r<=p;r++){let i=r/p,o=t*(p+1)+r,s=.0028*Math.cos(2*g*a*i+n),c=Math.sin(g*i),l=.005*Math.sin(n*3+i*6+e)*Math.sin(n+i*2.1),u=m[r].x+(s+l)*c;_.setXYZ(o,u*Math.sin(n)+.006*c*Math.sin(i*4+e),m[r].y+.0026*c*Math.sin(n*2+i*3),u*Math.cos(n))}}h.computeVertexNormals(),r.put(h,d,o,l,s);for(let e of[-1,1]){let t=i*.4;w(o,l+e*n*.5,s,[[.027,-.012],[t,-.013],[t+.003,-.007],[t+.002,.011],[.027,.013]],v)}}let A=[`真空管`,`無線修理`,`部品`];for(let e=0;e<3;e++){let t=10.15+e*1.65,n=-5.79+e*.038,i=c(256,416,(t,n,r)=>{t.fillStyle=[`#476261`,`#68584a`,`#555869`][e],t.fillRect(0,0,n,r),t.fillStyle=`#e4d3b1`,t.textAlign=`center`,t.textBaseline=`middle`,t.font=`bold 70px "Hiragino Mincho ProN",serif`,[...A[e]].forEach((r,i)=>t.fillText(r,n*.5,72+i*(280/[...A[e]].length))),t.fillRect(18,360,n-36,3)}),o=a(`#cec8b8`,.95,0,{map:i,emissiveMap:i,emissive:`#d5c8b0`,emissiveIntensity:.48,side:2}),s=new _e(.39,.58,9,6),l=s.attributes.position,u=s.attributes.uv;for(let e=0;e<l.count;e++){let r=u.getX(e),i=1-u.getY(e);l.setXYZ(e,t+Math.sin(6.2*r)*.035+i*.029,2.7+l.getY(e)-.022*i*Math.sin(3.9*r),n+l.getX(e)+.21)}s.computeVertexNormals(),r.put(s,o),r.rod(d(t,3.011,n-.04),d(t,3.011,n+.44),.011,_,9),r.box(t+.34,1.94,n+.036,.43,.59,.16,p,.013);for(let e=0;e<8;e++)r.box(t+.34,1.71+e*.063,n+.129,.36,.019,.037,v,.002,[-.19,0,0])}r.finish()}function od(e,{metal:t,lamp:n,concrete:r,wetTile:i}){e.box(6.43,1.315,-12,1.99,.3,38,`#7b827e`,r);for(let n=-30.5;n<7;n++){let a=Math.sin(n*13.42)>.25;e.box(6.45,1.483,n,1.93,.036,.989,a?`#857e70`:`#929087`,i),e.box(5.48,1.476,n,.095,.095,.991,`#bcb4a0`,r),e.box(5.57,1.505,n,.038,.009,.994,`#e8debb`,t),e.box(5.85,1.511,n,.256,.018,.985,`#d9ab4f`,t);for(let r of[5.78,5.86,5.94])e.box(r,1.529,n,.021,.018,.89,`#e4bb61`,t);e.box(6.95,1.493,n,.091,.038,.32,`#354544`,t);for(let r of[-.1,-.03,.04,.11])e.box(6.95,1.518,n+r,.095,.014,.015,`#919589`,t);(n%4==-2.5||n%4==1.5)&&(e.box(6.42,-1.64,n,.45,5.61,.51,`#748487`,r),e.box(6.44,1.02,n,1.96,.31,.59,`#7e9293`,r))}for(let r=0;r<6;r++){let i=-28.5+r*2.62,a=`#566d6a`;e.box(7.02,2.59,i,.125,2.14,.126,a,t),e.box(7.02,1.568,i,.225,.086,.219,`#8a9587`,t),e.beam(d(7.02,3.12,i),d(6.16,3.63,i),.064,a),e.beam(d(7.14,3.71,i),d(5.49,3.58,i),.074,a),e.box(6.34,3.682,i,1.75,.082,2.66,`#66817c`,t),e.box(5.51,3.608,i,.064,.135,2.66,`#849996`,t),e.box(6.3,3.62,i,.17,.059,1.42,`#375054`,t),e.box(6.3,3.582,i,.143,.022,1.37,`#f0f5d8`,n,2.65)}}function sd(e,t,n){let r=f(95621),i=new Ot({uniforms:{gravel:{value:n}},vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 p; uniform sampler2D gravel;
      void main(){
        vec4 chip=texture2D(gravel,p.xz*.5);
        vec2 slope=chip.rg*2.-1.;
        vec3 normal=normalize(vec3(slope.x,1.,slope.y));
        float light=.38+.62*max(0.,dot(normal,normalize(vec3(-.5,.74,.43))));
        vec3 ray=reflect(normalize(p-cameraPosition),normal);
        float glint=pow(max(0.,ray.y),4.)*(1.-chip.b)*.043;
        gl_FragColor=vec4(vec3(.114,.121,.121)*chip.a*light+glint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});v(i,n,{metres:2}),e.box(4.5,1.191,-2.5,1.93,.03,58,i);let a=new ye(1,0),o=new Y({flatShading:!0,roughness:.77,emissive:`#68726a`,emissiveIntensity:.18}),s=Array.from({length:8},()=>[]),c=new Ne,l=new J;for(let e=0;e<7100;e++){let e=(r()-.5)*1.96,t=r()*58-31.5,n=r();c.position.set(4.5+e,1.203+r()*.018,t),c.rotation.set(r()*1.6,r()*6,r()*2.2),c.scale.set(.013+.023*n,.008+.015*r(),.017+.023*r()),c.updateMatrix(),s[Math.floor((t+31.5)/8)].push({matrix:c.matrix.clone(),value:.18+.36*r()})}for(let e of s){let n=new I(a,o,e.length);n.name=`Angular track ballast`,e.forEach(({matrix:e,value:t},r)=>{n.setMatrixAt(r,e),n.setColorAt(r,l.setRGB(t*.86,t*.93,t,jt))}),n.computeBoundingSphere(),t.add(n)}let u=new Y({color:`#7b563d`,metalness:.45,roughness:.62,emissive:`#846951`,emissiveIntensity:.17}),d=new Y({color:`#7d7970`,roughness:.93,emissive:`#6f766d`,emissiveIntensity:.16}),p=new Ot({uniforms:{cabZ:{value:-3}},vertexShader:`
      varying vec3 wp,n;
      void main(){wp=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fragmentShader:`
      uniform float cabZ;varying vec3 wp,n;
      void main(){vec3 normal=normalize(n),eye=normalize(cameraPosition-wp);
        vec3 reflected=reflect(-eye,normal);
        float rim=pow(1.-max(0.,dot(eye,normal)),2.);
        float wear=.9+.10*sin(wp.z*9.+sin(wp.z*3.));
        vec3 light=(.024+.08*rim)*vec3(.65,.82,.86)*wear;
        float advance=wp.z-cabZ;
        float head=exp(-.18*abs(advance-1.9))*smoothstep(-.45,.15,advance);
        vec3 beam=normalize(vec3(4.5-wp.x,1.0,-advance));
        float glint=pow(max(0.,dot(reflected,beam)),14.);
        light+=head*vec3(.95,.90,.73)*(.1+.9*glint);
        float window=smoothstep(-28.,-25.,advance)*(1.-smoothstep(-2.,0.,advance));
        light+=vec3(.55,.54,.40)*window*rim*(.43+.39*cos(advance*2.28));
        light+=smoothstep(.025,.36,reflected.y)*vec3(.07,.13,.15);
        gl_FragColor=vec4(light,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});for(let t of[4.1,4.9]){e.box(t,1.255,-2.5,.063,.052,58,u,.01),e.box(t,1.286,-2.5,.055,.019,58,p,.006),e.box(t,1.232,-2.5,.095,.015,58,u);for(let n=-31;n<26.95;n+=.61)for(let r of[-1,1])e.box(t+r*.061,1.248,n,.041,.023,.078,u),n>-15&&n<4&&e.wire([[t+r*.047,1.255,n-.031],[t+r*.083,1.269,n-.027],[t+r*.086,1.274,n+.018],[t+r*.037,1.253,n+.025]],.006,u,6)}for(let t=-31;t<26.95;t+=.61)e.box(4.5,1.208,t,1.34,.061,.122,d,.011);return e=>{p.uniforms.cabZ.value=e}}function cd(e,t,n,r=!1){let i=new at({color:e,metalness:t,roughness:n,clearcoat:.79,clearcoatRoughness:.12});return i.userData.streetSteel=!0,i.onBeforeCompile=e=>{e.vertexShader=`varying vec3 stairPoint;
`+e.vertexShader.replace(`#include <project_vertex>`,`#include <project_vertex>
stairPoint=(modelMatrix*vec4(transformed,1.)).xyz;`),e.fragmentShader=`varying vec3 stairPoint;
      float steelHash(vec2 p){return fract(sin(dot(p,vec2(27.61,73.42)))*18439.13);}
      float steelGrain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(steelHash(i),steelHash(i+vec2(1,0)),f.x),mix(steelHash(i+vec2(0,1)),steelHash(i+1.),f.x),f.y);}
      `+e.fragmentShader.replace(`#include <color_fragment>`,`#include <color_fragment>
        vec2 steelUV=stairPoint.xz+stairPoint.y*vec2(.39,.74);
        float speckle=steelGrain(steelUV*156.);
        float oxidation=steelGrain(steelUV*vec2(15.,21.));
        float puddle=smoothstep(.32,.71,steelGrain(steelUV*vec2(5.1,8.2))+.14*(oxidation-.5));
        float zStep=clamp(floor((stairPoint.z-4.37)/.251),0.,6.);
        float stepEdge=clamp((stairPoint.z-4.37)/.251-zStep,0.,1.);
        float footX=.98+.105*sin(2.51*zStep);
        float worn=exp(-42.*pow(stairPoint.x-footX,2.))*(1.-smoothstep(.20,.94,stepEdge));
        float margin=exp(-9.*min(abs(stairPoint.x-.461),abs(stairPoint.x-1.799)));
        float run=steelGrain(vec2(stairPoint.x*39.,stairPoint.z*3.4));
        float rust=smoothstep(.32,.72,margin*(.51+.65*run)+.20*oxidation);
        float film=clamp(puddle*(.49+.51*stepEdge)+.42*margin*run,0.,1.);
        diffuseColor.rgb*=.83+.22*speckle+.16*oxidation;
        ${r?`float upright=1.-smoothstep(.05,.24,abs(stairPoint.z-4.37-round((stairPoint.z-4.37)/.753)*.753));
          float socket=(1.-smoothstep(.01,.21,stairPoint.y-zStep*.1494))*upright;
          rust=smoothstep(.37,.76,socket*(.56+.52*oxidation));
          film=clamp(.45+.48*run-.26*oxidation,0.,1.);`:``}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.122,.055,.029),.79*rust);
        diffuseColor.rgb*=mix(1.,.59,film)*(1.+.20*worn);
      `).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.14*oxidation+.29*rust-.36*film-.14*worn,.075,.89);`).replace(`#include <metalnessmap_fragment>`,`#include <metalnessmap_fragment>
          metalnessFactor*=1.-.81*rust;`).replace(`#include <clearcoat_normal_fragment_begin>`,`#include <clearcoat_normal_fragment_begin>
        #ifdef USE_CLEARCOAT
          clearcoatNormal=normalize(clearcoatNormal+.075*(speckle-.5)*normalize(dFdx(vViewPosition)));
        #endif`)},i.customProgramCacheKey=()=>r?`rain-steel-rail`:`rain-steel-step`,i}function ld(){return{tread:cd(`#647577`,.67,.46),crest:cd(`#939c95`,.79,.35),nosing:cd(`#a8956c`,.72,.39),rail:cd(`#b4bab1`,.84,.29,!0)}}function ud(e,t,n,r,i){let a=new _t;a.setAttribute(`position`,new U([-.022,0,0,-.012,.0033,0,0,0,.0046,.022,0,0,.012,.0033,0,0,0,-.0046],3)),a.setIndex([0,2,1,1,2,4,2,3,4,3,5,4,4,5,1,5,0,1]),a.computeVertexNormals(),a.setAttribute(`uv`,new U([0,.5,.2,.5,.5,1,1,.5,.8,.5,.5,0],2));for(let o=0;o<4;o++)for(let s=0;s<20;s++){let c=(s-9.5)*.067+(o%2?.016:-.016),l=(s+o)%2?.74:-.74;e.put(a.clone(),t,n+c,r,i+(o-1.5)*.049,[0,l,0])}a.dispose()}function dd(e,t,n,r,i){for(let[a,o,s]of[[`streetSteel`,[1.12,1.31,5.92],1.16],[`landingFinish`,[.21,.97,2.72],1.02]]){let c=[];if(e.traverse(e=>{e.isMesh&&e.material.userData[a]&&c.push(e)}),!c.length)continue;let l=a===`streetSteel`?c:[];for(let e of l)e.visible=!1;n.position.fromArray(o);let u;try{u=i(n,t,e)}finally{for(let e of l)e.visible=!0}let d=r.fromCubemap(u);u!==n.renderTarget.texture&&u.dispose();for(let e of c)e.material.envMap=d.texture,e.material.envMapIntensity=s,e.material.needsUpdate=!0}}function fd(){let e={value:null},t=new Ot({transparent:!0,side:2,depthWrite:!1,uniforms:{environment:{value:null},rainField:e},vertexShader:`varying vec3 world,n; varying vec2 st;
    void main(){world=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,fragmentShader:`uniform samplerCube environment;uniform sampler2D rainField;varying vec3 world,n;varying vec2 st;
    void main(){vec3 eye=normalize(cameraPosition-world);vec3 normal=normalize(n);
      float facing=abs(dot(eye,normal));vec3 r=reflect(-eye,normal);
      float bead=sin(st.x*163.+sin(st.y*13.))*sin(st.y*51.+st.x*4.);
      r.x+=.003*smoothstep(.84,.99,bead);
      vec2 surface=abs(n.x)>abs(n.z)?world.zy:world.xy;
      vec4 rain=texture2D(rainField,fract(surface*vec2(.38,.64)+vec2(.29,.73)));
      r.y+=rain.g*.09;r.x+=rain.r*.065;
      vec3 reflected=textureCube(environment,r).rgb;
      float edge=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
      float grime=.03*(1.-smoothstep(0.,.055,edge));
      gl_FragColor=vec4(reflected*vec3(.88,.96,.97),.072+.49*pow(1.-facing,3.)+grime);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});return t.userData.rainField=e,t}function pd(e,t,n){let r=[];e.traverse(e=>{e.userData.streetProbe&&r.push(e)});for(let e of r)e.visible=!1;try{for(let i of r){let r=new S(128,{type:Ft}),a=new De(.06,62,r);a.position.fromArray(i.userData.streetProbe),i.material.uniforms.environment.value=n(a,t,e)}}finally{for(let e of r)e.visible=!0}}function md(t,n,{metal:r,interior:i,lamp:a,beacon:o,glass:s,glazedBrick:l}){let u=8.92,f=-11.76,p=`#637c80`,m=`#93a3a0`,h=`#304951`,g=`#7e6254`,_=(e,t,n)=>d(u+e,t,f+n),v=(e,n,i,a,o,s,c,l=r,d=1)=>t.box(u+e,n,f+i,a,o,s,c,l,d);v(.27,1.8,0,1.91,6.02,2.2,`#7c8278`,l),v(-.7,2.67,.22,.052,1.6,1.03,h),v(-.736,2.68,.22,.035,1.51,.94,`#657d78`),v(-.765,2.99,.22,.021,.52,.66,`#97bdb7`,s,.72);for(let e of[-.18,0,.18])v(-.79,2.99+e,.22,.02,.018,.69,p);v(-.77,2.6,.54,.042,.042,.11,m);for(let e of[-.91,.88])v(-.79,5.13,e,.13,1.41,.14,p),t.beam(_(-.69,4.35,e),_(-1.32,5.41,e),.093,p),v(-.74,3.43,e,.086,.31,.25,g);let y=[[-1.39,-.94],[-.95,-1.39],[.81,-1.39],[1.11,-1.08],[1.11,1.1],[.8,1.42],[-.96,1.42],[-1.39,.97]],b=[];for(let e=0;e<y.length;e++){let n=y[e],i=y[(e+1)%y.length],a=i[0]-n[0],o=i[1]-n[1],s=Math.hypot(a,o),c=e=>[n[0]+a*e,n[1]+o*e],l=(e,c,l,u,d=r,f=1)=>{t.object.rotation.y=-Math.atan2(o,a),v((n[0]+i[0])/2,e,(n[1]+i[1])/2,s+.024,c,l,u,d,f)};if(l(5.5,.33,.106,`#52696b`),l(5.355,.049,.143,g),l(5.694999999999999,.12,.1,p),l(5.765,.047,.127,m),l(6.79,.14,.153,`#718986`),l(6.867,.034,.191,m),e===2||e===3||e===4){l(12.48/2,.96,.065,`#627a78`);continue}let d=Math.ceil(s/.66);for(let e=0;e<d;e++){let[t,n]=c(e/d);v(t,12.48/2,n,.036,.96,.036,h);let[r,i]=c((e+.5)/d),l=new _e(s/d-.043,.96-.028);l.rotateY(Math.atan2(-o,a)),l.translate(u+r,12.48/2,f+i),b.push(l)}l(6.55,.025,.036,m)}v(-.12,5.455,0,2.5,.089,1.92,p),v(-.12,6.834,0,2.5,.065,1.92,`#949c8f`);for(let[e,t]of[[5.45,.005],[6.8549999999999995,.07]]){let r=new ge;y.forEach(([e,n],i)=>{let a=e*(1+t),o=-n*(1+t);i?r.lineTo(a,o):r.moveTo(a,o)}),r.closePath();let i=new Xe(r,{depth:.055,bevelEnabled:!1});i.rotateX(-Math.PI/2);let a=new Z(i,new Y({color:`#708382`,roughness:.58,metalness:.49}));a.name=e<6.72?`Cabin floor pan`:`Folded zinc roof`,a.position.set(u,e,f),n.add(a)}v(.22,6.2,.06,.051,.89,2.13,`#afaa88`,i,.88),v(-.35,6.11,.16,.15,.44,1.15,`#40595b`);for(let e of[-.24,-.08,.08,.24,.4])v(-.433,6.1,e,.014,.021,.138,`#edbf78`,a,.91);for(let[e,t]of[[0,.02],[.033,.06],[.066,.1],[.099,.14]])v(-.435,6.1+e,t,.015,.017,.06,`#a5e3be`,a,.93);v(-.36,5.96,-.66,.39,.055,.37,`#937f63`),v(-.38,6.09,-.66,.18,.18,.29,`#607575`),v(-.48,6.11,-.66,.015,.1,.195,`#95d6d3`,i,1.23);for(let e of[-.71,.52])v(-.4,6.65,e,.5,.061,.16,`#637578`),v(-.4,6.613,e,.44,.022,.12,`#f5d5ad`,a,2.65);v(.13,6.95,-.27,.68,.19,.92,`#465d62`);for(let e of[-1,1])for(let t=0;t<3;t++)v(.13+e*.35,6.88+.06*t,-.27,.068,.022,.93,m);v(.13,7.055,-.27,.86,.071,1.03,`#708884`),t.tank(8.14,6.98,-10.85,.034,.49,m),t.tank(8.14,7.205,-10.85,.123,.13,h),t.tank(8.14,7.31,-10.85,.089,.126,`#ff7157`,o),t.tank(8.14,7.39,-10.85,.124,.035,h),v(-.8,3.58,.53,1.28,.11,2.88,`#596d6f`);for(let e of[.37,.63])t.beam(_(-1.4,3.64+e,-.82),_(-1.4,3.64+e,1.9),.029,m);for(let e of[-.82,.09,.99,1.9])v(-1.4,3.94,e,.036,.63,.036,p);v(-.43,3.59,1.79,1.53,.12,.76,p);for(let e of[-.12,.4]){v(e,5.04,.99,.036,2.6,.04,p);for(let t=0;t<8;t++)e<0&&v(.14,3.94+t*.26,.99,.53,.029,.031,m)}if(v(-1.47,3.48,.37,.112,.46,1.86,h),v(-1.535,3.69,.37,.174,.044,1.98,m),typeof document<`u`){let e=c(1152,256,(e,t,n)=>{e.fillStyle=`#e2c395`,e.fillRect(0,0,t,n),e.fillStyle=`#9c493c`,e.fillRect(16,16,114,n-32),e.fillStyle=`#fff3d3`,e.font=`bold 78px sans-serif`,e.textAlign=`center`,e.textBaseline=`middle`,e.fillText(`北`,73,n*.51),e.textAlign=`left`,e.fillStyle=`#343b35`,e.font=`bold 102px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif`,e.fillText(`神田信号所`,166,103,815),e.fillRect(169,168,t-207,3),e.font=`500 31px sans-serif`,e.fillText(`KANDA SIGNAL CABIN`,170,211),e.textAlign=`right`,e.fillText(`K–04`,t-35,211)}),t=new Z(new _e(1.78,.39),new Re({map:e,color:`#ffe7bb`}));t.position.set(7.39,3.48,-11.39),t.rotation.y=-Math.PI/2,t.name=`神田信号所`,n.add(t)}let x=e(b);b.forEach(e=>e.dispose());let S=new Z(x,fd());S.userData.streetProbe=[7.27,6.24,-11.49],S.name=`Signal cabin observation windows`,n.add(S)}var hd=1024;function gd(e,t,n){a(e,`./objects/sign-light.bin.gz`,e=>{let r=new DataView(e.buffer,e.byteOffset,16),i=Math.ceil(n*6/hd),a=r.getUint32(8,!0),o=16+hd*i*2;if(r.getUint32(0,!0)!==1397311310||r.getUint32(4,!0)!==n||r.getUint32(12,!0)!==12||e.length!==o+768*a*4)throw Error(`Sign lighting and district geometry differ`);let s=new fe(e.subarray(16,o),hd,i,St),c=new fe(e.subarray(o),768,a);s.unpackAlignment=1,s.needsUpdate=!0,c.magFilter=c.minFilter=x,c.needsUpdate=!0,t.uniforms.signLookup.value=s,t.uniforms.signLight.value=c})}function _d(t,n,{metal:r,lamp:i,interior:a,glazedBrick:o,cedar:s}){let l=7.42,u=-8.05,f=1.43,p=(e,t,n)=>d(l+n,f+t,u+e),m=(e,n,i,a,o,s,c,d=r,p=1)=>t.box(l+i,f+n,u+e,s,o,a,c,d,p),h=(e,n,i,a,o,s,c=r)=>t.tank(l+i,f+n,u+e,a,o,s,c),g=(e,n,r,i)=>t.beam(p(...e),p(...n),r,i),_=`#64857c`,v=`#677b78`,y=`#293c3b`;m(0,-.1,.38,3.74,.19,2.25,y);for(let e of[-1.66,1.66])g([e,-.19,-.6],[e,-1.24,1.17],.11,v),m(e,1.13,.61,.13,2.27,1.55,_,o),m(e,1.04,-.202,.155,2.11,.08,`#ab754f`,s);m(0,.76,1.12,3.22,1.52,.14,_,o),m(0,1.68,1.12,3.22,.76,.14,`#ffc18a`,a,.84),m(0,2.22,.32,3.63,.14,2.2,v);for(let e=0;e<24;e++){let t=(e-11.5)*.148;g([t,2.37,1.28],[t,2.2,-.88],.034,`#86918a`)}m(0,2.15,-.82,3.68,.13,.13,`#864c3a`);for(let e of[-1.67,1.67])g([e,1.74,.25],[e,2.12,-.73],.042,v);m(-.25,.96,.02,2.52,.11,.47,`#c69564`,s),m(-.25,.46,.17,2.43,.86,.11,`#8b654a`,s);for(let e=0;e<25;e++)m(-1.43+e*.099,.44,.1,.02,.79,.027,`#493c33`,s);m(-.24,.19,-.18,2.46,.038,.04,v),m(0,.9,.83,3.15,.095,.5,`#96a39b`),h(-.78,1.1,.72,.225,.33,`#a7b1a9`),h(-.78,1.278,.72,.239,.032,`#c4c9bd`),h(-.78,1.296,.72,.17,.012,`#473a2b`);for(let e of[-.93,-.68])g([e,1.27,.76],[e+.06,1.56,.98],.021,`#a77b54`);for(let e of[-1.31,-1.07,-.41])for(let t=0;t<4;t++)h(e,1.028+.032*t,.05,.09+.004*t,.027,`#d3d6c2`);for(let e of[.17,.33,.46])h(e,1.065,-.1,.038,.11,`#9f5140`);for(let e of[-1.12,.51])h(e,1.97,.35,.012,.34,y),h(e,1.8,.35,.162,.085,`#6e4d39`),h(e,1.748,.35,.137,.021,`#ffd496`,i);m(.02,1.97,.79,2.62,.028,.075,`#ffdeaa`,i,2.3),m(.67,1.56,.95,1.03,.042,.27,`#ac9c82`);for(let e of[.37,.65,.94])for(let t=0;t<3;t++)h(e,1.6+t*.035,.93,.1,.032,`#bfcdbe`);m(1.32,.79,-.13,.46,1.49,.35,`#adb6a5`),m(1.32,1.17,-.319,.37,.18,.025,`#35504a`);for(let e=0;e<4;e++)for(let t=0;t<3;t++)m(1.2+e*.079,.91-t*.105,-.318,.065,.055,.02,t===1?`#ffd881`:`#c0d6b7`,i,.72);m(1.32,.4,-.323,.27,.095,.035,y);for(let e of[-1.13,-.28,.59])h(e,.041,-.51,.143,.05,y),h(e,.36,-.51,.037,.63,v),h(e,.69,-.51,.168,.07,`#96573f`);for(let[e,t]of[-1.13,-.28,.59].entries())h(t,.67,-.51,.174,.023,`#cf9264`),h(t,.697,-.51,.153,.043,[`#ae6546`,`#a75940`,`#b36e4d`][e]),h(t,.253,-.51,.111,.022,`#939181`);for(let e of[-1.06,-.15,.76])m(e,2.162,-.39,.65,.028,.105,`#ffda9d`,i,2.45),m(e,1.056,.47,.4,.016,.061,`#edc69c`,i,.67);let b=[],x=[];function S(e,t,n,r,i,a,o,s=0){let c=new Qe(1,22,15);c.scale(r,i,a),c.rotateZ(s);let l=p(e,t,n);c.translate(l.x,l.y,l.z),b.push(c),x.push(o)}function C(e,t,n,r){let i=p(...e),a=p(...t),o=a.clone().sub(i),s=new Ie(n,Math.max(o.length()-2*n,.012),6,16);s.applyQuaternion(new se().setFromUnitVectors(d(0,1,0),o.normalize()));let c=i.lerp(a,.5);s.translate(c.x,c.y,c.z),b.push(s),x.push(r)}S(-.22,1.25,.67,.15,.29,.199,`#bac5b4`,-.1),S(-.22,1.16,.55,.085,.24,.171,`#314d52`),S(-.23,1.48,.654,.129,.125,.155,`#bbc3ad`,-.12),S(-.235,1.545,.637,.071,.116,.069,`#ba8a6e`,-.13),C([-.36,1.48,.65],[-.27,1.492,.537],.028,`#c4cfb9`),C([-.11,1.48,.65],[-.2,1.437,.534],.026,`#c4cfb9`),S(-.22,.981,.657,.143,.189,.16,`#395457`),S(-.24,1.68,.62,.108,.142,.102,`#c28b69`,-.15),S(-.24,1.78,.64,.115,.065,.109,`#38413c`),S(-.24,1.769,.626,.117,.033,.111,`#dfd6b7`);for(let[e,t]of[[-.4,-.72],[-.05,-.38]]){C([e,1.42,.66],[e-.07,1.18,.49],.072,`#aab8aa`),C([e-.07,1.18,.49],[t,1.32,.53],.039,`#c48f70`),C([e-.075,1.207,.5],[e-.07,1.17,.486],.05,`#c2c8b5`);for(let e=0;e<3;e++)C([t-.011+e*.012,1.323,.535],[t-.01+e*.011,1.303,.514],.008,`#c38d6d`);S(t,1.325,.53,.042,.047,.04,`#c48f70`)}S(-.24,1.682,.515,.019,.022,.028,`#be9478`);for(let e of[-1,1])S(-.24+e*.048,1.706,.533,.008,.005,.014,`#54433c`),S(-.24+e*.102,1.672,.617,.014,.028,.02,`#bf927c`);S(-.24,1.63,.53,.015,.006,.021,`#846b5e`),C([-.34,1.51,.59],[-.28,1.29,.514],.014,`#283f43`),C([-.1,1.5,.59],[-.18,1.29,.514],.014,`#283f43`);let w=b.map((e,t)=>{let n=e.toNonIndexed();e.dispose();let r=new Float32Array(n.attributes.position.count*3),i=new J(x[t]);for(let e=0;e<r.length;e+=3)i.toArray(r,e);return n.setAttribute(`color`,new lt(r,3)),n}),T=new Z(e(w),new Ot({vertexColors:!0,vertexShader:`varying vec3 tint,wp,n;void main(){tint=color;wp=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 tint,wp,n;void main(){
        vec3 normal=normalize(n),l=normalize(vec3(7.67,3.29,-8.95)-wp);
        vec3 light=vec3(.26,.31,.32)+vec3(1.31,.94,.63)*max(0.,dot(normal,l));
        light+=vec3(.37,.24,.15)*max(0.,dot(normal,normalize(vec3(8.38,3.47,-7.43)-wp)));
        gl_FragColor=vec4(tint*light,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}));w.forEach(e=>e.dispose()),T.name=`Preparing soba`,n.add(T);function E(e,t=1024,n=256){return typeof document>`u`?null:c(t,n,e)}let D=E((e,t,n)=>{e.fillStyle=`#e7cc9d`,e.fillRect(0,0,t,n),e.strokeStyle=`#9d5948`,e.lineWidth=6,e.strokeRect(13,13,t-26,n-26),e.textBaseline=`middle`,e.fillStyle=`#994d38`,e.font=`600 39px serif`,e.fillText(`立喰`,42,87),e.fillText(`神田`,42,158),e.fillStyle=`#332a25`,e.font=`800 137px "Hiragino Mincho ProN",serif`,e.fillText(`千鳥そば`,170,n*.5),e.fillStyle=`#8d4d3e`,e.font=`bold 30px sans-serif`,e.fillText(`始発まで営業`,705,n*.52)});m(0,2.4,-.64,3.54,.43,.16,`#8a6d52`);let O=new Z(new _e(3.44,.34),new Re({map:D,color:new J(1.34,1.15,.91)}));O.rotation.y=-Math.PI/2,O.position.copy(p(0,2.4,-.725)),O.name=`千鳥そば`,O.userData.lightColor=new J(2.1,1.44,.72),O.userData.returnColor=new J(2.53,1.62,.81),n.add(O);let k=E((e,t,n)=>{e.fillStyle=`#963d32`,e.fillRect(0,0,t,n),e.textAlign=`center`,e.textBaseline=`middle`,e.fillStyle=`#eee0bd`,e.font=`bold 152px "Hiragino Mincho ProN",serif`,[`千`,`鳥`,`そ`,`ば`].forEach((r,i)=>e.fillText(r,(i+.5)*t/4,n*.52)),e.fillRect(0,n-23,t,3),e.fillRect(0,n-15,t,2)},1024,256),A=[];for(let e=0;e<4;e++){let t=new _e(.58,e===2?.29:.42,16,7),n=t.attributes.position,r=t.attributes.uv;for(let t=0;t<n.count;t++){let i=r.getX(t),a=1-r.getY(t),o=p(-1.5+(e+.5)*.606+n.getX(t),(e===2?1.958:1.881)+n.getY(t)-(.045+.035*e)*a*Math.sin(Math.PI*i+e*.77),-.293+(.022+.004*e)*Math.sin(8.1*i+e)+a*a*.025*Math.cos(7*i+e));n.setXYZ(t,o.x,o.y,o.z),r.setX(t,(e+i)/4)}t.computeVertexNormals(),A.push(t)}let j=new Z(e(A),new Y({map:k,emissiveMap:k,emissive:`#e6bc91`,emissiveIntensity:.58,roughness:.99,side:2}));A.forEach(e=>e.dispose()),j.name=`千鳥 dyed split curtains`,n.add(j);let M=new Z(new Nt(.23,.085,.65,14,1,!0),new Ot({transparent:!0,depthWrite:!1,side:0,uniforms:{clock:{value:0}},vertexShader:`varying vec3 local;void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float clock;varying vec3 local;
      void main(){float h=clamp(local.y/.65+.5,0.,1.);
        float swirl=sin(local.x*32.+h*9.-clock*1.7)+cos(local.z*39.-h*7.+clock*1.23);
        float density=.095*smoothstep(-.7,1.35,swirl)*sin(3.14159*h);
        gl_FragColor=vec4(.86,.80,.66,density);
        #include <colorspace_fragment>
      }`}));return M.name=`Steam over the noodle baskets`,M.position.copy(p(-.78,1.63,.73)),n.add(M),e=>{M.material.uniforms.clock.value=e}}function vd(e,{metal:t,lamp:n}){let r=d(9.92,7.38,8.07),i=[[[.13,.91],[.8,.91]],[[.03,.68],[.91,.68],[.86,.52],[.73,.32],[.48,.15],[.3,.08]],[[1.18,.86],[1.39,.79],[1.51,.72]],[[1.13,.64],[1.34,.56],[1.43,.5]],[[1.2,.14],[1.51,.23],[1.76,.41],[1.96,.7]],[[1.73,.99],[1.84,.87]],[[1.9,1.02],[2.01,.9]],[[2.26,.73],[3.13,.73]],[[2.91,.99],[2.91,.12],[2.86,.08],[2.69,.11]],[[2.85,.69],[2.66,.47],[2.39,.3],[2.21,.24]]],a=(e,t,n)=>r.clone().add(d(n,t*1.14,e*1.2));for(let n of[.27,.72])e.beam(a(-.1,n,.12),a(3.26,n,.12),.055,`#475e64`,t);for(let t of[.08,1.52,3.08])e.beam(a(t,-.54,.14),a(t,1.04,.14),.073,`#566b6c`),e.beam(a(t,.94,.15),a(t,-.5,.92),.057,`#4f6366`);for(let t of i){for(let r=1;r<t.length;r++){let i=t[r-1],o=t[r];e.beam(a(...i,.018),a(...o,.018),.106,`#7b4945`),e.beam(a(...i,-.058),a(...o,-.058),.054,`#ff7057`,n)}for(let n of[t[0],t[t.length-1]])e.beam(a(...n,.13),a(...n,-.025),.049,`#ded6ac`)}}function yd(t,n,r){let{metal:i,lamp:a,interior:o,cedar:s,glazedBrick:l}=r,u=10.05,d=7.7,f=4.8,p=`#718583`,m=`#334044`,h=`#af9370`,g=[],_=(e,n,r,a,o,s,c,l=i,f=1)=>t.box(u+r,n,d+e,s,o,a,c,l,f);for(let e=3;e<=6;e++){let n=-4.75+e*1.64,r=e===5,c=e===3,v=r?`#f7c397`:`#b8d5cd`,y=r?`#a38b77`:`#859994`,b=n+1.55,x=n+.28;_(f*.51,n+.82,2.12,f,1.53,.095,y,o,c?.16:r?1.37:.73);for(let t=0;t<5;t++){let n=(t+.5)*f/5;_(n,b+.024,1.04,f/5-.012,.05,2.08,r?`#c5a88b`:`#a7b7b3`,o,c?.22:r?.88:.59),!c&&(t+e)%3!=0&&(_(n,b-.031,1.18,.65,.045,.164,`#4c5958`),_(n,b-.058,1.18,.61,.019,.125,v,a,r?2.1:1.48))}for(let r of[!1,!0]){let a=r?5.1:f,o=a/5,s=(e,n,a,o,s,c,l,f=i,p=1)=>{r?t.box(u+e,n,d+a,o,s,c,l,f,p):_(e,n,a,o,s,c,l,f,p)};s(a/2,n+.13,-.012,a,.23,.14,`#6d837c`,l),s(a/2,x,-.07,a+.03,.045,.17,p),s(a/2,b,-.024,a,.068,.12,p);for(let n=0;n<5;n++){let a=(n+.5)*o,c=b-x-.065;s(n*o,(b+x)/2,0,.061,c+.06,.102,p),s(a,x+.78*c,-.006,o-.05,.027,.062,m);let l=(x+b)/2,f=l+c/2,_=f-(x+.78*c),v=r?e===5&&n===1:e===4&&n===0||e===6&&n===2,y=(e,t,n)=>new q(u+(r?a+e:n),t,d+(r?n:a+e)),S=(e,t,n,i)=>{let a=new _e(o-.067,t);a.rotateX(-n),a.rotateY(r?Math.PI:-Math.PI/2);let s=y(0,e,i);a.translate(s.x,s.y,s.z),g.push(a)};if(v){let n=e===6?.41:.56,r=f-_*Math.cos(n),i=.02-_*Math.sin(n);S(l-_/2,c-_,0,.035),S((f+r)/2,_,n,(.02+i)/2);let a=(o-.06)/2;t.beam(y(-a,r,i),y(a,r,i),.031,p);for(let e of[-a,a])t.beam(y(e,f,.02),y(e,r,i),.026,p),t.beam(y(e,r-.065,.028),y(e,r,i),.014,h)}else S(l,c,0,.035);let C=r?n===3&&e===5?10:0:(e===6?[6,0,2,10,4]:e===4?[0,11,6,0,3]:[0,0,0,4,0])[n];if(C){s(a,b-.071,.16,o-.071,.058,.061,`#667878`);for(let e=0;e<C;e++)s(a,b-.125-.048*e,.17,o-.085,.014,.052,`#9baba2`,i);s(a+o*.35,b-.15-.028*C,.176,.009,.1+.062*C,.011,h)}}}if(!c){if(e===4){for(let e of[1.48,2.63]){_(e,n+.69,1.04,.98,1.3,.51,`#687c74`);for(let t=0;t<5;t++)for(let r=0;r<3;r++){let i=e+(r-1)*.294,a=n+.19+.237*t;_(i,a,.768,.276,.202,.04,t%3==1?`#8b8e77`:`#a19e86`),_(i,a+.012,.738,.1,.042,.018,`#dad0aa`,o,.53)}}_(3.84,n+.61,.77,1.41,.065,.64,`#a39374`,s);for(let[e,r]of[[3.58,.27],[4.04,.17]]){t.tank(10.83,n+.65+r*.5,d+e,.151,r,`#ae7755`);for(let i of[-1,1])t.tank(10.83,n+.65+r*.5+i*r*.5,d+e,.187,.022,`#738b86`)}}else{_(2.68,n+.58,.74,3.74,.073,.59,r?`#ac8763`:`#8e9991`,s);for(let e of[1.07,2.79,4.33]){_(e,n+.32,.73,.39,.52,.47,`#67716a`);for(let t of[.24,.44])_(e,n+t,.475,.19,.018,.028,h)}if(r){_(1.64,n+.77,.85,.62,.3,.37,`#687570`);for(let e of[.72,.84])_(1.64,n+e,.651,.58,.095,.024,`#a09f8b`),_(1.58,n+e,.635,.27,.05,.012,`#c4c9a0`,o,.65),_(1.85,n+e,.617,.053,.057,.041,`#4c5552`);for(let[e,r,i]of[[2.1,.075,.14],[2.28,.063,.1],[2.44,.077,.16]]){let a=new Ve([new q(11.770000000000001,n+1.29,d+e),new q(11.72,n+1.17,d+e-r),new q(11.73,n+1.08-i,d+e),new q(11.73,n+1.17,d+e+r),new q(11.770000000000001,n+1.27,d+e+.009)]).getPoints(14);for(let n=1;n<a.length;n++)t.beam(a[n-1],a[n],.013,e<2.2?`#9f6754`:m)}}else{_(1.06,n+.79,1.3,.63,1.43,.42,`#8d9994`);for(let e=0;e<7;e++)_(1.06,n+.2+.18*e,1.08,.58,.14,.025,`#a1aba1`),_(1.06,n+.22+.18*e,1.059,.14,.017,.023,h);_(2.09,n+.65,.72,.31,.04,.2,m),_(2.09,n+.76,.72,.037,.2,.041,p),_(2.09,n+.99,.71,.58,.34,.042,`#425452`),_(2.09,n+.99,.682,.53,.28,.014,`#97b8b7`,o,.4)}for(let[e,t,i]of r?[[2.72,.54,.36]]:[[3.68,.47,.24]]){let a=n+.625;_(e,a+i*.5,.82,t,i,.29,r?`#86928b`:`#576a68`),_(e-t*.07,a+i*.56,.655,t*.6,i*.65,.029,m),_(e-t*.07,a+i*.56,.635,t*.48,i*.47,.014,r?`#8ebe9c`:`#78b6c5`,o,r?.81:.64);for(let n of[0,.087])_(e+t*.36,a+.085+n,.653,.04,.041,.037,`#b6b19d`)}for(let[e,i]of[[1.05,.98],[3.57,1.1]])_(e,n+.634,.6,.19,.028,.14,`#856d52`),t.beam(new q(10.690000000000001,n+.65,d+e),new q(10.83,n+i,d+e+.12),.024,`#92a098`),t.beam(new q(10.83,n+i,d+e+.12),new q(10.600000000000001,n+i+.07,d+e+.25),.02,`#9daba1`),_(e+.24,n+i+.063,.545,.2,.06,.125,`#839189`),_(e+.24,n+i+.027,.545,.164,.021,.093,r?`#ffcf91`:`#c6f3e8`,a,2.05);for(let t of[1.06,3.2]){_(t,n+.76,1.88,1.32,.047,.34,`#7d8074`),_(t,n+1.1,1.88,1.32,.039,.34,`#7d8074`);for(let r=0;r<5;r++){let i=.14+.085*((r+e)%3);_(t+(r-2)*.22,n+1.125+i/2,1.88,.16,i,.17,[`#b6a47c`,`#7e918b`,`#9b7969`][(r+e)%3])}}}}}let v=3.63,y=10.190000000000001;t.box(9.930000000000001,v,y,.15,.384,2.336,`#675e51`,i);for(let e of[-1,1])t.box(9.850000000000001,v+e*.17200000000000001,y,.052,.026,2.332,h,i);if(typeof document<`u`){let e=c(1536,220,(e,t,n)=>{e.fillStyle=`#ceab79`,e.fillRect(0,0,t,n),e.fillStyle=`#40372d`,e.fillRect(22,22,16,n-44),e.font=`700 144px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif`,e.textBaseline=`middle`,e.fillText(`東都無線`,68,n*.52,670),e.fillRect(794,37,3,n-74),e.font=`600 51px "Hiragino Kaku Gothic ProN",sans-serif`,e.fillText(`計測器修理`,838,n*.36),e.font=`500 34px sans-serif`,e.fillText(`TOTO RADIO SERVICE`,839,n*.72)}),t=new Z(new _e(2.25,.32),new Re({map:e,color:16771270}));t.name=`東都無線 · Radio instrument repair`,t.position.set(9.848,v,y),t.rotation.y=-Math.PI/2,n.add(t)}let b=new Z(e(g),fd());b.userData.streetProbe=[9.83,4.28,9.64],g.forEach(e=>e.dispose()),b.name=`Radio works corner glazing`,n.add(b)}function bd(e,t){let n=new K;n.position.copy(t),n.rotation.y=-Math.PI/2,n.name=`Kanda Musen shortwave receiving set`,e.add(n);let r=new m(n),i=new Y({color:`#65716a`,emissive:`#81765c`,emissiveIntensity:.21,roughness:.6,metalness:.33}),a=new Y({color:`#bcad84`,emissive:`#a88b64`,emissiveIntensity:.25,roughness:.35,metalness:.59}),o=new Y({color:`#343c38`,emissive:`#555049`,emissiveIntensity:.14,roughness:.49});r.box(0,.139,-.1,.56,.265,.253,i,.016),r.box(0,.145,.028,.545,.234,.015,o,.009);let s=c(768,162,(e,t,n)=>{e.fillStyle=`#c4ac72`,e.fillRect(0,0,t,n);for(let n=0;n<2;n++){let r=48+n*75;e.fillStyle=`#494331`,e.fillRect(18,r,t-36,2);for(let t=0;t<81;t++){let i=22+t*9.02;e.fillRect(i,r,1.6,t%5==0?19:8),t%10==0&&(e.font=`16px monospace`,e.fillText(String((n?6:1)+t/10),i,r-6))}}e.fillStyle=`#ad442b`,e.fillRect(296,5,4,n-10)}),l=new Re({map:s,color:`#ffdea6`});r.face(-.055,.197,.04,.34,.062,l);for(let e of[.161,.233])r.box(-.055,e,.047,.352,.008,.022,a,.002);let u=new Re({color:`#e8dbc0`});r.box(.189,.194,.039,.098,.066,.018,i,.009),r.face(.189,.197,.05,.078,.047,u);for(let e=0;e<7;e++){let t=(.19+e*.104)*Math.PI,n=d(.189+.037*Math.cos(t),.17+.037*Math.sin(t),.052),i=d(.189+.031*Math.cos(t),.17+.031*Math.sin(t),.052);r.rod(n,i,.0014,o,5)}r.rod(d(.189,.178,.053),d(.173,.205,.053),.0017,o,5);let f=(e,t,n)=>{r.rod(d(e,t,.039),d(e,t,.049),n*1.14,a,32),r.rod(d(e,t,.05),d(e,t,.077),n,o,20,n*.88),r.rod(d(e-.002,t+.005,.079),d(e-n*.58,t+n*.55,.079),.0016,a,6)};f(.154,.104,.041);for(let e of[-.198,-.136,-.073,.023])f(e,.107,.017);for(let e of[-.254,.253])r.wire([[e,.078,.04],[e,.078,.075],[e,.202,.075],[e,.203,.04]],.0058,a,7);for(let e=0;e<12;e++)r.box(-.107+e*.019,.275,-.093,.009,.005,.13,o,.002);r.finish()}function xd(t,n,{metal:r,lamp:i,interior:a,cedar:o,glazedBrick:s,beacon:c}){let l=8.75,u=5.09,f=(e,n,i,a,o,s,c,d=r,f=1)=>t.box(l+e,u+n,-8+i,a,o,s,c,d,f),p=`#a49473`,m=`#566d72`,h=`#26383e`;f(.75,.16,0,1.6,.32,3.8,`#7a8075`,s),f(.85,.91,0,.067,1.21,3.78,`#baa587`,a,1.64),f(.31,1.49,0,1.04,.18,3.81,`#8e9a91`,a,.81),f(-.054,.344,0,.196,.058,3.88,`#94a5a0`);for(let e of[-1.85,1.85])f(.49,.94,e,1.19,1.19,.071,`#8e9286`,a,.58);for(let e of[-1.52,-.7,.27,1.13])f(-.028,.9,e,.067,1.12,.039,m);f(-.025,1.26,0,.055,.044,3.76,m);let g=[],_=[-1.85,-1.52,-.7,.27,1.13,1.85];for(let e=1;e<_.length;e++){let t=_[e-1],n=_[e];for(let[e,r]of[[.376,.861],[1.284,.111]]){let i=new _e(n-t-.039,r);i.rotateY(-Math.PI/2),i.translate(8.725,u+e+r/2,-8+(t+n)/2),g.push(i)}}let v=new Z(e(g),fd());v.name=`Receiving room window ribbon`,v.userData.streetProbe=[8.58,6.109999999999999,-8],g.forEach(e=>e.dispose()),n.add(v),f(.4,.62,-.22,.62,.054,2.66,`#9c7754`,o);for(let e of[-1.41,.99])f(.46,.45,e,.46,.31,.051,h);for(let[e,t]of[[-1.24,.99],[-.86,.9],[.89,1.24]]){f(.43,(t+.657)/2,e,.32,t-.657,.33,m);for(let n=.7;n<t-.03;n+=.105)f(.258,n,e,.032,.084,.297,`#8d978c`),f(.237,n,e+.04,.008,.044,.133,`#a6c7ae`,a,.63),f(.228,n,e-.088,.018,.042,.039,h)}f(.39,.762,-.21,.27,.197,.333,`#394e50`),f(.246,.777,-.2,.015,.104,.198,`#89beba`,i,1.2),f(.65,1.07,-.36,.027,.49,.58,`#cfbf9c`,a,1.27);for(let e of[-.55,-.36,-.17])f(.632,1.078,e,.009,.31,.007,`#988a74`);f(.628,1.05,-.36,.009,.011,.48,`#8a8677`),f(.57,1.39,-.72,.14,.041,1.36,`#515b56`),f(.57,1.361,-.72,.103,.017,1.28,`#ffe0a0`,i,2.85);for(let e of _)for(let t of[-1,1])f(-.037,.9,e+t*.026,.018,1.085,.008,`#202e30`);let y=(e,t,n)=>d(l+e,u+t,-8+n),b=(e,n,r)=>{let i=new Ve(e.map(e=>y(...e))).getPoints(12);for(let e=1;e<i.length;e++)t.beam(i[e-1],i[e],n,r)};for(let[e,t]of[[-.91,.19],[-.84,.13],[.83,.23]])b([[.225,.83,e],[.171,.7,e-.05],[.129,.66-t,e+.02],[.123,.66-t,e+.125],[.21,.7,e+.17]],.009,`#41413c`),f(.217,.82,e,.026,.021,.024,p);f(.53,.667,.36,.18,.025,.19,h),b([[.54,.68,.36],[.55,.88,.37],[.53,1.08,.28],[.46,1.05,.18]],.016,p),f(.46,1.045,.12,.15,.053,.22,`#455d55`),f(.458,1.013,.12,.124,.012,.183,`#ffdc9e`,i,2.65);for(let e of[-.48,-.4,-.31])f(.275,.684,e,.2,.017,.081,`#baa98b`,a,.91),f(.269,.699,e+.013,.16,.007,.037,`#c5b99c`,a,.91);for(let e=0;e<6;e++)f(.27,.75,-.06+e*.021,.026,.022,.014,e===3?`#ce744c`:p),f(.62,.99+e*.042,-.39,.008,.004,.41,`#817662`);b([[.275,1.13,.84],[.17,1.17,.85],[.151,1.09,.86],[.16,1.035,.88]],.016,h),f(.16,1.034,.88,.04,.045,.056,`#303b38`),typeof document<`u`&&bd(n,d(8.953,5.743,-8.68));for(let e=0;e<11;e++)f(.045,1.4-e*.074,1.52,.065,.057,.65,`#7a8c86`);let x=[-1.95,-1.14,-.45,.32,1.05,1.95];for(let e=1;e<x.length;e++){let t=(x[e-1]+x[e])/2,n=x[e]-x[e-1],r=[`#84918c`,`#758a8b`,`#859696`][e%3];f(-.011,1.983,t,.153,.018,n,r),f(-.082,1.918,t,.014,.132,n,r),f(-.091,1.857,t,.019,.014,n,`#526c6c`),f(-.012,1.995,x[e]-.009,.158,.012,.015,`#afbab0`),f(-.09,1.92,x[e]-.009,.013,.14,.015,`#8b9994`)}f(1.98,1.983,1.9,4,.018,.149,`#86968e`),f(1.98,1.922,1.966,4,.13,.016,`#7c8d89`),f(-.104,1.753,1.813,.12,.087,.158,h),f(-.149,1.664,1.813,.171,.098,.218,`#6c8782`),f(-.23,1.72,1.813,.013,.055,.219,`#a6aca0`),b([[-.16,1.64,1.813],[-.16,1.55,1.813],[-.125,1.48,1.875],[-.125,-.42,1.875]],.067,`#708680`);for(let e of[1.45,.8,.14])f(-.059,e,1.875,.097,.025,.029,m),t.tank(8.625,u+e,-6.125,.044,.035,`#97a6a0`,r);b([[.34,1.98,-1.51],[.15,1.84,-1.54],[-.095,1.81,-1.53],[-.115,1.65,-1.48],[-.105,1.59,-1.41],[-.084,1.68,-1.35],[.035,1.76,-1.34]],.015,h);let S=d(9.34,7.91,-9.48),C=d(-.71,.4,.57).normalize(),w=d(C.z,0,-C.x).normalize(),T=C.clone().cross(w).normalize(),E=.96,D=.58,O=(e,t)=>S.clone().addScaledVector(w,e).addScaledVector(T,t).addScaledVector(C,(e*e+t*t)/(4*D)),k=`#99a9a1`,A=`#637a78`,j=d(9.43,7.62,-9.5);t.box(9.43,6.83,-9.5,.71,.15,.57,`#797e75`,s),t.tank(9.43,7.13,-9.5,.101,.57,A,r);for(let e of[-1,1])t.beam(d(9.43,6.92,-9.5+e*.22),j,.066,A),t.beam(j,O(e*.55,-.32),.055,A);let M=(e,t)=>O(e*Math.cos(t),e*Math.sin(t));for(let e of[.36,.67,E])for(let n=0;n<36;n++)t.beam(M(e,n*2*Math.PI/36),M(e,(n+1)*2*Math.PI/36),e===E?.04:.019,e===E?`#ccd1bb`:k);for(let e=0;e<12;e++){let n=e*Math.PI/6;for(let e=0;e<4;e++)t.beam(M(E*e/4,n),M(E*(e+1)/4,n),.021,k)}for(let e=-8;e<=8;e++){let n=e*.103,r=Math.sqrt(E*E-n*n);for(let e=0;e<6;e++){let i=-r+2*r*e/6,a=-r+2*r*(e+1)/6;t.beam(O(n,i),O(n,a),.009,`#96a6a0`),t.beam(O(i,n),O(a,n),.009,`#879b99`)}}let N=S.clone().addScaledVector(C,D);for(let e of[.35,2.54,4.62])t.beam(M(E*.82,e),N,.022,A);t.beam(N.clone().addScaledVector(C,-.045),N.clone().addScaledVector(C,.118),.095,p),t.box(9.52,7.01,-9.46,.22,.34,.21,m),t.beam(d(9.5,7.18,-9.46),d(9.39,7.59,-9.44),.025,h),t.tank(9.12,6.99,-9.71,.048,.12,`#cd6449`,c)}var Sd=0,$=1,Cd=2,wd=3,Td=4,Ed=5,Dd=6,Od=7,kd=8,Ad=9,jd=10,Md=`#506a75`,Nd=`#203743`,Pd=`#80959a`,Fd=[[1.22,2.38,8.56],[1.05,2.44,10.86],[.8,2.49,13.22],[.63,2.54,15.39]];function Id(e,t){let n=new Ot({uniforms:{paving:{value:t?.concrete_floor_worn_001.map??null},ironSurface:{value:t?.metal_plate_02.roughnessMap??null},wallScan:{value:t?.grey_plaster_02??null},cedarScan:{value:t?.wood_table_worn??null},oldPaint:{value:t?.rusty_painted_metal.map??null},cityTime:e,cabZ:{value:-30},cityLight:{value:null},signLookup:{value:null},signLight:{value:null}},vertexShader:`
      attribute float finish, lightIndex;
      uniform highp sampler2D cityLight,signLookup;
      varying vec3 signUV;
      varying vec4 incident;
      varying vec3 world, normalW, tint, local;
      varying float surface;
      void main(){
        mat4 frame=modelMatrix*instanceMatrix;
        world=(frame*vec4(position,1.)).xyz;
        normalW=normalize(mat3(frame)*(normal/vec3(
          dot(frame[0].xyz,frame[0].xyz), dot(frame[1].xyz,frame[1].xyz), dot(frame[2].xyz,frame[2].xyz))));
        vec3 a=abs(normal);
        int axis=a.x>=a.y&&a.x>=a.z?0:(a.y>=a.z?1:2);
        int face=axis*2+(normal[axis]>0.?1:0);
        float u=axis==0?position.z:position.x, v=axis==1?position.z:position.y;
        int corner=(u>0.?1:0)+(v>0.?2:0);
        int entry=int(lightIndex)*6+face;
        ivec2 key=ivec2(entry%${hd},entry/${hd});
        vec2 rg=texelFetch(signLookup,key,0).rg;
        signUV=vec3(vec2(u,v)+.5,round(rg.x*255.)+256.*round(rg.y*255.));
        int texel=int(lightIndex)*24+face*4+corner;
        incident=texelFetch(cityLight,ivec2(texel%1024,texel/1024),0);
        local=position; tint=instanceColor; surface=finish;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,fragmentShader:`
      uniform float cityTime, cabZ;uniform sampler2D paving,ironSurface,oldPaint,wallScan,cedarScan;
      varying vec3 signUV; uniform highp sampler2D signLight;
      varying vec4 incident;
      varying vec3 world,normalW,tint,local;
      varying float surface;
      float hash(vec2 p){return fract(sin(dot(p,vec2(31.17,77.53)))*4375.83);}
      float noise(vec2 p){vec2 k=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(k),hash(k+vec2(1,0)),f.x),mix(hash(k+vec2(0,1)),hash(k+1.),f.x),f.y);}
      void main(){
        vec3 n=normalize(normalW), eye=normalize(cameraPosition-world);
        float height=smoothstep(-4.,10.,world.y), sky=.33+.23*n.y+.11*n.z-.065*n.x;
        float across=world.x*abs(n.z)+world.z*abs(n.x);
        float stains=noise(vec2(across*5.7,world.y*.49));
        float broad=noise(vec2(across*.78,world.y*.38));
        float wet=pow(1.-max(0.,dot(eye,n)),3.);
        vec3 cold=vec3(.44,.79,1.0);
        vec3 bounced=4.*incident.rgb*incident.rgb;
        float openSky=.32+.68*incident.a;
        vec3 light=tint*(sky*openSky*(.78+.36*height)*(.57+.35*broad+.19*stains)+bounced);
        if(surface>.5) light+=(cold*(.008+.051*wet)*openSky+.13*bounced*wet)*(.63+.37*stains);
        if(surface>1.5) {
          vec3 refl=reflect(-eye,n);
          // A reflected skyline breaks the field of dark glass between lit offices.
          float bearing=atan(refl.x,refl.z)*7.2;
          float crown=-.19+.52*hash(vec2(floor(bearing),.81));
          float skyBand=smoothstep(crown-.025,crown+.03,refl.y);
          float reflection=(.023+.116*wet)*skyBand*(.81+.19*stains);
          light=tint*(.77+.17*broad)+cold*reflection;
        }
        if(surface>4.5&&surface<5.5) {
          // A recessed room's painted walls receive the ceiling light. Its
          // gradient falls into the jambs and behind furniture at floor level.
          float u=abs(n.x)>.5?local.z:local.x;
          float ceiling=.25+.57*pow(clamp(local.y+.55,0.,1.),1.9);
          float lampPool=exp(-6.*abs(u-.15))*smoothstep(-.52,.39,local.y);
          light=tint*(ceiling+.45*lampPool)*(.72+.28*broad)+.12*bounced;
        } else if(surface>2.5&&surface<4.5) light=tint;
        if(surface>3.5&&surface<4.5) light*=.16+1.8*smoothstep(.60,.94,sin(cityTime*2.6+world.x*.16));
        if(surface>5.5&&surface<6.5){
          vec3 sheen=reflect(-eye,normalize(n+.014*vec3(stains-.5,0.,broad-.5)));
          vec3 lane=tint*(.14+.37*openSky+bounced);
          ${Fd.map(([e,t,n])=>`{
            vec3 delta=vec3(${e},${t},${n})-world;
            float t=max(0.,dot(delta,sheen));vec3 miss=delta-sheen*t;
            float spread=.106+.039*t;
            lane+=vec3(1.56,.57,.25)*exp(-dot(miss,miss)/(spread*spread))*(.45+1.05*wet)/(.65+.021*t*t);
          }`).join(``)}
          light=lane+cold*wet*.075*openSky;
        }
        if(surface>6.5&&surface<8.5){
          vec2 metres=vec2(across,world.y);
          vec3 key=normalize(vec3(-.43,.79,-.42));
          float spec=pow(max(dot(normalize(eye+key),n),0.),22.);
          if(surface<7.5){
            // Rounded, glazed Showa-era facing tiles. Filter the mortar at
            // distance so the tiny joints disappear without moiré.
            vec2 tile=metres/vec2(.195,.071);
            tile.x+=.5*mod(floor(tile.y),2.);
            vec2 edge=min(fract(tile),1.-fract(tile)), footprint=max(fwidth(tile),vec2(.002));
            vec2 body=smoothstep(vec2(.021)-.38*footprint,vec2(.041)+.38*footprint,edge);
            float face=mix(body.x*body.y,.90,smoothstep(.30,.94,max(footprint.x,footprint.y)));
            float glaze=.76+.34*hash(floor(tile));
            vec3 mortar=vec3(.065,.076,.071);
            light=(sky*openSky+bounced)*mix(mortar,tint*glaze,face)*(.81+.22*broad);
            light+=face*(cold*(.025*wet+.22*spec)*openSky+.13*bounced*wet);
          } else {
            float grain=noise(metres*vec2(97.,4.2));
            light=tint*(.60+.38*grain+.14*broad)*(sky*openSky+bounced);
            light+=cold*(.018*wet+.046*spec)*openSky;
          }
        }
        if(surface>8.5 && surface<9.5){
          // Folded washi over a bulb. The radial variation uses the real
          // cylinder normal, and its bamboo ribs and caps are separate geometry.
          float falloff=.68+.32*(1.-pow(min(1.,abs(local.y)*2.),2.));
          light=tint*falloff*(.88+.12*stains)+.05*bounced;
        }
        if(surface>9.5){
          // Vertical reeds in the old steel sash blur the strip light behind it.
          float phase=6.28318*across/.026;
          float ripple=cos(phase)*exp(-.22*fwidth(phase)*fwidth(phase));
          float offset=local.x*abs(n.z)+local.z*abs(n.x);
          float strip=.29+.53*exp(-5.*abs(local.y-.32))+.18*exp(-3.*abs(offset+.20));
          vec3 glassNormal=normalize(n+.17*ripple*vec3(abs(n.z),0.,abs(n.x)));
          float reflection=pow(1.-clamp(dot(glassNormal,eye),0.,1.),3.);
          light=tint*strip*(.90+.11*stains+.055*ripple)+(.019+.095*reflection)*cold*openSky+.09*bounced;
        }
        if(signUV.z>.5){
          float id=floor(signUV.z-.5);
          vec2 base=vec2(mod(id,64.),floor(id/64.))*12.;
          vec2 pos=base+.5+clamp(signUV.xy,0.,1.)*11.;
          vec3 incoming=texture(signLight,pos/vec2(textureSize(signLight,0))).rgb;
          vec3 flux=8.*incoming*incoming;
          light+=flux*tint*(.79+.26*stains);
          if(surface>.5 && surface<2.5 || surface>6.5 && surface<7.5)
            light+=flux*(.018+.19*wet)*(.66+.34*broad);
        }
        if(surface<2.5 || surface>5.5 && surface<8.5){
          // Headlamps rake the wet concourse as the train draws level. The
          // softer band behind them follows the illuminated carriage windows.
          float ahead=world.z-cabZ;
          vec2 off=world.xy-vec2(4.5,${2.33+qa});
          float beamWidth=clamp(.28*max(ahead,0.),.42,3.);
          float head=exp(-dot(off,off)/(beamWidth*beamWidth))*smoothstep(.15,2.,ahead)/(1.+.05*ahead*ahead);
          float facing=max(0.,dot(n,normalize(vec3(-off,-ahead)+vec3(.0001))));
          float cars=smoothstep(-29.,-27.,ahead)*(1.-smoothstep(-2.,-.6,ahead));
          float panes=.69+.31*cos(ahead*2.285);
          float windows=cars*panes*exp(-.38*abs(off.x)-.91*abs(off.y-.35))*max(0.,-sign(off.x)*n.x);
          light+=tint*(vec3(3.2,2.9,1.94)*head*facing+vec3(.65,.46,.28)*windows);
        }
        if(world.x>5.30 && world.x<9.2 && abs(world.z+8.05)<3.95 && world.y<3.93 && (surface<2.5 || surface>5.5)){
          // Integrate the three under-eave lamps against brick, floor and
          // counters. For glossy finishes the reflected ray can hit a diffuser.
          vec3 reflection=reflect(-eye,normalize(n+.017*vec3(stains-.5,0.,broad-.5)));
          for(int bulb=0;bulb<3;bulb++){
            vec3 d=vec3(7.03,3.564,-9.11+.91*float(bulb))-world;
            d.z-=clamp(d.z,-.325,.325);
            float dist=length(d), facing=max(0.,dot(n,d/max(dist,.01)));
            float under=smoothstep(-.06,.22,d.y);
            vec3 energy=vec3(1.85,.91,.32)*under/(1.+2.7*dist*dist);
            light+=tint*energy*facing;
            float along=max(0.,dot(d,reflection));vec3 miss=d-reflection*along;
            float sheen=exp(-dot(miss,miss)/(.020+.012*dist*dist));
            light+=energy*sheen*(surface<.5?.13:.63)*(.75+.25*stains);
          }
        }
        if(world.x>7.12 && world.x<15.18 && abs(world.z+4.81)<1.29 && world.y<3.13 && (surface<2.5 || surface>4.5 && surface<8.5)){
          // The paper lamps send light down and sideways into the narrow
          // alley. A shallow water film reflects their elongated silhouettes.
          vec2 pavingUV=world.xz*vec2(.78,1.23);
          float pool=smoothstep(.26,.62,noise(pavingUV)+.20*noise(pavingUV*8.3));
          vec2 ripples=vec2(noise(world.xz*19.+cityTime*.42),noise(world.zx*9.-cityTime*.24))-.5;
          vec3 r=reflect(-eye,normalize(n+vec3(ripples.x,0.,ripples.y)*mix(.036,.012,pool)));
          for(int lampID=0;lampID<4;lampID++){
            vec3 toLamp=vec3(7.65+1.98*float(lampID),2.92,-4.71+.05*float(lampID))-world;
            float d=length(toLamp);float facing=max(0.,dot(n,toLamp/max(d,.01)));
            vec3 warm=mod(float(lampID),2.)<.5?vec3(2.42,.68,.29):vec3(2.35,1.21,.56);
            light+=warm*tint*facing/(.75+d*d);
            float along=max(.001,dot(toLamp,r));vec3 miss=toLamp-r*along;
            float shape=length(miss/vec3(.18,.26,.18));
            float reflection=exp(-shape*shape/(1.+.19*d*d));
            light+=warm*reflection*pool*(.31+.65*wet)/(1.+.052*d*d);
          }
        }
        // Metre-scale photographic microstructure follows each face in its
        // own plane. Preserve the backed-light and mortar response underneath.
        vec3 axis=abs(n);
        vec2 metres=axis.y>max(axis.x,axis.z)?world.xz:(axis.x>axis.z?world.zy:world.xy);
        // A metre of plaster and a 55 cm board sample retain their measured relief.
        if(surface<.5 && axis.y<.48 || surface>7.5 && surface<8.5){
          vec4 scan=surface>7.5 ? texture2D(cedarScan,metres.yx/vec2(.55,.55)) : texture2D(wallScan,metres);
          vec2 slope=scan.rg*2.-1.;
          light*=clamp(.63+.74*scan.a+.23*dot(slope,vec2(-.45,.86)),.58,1.31);
          light+=cold*openSky*wet*(1.-scan.b)*.051;
        }
        if(surface<.5 || surface>5.5 && surface<8.5){
          vec3 mineral=texture2D(paving,metres*.81).rgb;
          float grain=clamp(dot(mineral,vec3(.21,.72,.07))*4.7,.28,1.85);
          light*=mix(1.,grain,surface>7.5?.19:(surface>6.5?.38:.64));
          if(surface<6.5){
            float damp=noise(metres*vec2(.82,1.49));
            light*=.84+.18*smoothstep(.25,.68,damp);
          }
        }else if(surface>.5&&surface<1.5){
          vec4 orm=texture2D(ironSurface,metres*.98);
          vec3 oxidized=texture2D(oldPaint,metres*.61).rgb;
          float seam=1.-smoothstep(.0,.055,.5-max(abs(local.x)*abs(n.z)+abs(local.z)*abs(n.x),abs(local.y)));
          float scuff=clamp((.64-orm.g)*1.6,0.,.68);
          light*=.8+.3*orm.r+.15*scuff;
          light+=seam*scuff*oxidized*.084;
        }
        // Runoff starts below the projecting sills of the narrow station
        // frontages. The open glass bays and illuminated signs stay clear.
        if(world.x>6.5 && world.x<15.6 && world.z>-10.4 && world.z<-3.2 && abs(n.y)<.2 &&
           (surface<1.5 || (surface>6.5 && surface<8.5))){
          float course=mod(world.y-1.46,1.43);
          float fall=1.43-course;
          float trail=noise(vec2(metres.x*15.3,world.y*.62))*.65+noise(vec2(metres.x*69.,world.y*2.1))*.35;
          float below=exp(-3.8*fall)*smoothstep(.39,.73,trail);
          float base=exp(-7.*abs(world.y-1.51))*(.45+.55*stains);
          light*=1.-.36*below-.23*base;
        }
        float range=length(world-cameraPosition);
        float haze=1.-exp(-.00068*range*range);
        vec3 air=mix(vec3(.038,.088,.111),vec3(.072,.17,.215),height);
        light=mix(light,air,haze*.87);
        light+=vec3(.012,.029,.043)*smoothstep(14.,37.,range)*height;
        gl_FragColor=vec4(light,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});return t&&(v(n,t.grey_plaster_02,{metres:1,finishes:[0]}),v(n,t.wood_table_worn,{metres:.55,finishes:[8]}),v(n,t.concrete_floor_worn_001.map,{metres:1/.81,finishes:[0,6,7,8]}),v(n,t.metal_plate_02.roughnessMap,{metres:1/.98,finishes:[1]}),v(n,t.rusty_painted_metal.map,{metres:1/.61,finishes:[1]})),n}var Ld=class{constructor(e,t,n,r){this.parent=e,this.material=t,this.geometries=n,this.name=r,this.groups=[[],[]],this.object=new Ne}piece(e,t,n,r,i,a,o,s,c,l=1){this.object.position.set(t,n,r),this.object.scale.set(i,a,o),this.object.updateMatrix(),this.groups[e].push([this.object.matrix.clone(),new J(s).multiplyScalar(l),c]),this.object.quaternion.identity()}box(e,t,n,r,i,a,o,s=Sd,c=1){this.piece(0,e,t,n,r,i,a,o,s,c)}tank(e,t,n,r,i,a,o=$){this.piece(1,e,t,n,r,i,r,a,o)}beam(e,t,n,r,i=$){let a=t.clone().sub(e),o=e.clone().add(t).multiplyScalar(.5);this.object.quaternion.setFromUnitVectors(d(0,1,0),a.clone().normalize()),this.piece(0,o.x,o.y,o.z,n,a.length(),n,r,i)}finish(){this.groups.forEach((e,t)=>{for(let n=0;n<e.length;n+=384){let r=e.slice(n,n+384),i=this.geometries[t].clone();i.setAttribute(`finish`,new ve(Float32Array.from(r,e=>e[2]),1));let a=new I(i,this.material,r.length);r.forEach(([e,t],n)=>{a.setMatrixAt(n,e),a.setColorAt(n,t)}),a.computeBoundingSphere(),a.name=this.name,this.parent.add(a)}})}};function Rd(e,t,n,r,i,a,o){let s=Math.min(i,a)*.135,c=t+i*.19,l=r+a*.15;for(let t of[-.61,.61])for(let r of[-.61,.61])e.box(c+t*s,n+.19,l+r*s,.064,.4,.064,Nd,$);e.tank(c,n+.39+s*.71,l,s,s*1.42,`#789296`);for(let t of[0,.48,1])e.tank(c,n+.39+s*1.42*t,l,s*1.035,.036,Pd);e.tank(c,n+.42+s*1.42,l,s*.27,.056,Nd);let u=t-i*.23,d=r-a*.16;e.box(u,n+.25,d,i*.31,.48,a*.31,`#6a8288`,$);for(let t=0;t<8;t++)e.box(u,n+.09+t*.046,d-a*.157,i*.245,.016,.018,Nd);if(o()>.42){let t=.66+o()*.8;e.tank(u+.15,n+.49+t*.5,d,.075,t,Md),e.tank(u+.15,n+.49+t,d,.14,.05,Pd)}}var zd=[`#b9e2de`,`#e2bd91`,`#67c1d2`,`#ead5b0`,`#94afb5`];function Bd(e,t,n,r){let{x:i,z:a,w:o,d:s,floors:c,pitch:l,base:u,near:d,style:f}=n,p=r===0,m=p?o:s,h=p?a<0?1:-1:i<0?1:-1,g=Math.max(2,Math.round(m/(d?1.02:1.29))),_=m/g,v=i===12.6&&a===10.1,y=i===10.8&&a===-8,b=!1;function x(t,n,r,c,l,u,d,f,m){b||(p?e.box(i+t,n,a+h*(s/2+r),c,l,u,d,f,m):e.box(i+h*(o/2+r),n,a+t,u,l,c,d,f,m))}for(let e=0;e<c;e++){b=v&&e>=3||y&&!p&&e===c-1;let n=u+e*l,r=t()>.57,o=zd[Math.floor(t()*zd.length)];(f!==2||e%3==0)&&x(0,n+.055,.033,m+.052,.105,.11,e%3==0?Md:Nd,$);let s=d&&f===1&&e%3!=0;s&&(x(0,n+.14,.17,m+.08,.1,.39,Md,$),x(0,n+.45,.325,m,.1,.05,Nd,$),x(0,n+.54,.33,m,.028,.045,Pd,$));for(let u=0;u<g;u++){let h=-m*.5+(u+.5)*_,g=t()<(r?.73:.19),v=_*(f===2?.78:.67),y=l*(f===0?.67:.62),b=n+l*.55,S=g?t()>.84?zd[Math.floor(t()*zd.length)]:o:`#2d4754`;if(d){let r=b-y/2,o=b+y/2,d=i===11.6&&a===4.9,m=d?`#8f9690`:f===1?`#84726b`:Md,C=d||f===1?Od:Sd;x(h,n+(r-n)/2,-.045,_,r-n,.13,m,C),x(h,(o+n+l)/2,-.045,_,n+l-o,.13,m,C);for(let e of[-1,1]){let t=(_-v)/2;x(h+e*(v+t)/2,b,-.047,t,y+.008,.135,m,C),x(h+e*(v*.5+.011),b,-.342,.04,y,.69,Nd,$)}if(x(h,r,-.345,v+.045,.045,.71,`#687674`,$),x(h,o,-.345,v+.045,.058,.71,`#8a9a94`,$),x(h,b,-.705,v+.08,y+.08,.06,S,Ed,g?.76+t()*.86:.34),x(h-.09*v,b,.008,.026,y,.048,`#3c535b`,$),g&&(x(h,o-.07,-.27,v*.6,.024,.055,S,wd,1.62),(u+e)%3==0?(x(h+v*.06,r+y*.26,-.4,v*.73,.041,.29,`#605853`),x(h+v*.16,r+y*.42,-.39,v*.24,y*.21,.045,`#263e46`,$)):(u+2*e)%3==1&&x(h+v*.28,b,-.52,v*.19,y*.78,.25,`#677477`,$)),i===-1.7&&p&&e>=4){let t=e===c-1,n=(e+u)%3==1,i=n?`#d7b18c`:`#8babad`,a=n?.68:t?.32:.18,s=r+.72*y;for(let e of[-1,1]){let t=h+e*v*.246;x(t,(r+s)/2,-.213,.472*v,.69*y,.021,i,jd,a),x(t,(o+s)/2,-.26,.47*v,.24*y,.021,i,jd,.43*a)}x(h,s,-.172,v,.029,.049,`#57645e`,$),x(h,b,-.187,.024,y,.041,`#68736c`,$),x(h+.06,r+.14,-.159,.077,.022,.023,`#a69775`,$)}if(d&&e>=3&&e<=5&&!p){let t=(u+e)%4!=1,n=e===4&&u<2?`#eec8a1`:`#a5957b`;if(t){x(h,b,-.255,v*.96,y*.86,.029,n,Ed,g?1.06:.46);for(let e=0;e<5;e++)x(h+(e-2)*v*.19,b,-.222,.016,y*.88,.026,`#776155`,kd);for(let e of[-.29,.07,.37])x(h,b+e*y,-.226,v*.98,.021,.025,`#745949`,kd)}else x(h,b-y*.175,-.45,v*.88,.032,.33,`#c3ab7b`,kd),x(h+v*.25,b-y*.09,-.47,.107,.153,.107,`#ffe1a9`,Ad,1.4);x(h,r+.057,.047,v+.053,.084,.145,`#74533e`,kd)}if(g&&t()>.54){let e=y*(.15+t()*.42);x(h,b+y/2-e/2,.079,v,e,.02,`#778485`,$)}if(s&&u%2==0&&x(h,n+.34,.325,.034,.4,.042,Md,$),f===0&&!g&&(u+2*e)%7==0){x(h,b-y*.62,.13,v*.62,.19,.22,`#83928b`,$);for(let e=0;e<3;e++)x(h,b-y*.62-.052+e*.047,.247,v*.49,.015,.015,Nd)}}else x(h,b,.022,v+.075,y+.074,.073,Nd,$),x(h,b,.061,v,y,.016,S,Ed,g?.64+t()*.84:.24)}}if(b=!1,f===2&&!v)for(let e=0;e<=g;e++)x(-m/2+e*_,u+c*l/2,.095,.046,c*l,.18,Md,$)}function Vd(e,t,n,r,i,a,o,s,c){let l=-4.75,u=c?1.64:1.92,d=Math.max(2,Math.floor((o-l)/u)),f=l+u*d,p=[`#566872`,`#596b70`,`#526671`][s];if(c){let t=f;n===12.6&&r===10.1&&(t=l+3*u),n===10.8&&r===-8&&(t-=u),e.box(n,(l+t)/2,r,i-1.54,t-l,a-1.54,p);let o=n<0?-1:1,s=r<0?-1:1;e.box(n+o*(i/2-.06),(l+f)/2,r,.12,f-l,a,p),e.box(n,(l+f)/2,r+s*(a/2-.06),i,f-l,.12,p);for(let t=0;t<=d;t++)e.box(n,l+u*t,r,i,.105,a,Md)}else e.box(n,(l+f)*.5,r,i,f-l,a,p);for(let o of[0,1])Bd(e,t,{x:n,z:r,w:i,d:a,floors:d,pitch:u,base:l,near:c,style:s},o);e.box(n,f+.044,r,i+.14,.11,a+.14,Pd,$);for(let t of[-1,1])e.box(n,f+.18,r+t*a/2,i+.06,.31,.065,Md),e.box(n+t*i/2,f+.18,r,.065,.31,a,Md);if((c||t()>.35)&&Rd(e,n,f+.115,r,i,a,t),s===2){let t=i*.65,o=a*.64;e.box(n,f+.54,r,t,1.02,o,Md,$);for(let i of[-1,1])e.box(n,f+.95,r+i*o*.5,t,.12,.055,`#83c3ce`,Cd,.82),e.box(n+i*t*.5,f+.95,r,.055,.12,o,`#83c3ce`,Cd,.82);e.tank(n,f+1.75,r,.043,1.42,Md),e.tank(n,f+2.49,r,.051,.078,`#ff6344`,Td)}}function Hd(e,t,n,r,i){let a=[[0,.145],[.23,.099],[.43,.068],[.57,.051],[.72,.028],[.86,.015]];for(let o=0;o<a.length-1;o++){let[s,c]=a[o],[l,u]=a[o+1],f=(e,a)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([o,s])=>d(t+o*a*i,r+e*i,n+s*a*i)),p=f(s,c),m=f(l,u),h=o%2?`#a6a9a0`:`#ad5746`;for(let t=0;t<4;t++){let n=(t+1)%4;e.beam(p[t],m[t],i*(.0105-o*.0012),h),e.beam(p[t],p[n],i*.006,h),e.beam(p[t],m[n],i*.0038,h),e.beam(p[n],m[t],i*.0038,h)}}for(let[a,o]of[[.43,.202],[.72,.115]])e.box(t,r+i*a,n,i*o,.22,i*o,Md,$),e.box(t,r+i*a+.135,n,i*o*.88,.055,i*o*.88,`#f1b498`,wd,.92);e.tank(t,r+i*.918,n,i*.005,i*.162,Pd),e.tank(t,r+i,n,i*.009,.092,`#ff6344`,Td)}function Ud(e,t,n,r,i,a,o,s,l,u=1){let d=[...o].length,f=.46*u,p=(d*.38+.26)*u,m=typeof document>`u`?null:c(192,128*d,(e,t,n)=>{e.fillStyle=s,e.fillRect(0,0,t,n),e.strokeStyle=l,e.lineWidth=3,e.strokeRect(10,10,t-20,n-20),e.font=`700 115px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif`,e.textAlign=`center`,e.textBaseline=`middle`,e.fillStyle=l,[...o].forEach((r,i)=>e.fillText(r,t/2,20+(n-40)*(i+.5)/d,142))}),h=new Re({map:m,color:new J(1.46,1.46,1.46)}),g=new Z(new _e(f,p),h),_=Math.sin(a),v=Math.cos(a);g.rotation.y=a,g.position.set(n+_*.065,r,i+v*.065),g.name=o,g.userData.lightColor=new J(s).lerp(new J(l),.36).multiplyScalar(2.6),g.userData.returnColor=new J(s).lerp(new J(l),.31),e.add(g);let y=(e,a,o,s,c,l,u,d,f=1)=>{t.box(n+v*e+_*o,r+a,i-_*e+v*o,Math.abs(v)*s+Math.abs(_)*l,c,Math.abs(_)*s+Math.abs(v)*l,u,d,f)};if(o===`銭湯`)for(let e of[-1,1])y(e*f*.45,0,-.253,.042,p+.26,.063,`#75837e`,$);else y(0,0,-.253,f+.41,p+.27,.067,`#747f75`,Od);y(0,p*.5+.15,-.224,f+.46,.024,.114,Pd,$),y(0,-p*.5-.14,-.224,f+.46,.016,.098,Md,$);for(let e of[-1,1]){y(e*(f*.5-.003),0,-.082,.012,p-.024,.056,l,Ad,1.05),y(0,e*p*.5,-.082,f-.006,.012,.056,l,Ad,1.05);for(let t of[-.39*p,.39*p])y(e*(f*.5+.14),t,-.212,.028,.029,.018,Pd,$)}t.box(n,r,i,Math.abs(v)*f+Math.abs(_)*.12,p+.045,Math.abs(_)*f+Math.abs(v)*.12,Nd,$);for(let e of[-p*.32,p*.32])t.box(n-_*.22,r+e,i-v*.22,Math.abs(_)*.44+.035,.048,Math.abs(v)*.44+.035,Md,$)}function Wd(e){let t=7.54;for(let[n,r]of[[-3.45,-.14],[1.85,3.54]]){let i=r-n,a=(r+n)/2;e.box(a,1.76,8.41,i,3.42,.14,Nd,$);for(let t of[n+.04,r-.04])e.box(t,1.77,7.97,.082,3.42,.94,Md,$),e.box(t,1.77,7.493,.077,3.5,.133,Pd,$);e.box(a,3.49,7.93,i+.14,.105,1.2,Md,$);for(let r=0;r<3;r++){let o=.52+r*.99;e.box(a,o,7.9,i,.09,.94,Md,$),e.box(a,o+.15,t,i,.27,.064,`#426169`,$),e.box(a,o+.89,t,i,.16,.076,`#49616a`,$);for(let t=0;t<Math.round(i/.83);t++){let i=n+.418+t*.83,a=(t+3*r+(n>0?2:0))%5,s=a===2,c=s?`#a5906e`:a%2?`#527a83`:`#8ca9a3`;if(e.box(i,o+.555,8.28,.755,.64,.05,c,Ed,s?.48:a===0?1.38:.55),e.box(i-.4,o+.55,7.87,.06,.67,.81,`#384f53`,$),e.box(i,o+.555,7.532,.025,.58,.058,`#283d44`,$),e.box(i,o+.32,7.526,.792,.026,.066,Md,$),a===0||s)e.box(i,o+.81,7.86,.46,.02,.04,s?`#f5be8e`:`#d0eae4`,wd,1.75),e.box(i+.12,o+.38,7.92,.39,.035,.22,Nd,$),e.box(i+.16,o+.48,7.99,.18,.15,.039,`#354348`,$);else if(a===3)for(let t=0;t<6;t++)e.box(i,o+.77-t*.04,7.62,.72,.021,.052,`#687d7f`,$);if((t+2*r)%4==1){e.box(i+.2,o+.15,7.446,.34,.172,.19,`#6f8281`,$);for(let t=0;t<5;t++)e.box(i+.2,o+.089+t*.027,7.343,.27,.009,.015,Nd,$)}}}for(let t=0;t<3;t++){let r=n+.14+t*.064;e.tank(r,1.87,7.411,.026,3.63,`#657c7d`);for(let t=0;t<4;t++)e.tank(r,.35+t*.84,7.411,.034,.04,Pd)}}e.box(.83,.74,7.79,1.66,.064,.24,Md,$);for(let t=0;t<4;t++)e.box(.83,.781,7.694+t*.058,1.68,.042,.026,Nd,$)}function Gd(e,t,n,r,i,a=!1){let o=e=>d(t-(e.z-n),e.y,n+(e.x-t)),s=a?{box(t,n,r,i,a,s,...c){let l=o(d(t,n,r));e.box(l.x,n,l.z,s,a,i,...c)},beam(t,n,...r){e.beam(o(t),o(n),...r)}}:e,c=.68,l=1.93;for(let e=-3.11,a=0;e+i<=r+.03;e+=i,a++){let r=a%2?-1:1,o=n-r*l/2,u=n+r*l/2;s.box(t,e,o,.8400000000000001,.09,.63,Md,$),s.box(t+.39,e+.6,o,.047,1.16,.58,`#324950`,$),s.box(t+.355,e+1.19,o,.04,.058,.38,`#c7c6a3`,wd,.86);for(let n of[-1,1]){let a=t+n*c/2;s.beam(d(a,e,o),d(a,e+i,u),.063,Nd),s.beam(d(a,e+.57,o),d(a,e+i+.57,u),.037,Pd);for(let t=0;t<=3;t++){let n=t/3;s.box(a,e+i*n+.29,o+r*l*n,.026,.58,.026,Md,$)}}for(let n=1;n<=9;n++)s.box(t,e+i*n/9,o+r*l*n/9,c,.047,.254,`#6f7e7d`,$)}}function Kd(e,t,n,r){e.tank(t,r/2-2.3,n,.27,r+4.6,`#73564f`,Sd);for(let i=-3.4;i<r;i+=.56)e.tank(t,i,n,.276,.025,`#86665b`,Sd);e.tank(t,r,n,.31,.16,`#6c756e`),e.tank(t,r+.088,n,.252,.027,`#1a2528`,Sd);for(let i of[-.11,.11])e.box(t+i,r*.5-.7,n-.31,.022,r+1.4,.022,Md,$);for(let i=0;i<r;i+=.31)e.box(t,i,n-.317,.24,.016,.02,Md,$)}function qd(e,t,n,r,i,a){for(let o of[-1,1]){let s=.64,c=i*.5+.3,l=Math.atan2(s,c);e.object.rotation.x=o*l,e.box(t,a+s/2,n+o*c/2,r+.63,.096,Math.hypot(s,c),`#405563`,$);for(let i=0;i<Math.floor(r/.22)+2;i++){let l=t-r/2-.13+i*.22;e.beam(d(l,a+s+.08,n),d(l,a+.07,n+o*c),.067,`#6c7e82`)}}e.box(t,a+.72,n,r+.67,.12,.12,Md,$)}function Jd(e,t,n,r,i,a){for(let i of[-1,1]){let o=t+i*r*.41;e.beam(d(o,a,n),d(o,a+2.56,n),.019,Nd),e.beam(d(o,a+2.55,n),d(o+.46,a+2.59,n),.044,Md)}e.box(t,a,n,r,.14,i,`#93725b`,$);for(let o of[-1,1])e.box(t,a+.27,n+o*i/2,r,.37,.044,`#9c8170`,$),e.box(t,a+.55,n+o*i/2,r,.032,.034,Pd,$)}function Yd(e){let t=1.67,n=1.054;function r(r,i,a,o,s,c,l,u=$,d=1){e.box(t+r,n+i,8.39+a,o,s,c,l,u,d)}r(0,.77,.04,.63,1.53,.46,`#9a443c`),r(0,.755,-.193,.571,1.456,.02,`#91433b`),r(-.013,1.072,-.21,.5,.654,.024,`#493f39`),r(-.013,1.075,-.224,.464,.605,.015,`#b7cfc4`,wd,1.14);let i=[`#eee6cf`,`#b2573c`,`#99b891`,`#b5cdd5`,`#d29b53`,`#4a7b8d`];for(let a=0;a<3;a++){let o=.828+a*.192;r(-.013,o,-.262,.468,.023,.089,`#c9c9af`),r(-.013,o-.026,-.299,.457,.009,.013,`#c1eadc`,wd,.75);for(let s=0;s<6;s++){let c=-.201+s*.075,l=(a+s)%3==1,u=i[(s+a*2)%i.length];e.tank(t+c,n+o+.064,8.129000000000001,.024,l?.105:.079,u),e.tank(t+c,n+o+.054,8.129000000000001,.0246,.032,`#e9d9ba`),e.tank(t+c,n+o+(l?.122:.108),8.129000000000001,l?.014:.024,.014,`#b2bcb1`),r(c,o-.017,-.299,.021,.009,.008,`#e0c38b`,Cd,1.36)}}r(-.012,1.445,-.211,.502,.124,.032,`#bab7a3`),r(.153,.644,-.222,.19,.105,.026,`#b7b39b`),r(.153,.661,-.237,.129,.018,.01,`#333f40`),r(.149,.599,-.23,.065,.019,.013,`#9ce2be`,wd,.8),r(-.019,.248,-.215,.389,.177,.026,`#494b4b`),r(-.019,.255,-.23,.343,.121,.013,`#313b41`),r(-.019,.326,-.252,.375,.019,.048,`#b6b4a5`);for(let e of[-.229,.229])r(e,.042,0,.102,.077,.28,Nd)}function Xd(e){if(typeof document>`u`)return;let t=c(192,192,(e,t,n)=>{e.fillStyle=`#884931`,e.textAlign=`center`,e.textBaseline=`middle`,e.font=`600 158px "Hiragino Mincho ProN","Yu Mincho",serif`,e.fillText(`ゆ`,t/2,n*.51)}),n=new Re({map:t,transparent:!0,depthWrite:!1,alphaTest:.045}),r=new _e(1,1,20,24),i=r.attributes.position,a=r.attributes.uv;for(let e=0;e<i.count;e++){let t=a.getX(e),n=(a.getY(e)-.5)*.234,r=Math.min(11,Math.floor((n/.36+.5)*12)),o=.0945+.057999999999999996*Math.sin(Math.PI*(r+.5)/12)**.64,s=(t-.5)*1.72;i.setXYZ(e,-Math.sin(s)*o,n,-Math.cos(s)*o)}r.computeVertexNormals(),r.computeBoundingSphere();for(let[t,i,a]of Fd){let o=new Z(r,n);o.position.set(t,i,a),o.name=`Bathhouse lantern lettering`,e.add(o)}let o=c(512,128,(e,t,n)=>{e.fillStyle=`#c8c2a9`,e.fillRect(0,0,t,n),e.fillStyle=`#85412e`,e.fillRect(10,15,8,98),e.textAlign=`center`,e.textBaseline=`middle`,e.font=`700 68px "Hiragino Kaku Gothic ProN",sans-serif`,e.fillStyle=`#453e34`,e.fillText(`神田商店`,t/2,63,t*.86)}),s=new Z(new _e(.48,.112),new Re({map:o,color:`#dfd1b2`}));s.position.set(1.658,2.499,8.1615),s.rotation.y=Math.PI,s.name=`神田商店`,e.add(s)}function Zd(e){let t=7.18,n=17.25,r=e=>.83+.3*Math.sin((e-t)*.39),i=e=>1.04+.018*(e-t);for(let n=0;n<26;n++){let a=t+.39*n,o=r(a),s=i(a);e.box(o,s-.11,a,1.44,.19,.41,`#33484b`,$);for(let t=0;t<4;t++)e.box(o+(t-1.5)*.354,s-.002,a,.346,.033,.381,(n+t)%5==0?`#677778`:`#485b60`,Dd);for(let t of[-1,1])e.box(o+t*.737,s+.044,a,.065,.096,.4,Md,$);if(n%3==0)for(let t of[-1,1]){let c=o+t*.735;if(e.box(c,s+.32,a,.032,.54,.032,`#758b86`,$),n<24){let n=a+1.17,o=r(n)+t*.735;e.beam(d(c,s+.58,a),d(o,i(n)+.58,n),.037,`#8da09b`)}}}for(let[t,[n,a,o]]of Fd.entries()){e.box(n+.27,a+.36,o,.73,.055,.51,`#536969`,$),e.beam(d(n+.56,i(o)+.08,o),d(n+.56,a+.38,o),.055,Md),e.tank(n,a+.23,o,.015,.22,Nd);for(let t=0;t<12;t++){let r=(t+.5)/12,i=.093+.057999999999999996*Math.sin(Math.PI*r)**.64,s=a+(r-.5)*.36;e.piece(1,n,s,o,i,.0302,i,`#ffa16e`,Ad,1.98),e.tank(n,s-.014,o,i+9e-4,.0028,`#985137`,$)}e.piece(1,n,a,o,.08,.24,.08,`#ff9661`,wd,2.32);for(let t of[-.185,.185])e.tank(n,a+t,o,.1,.018,`#4c443b`);let s=r(o)-.71,c=i(o);e.box(s,c+.16,o,.1,.2,.09,Nd,$),e.box(s,c+.19,o-.052,.07,.097,.014,t%2?`#c0dada`:`#88dad7`,wd,1.7)}let a=r(n),o=i(n);e.box(a,o+1.11,18.2,1.72,2.28,.075,`#513831`),e.box(a,o+.015,17.74,1.7,.1,.94,`#5b6160`,Dd);for(let t of[-1,1]){e.box(a+t*.84,o+1.12,17.71,.08,2.24,.93,`#624f42`),e.box(a+t*.56,o+1.05,17.4,.55,2.05,.066,`#5c4f43`,$),e.box(a+t*.57,o+1.18,17.348,.43,1.32,.026,`#ddb285`,Ed,1.11);for(let n=0;n<5;n++)e.box(a+t*.57,o+.64+n*.255,17.32,.44,.023,.025,Nd,$)}e.box(a,o+2.24,17.53,1.97,.13,1.39,`#53656a`,$),e.box(a,o+2.06,17.53,1.22,.045,.092,`#ffd6a2`,wd,2.6);for(let t=0;t<3;t++)e.object.rotation.z=(t-1)*.031,e.box(a+(t-1)*.238,o+1.8,17.335,.225,.52,.027,`#3a5b67`,Sd)}function Qd(e,t,n,r,i=1){let a=r-6.6*i,o=1.64*i,s=1.06*i;e.piece(1,t,(a-4.75)/2,n,o,a+4.75,s,`#52656d`,$);for(let r=0;r<7;r++){let c=a+r*.77*i,l=r<4?1:1-(r-3)*.073;e.piece(1,t,c+.32*i,n,o*l,.64*i,s*l,`#273e48`,$),e.piece(1,t,c-.009*i,n,o*l*1.047,.075*i,s*l*1.047,`#84949a`,$);for(let a=0;a<20;a++){let u=a*Math.PI/10,d=Math.cos(u),f=Math.sin(u),p=t+d*o*l,m=n+f*s*l,h=Math.atan2(-d*s,-f*o);e.object.rotation.y=h;let g=(a+11*r)%7<4;e.box(p,c+.34*i,m,.28*i,.45*i,.025*i,g?r===3?`#dbb69b`:`#8ad4d8`:`#2c4853`,Ed,g?1.09:.42),e.box(p+d*.05,c+.34*i,m+f*.05,.045*i,.75*i,.048*i,`#82959a`,$)}}let c=a+5.4*i;e.piece(1,t,c,n,o*.74,.14*i,s*.74,`#8fc6c9`,wd,1.93),e.piece(1,t,c+.18*i,n,o*.78,.26*i,s*.78,`#607984`,$),e.piece(1,t,c+.5*i,n,o*.38,.5*i,s*.38,`#53697a`,$);for(let r of[-1,1])e.tank(t+r*.19*i,c+.94*i,n,.028*i,1.05*i,Pd),e.tank(t+r*.19*i,c+1.5*i,n,.035*i,.049*i,`#f28860`,Td)}function $d(e){let t=d(21.9,12.23,5.64),n=d(18.85,12.23,8.05),r=n.clone().sub(t).normalize(),i=d(-r.z,0,r.x),a=(e,r,a)=>t.clone().lerp(n,e).addScaledVector(i,a).add(d(0,r,0));for(let t of[0,.95])for(let n of[-.44,0,.44])e.beam(a(0,t,n),a(1,t,n),.17,`#69848b`);for(let t of[-.48,.48]){e.beam(a(0,.27,t),a(1,.27,t),.078,`#748e96`);for(let n=0;n<=9;n++){let r=n/9;e.beam(a(r,0,t),a(r,.94,t),.046,Md),n<9&&n%2==0&&e.beam(a(r,.88,t*.85),a((n+1)/9,.88,t*.85),.047,`#b2e2dd`,wd)}}}function ef(e,t,n){let r=new K;r.name=`Kanda rail district`,e.add(r);let i={value:0},o=Id(i,n),s=f(41103),c=[new Ae,new Nt(1,1,1,12)],l=e=>new Ld(r,o,c,e),u=l(`Railway frontage`);for(let e of[[10.8,-26,4.6,3.5,4.5,1],[12.4,-20.8,4.3,4.8,7.1,0],[12.6,-15.6,5.1,3.05,3.9,1],[10.8,-8,4.1,3.8,6.9,0],[13.4,-2.7,3.7,2.55,3.65,1],[11.6,4.9,4.4,3.25,6.2,0],[12.6,10.1,5.1,4.8,7.3,2],[12.1,17.1,4.1,4.6,6.4,1]])Vd(u,s,...e,!0);xd(u,r,{metal:$,lamp:wd,interior:Ed,cedar:kd,glazedBrick:Od,beacon:Td}),md(u,r,{metal:$,interior:Ed,lamp:wd,beacon:Td,glass:Cd,glazedBrick:Od}),yd(u,r,{metal:$,lamp:wd,interior:Ed,cedar:kd,glazedBrick:Od});let p=_d(u,r,{metal:$,lamp:wd,interior:Ed,glazedBrick:Od,cedar:kd});vd(u,{metal:$,lamp:wd}),od(u,{metal:$,lamp:wd,concrete:Sd,wetTile:Dd});for(let e=0;e<8;e++){let t=7.83+e*.99,n=-4.95+e*.025;if(u.box(t,1.405,n,.979,.135,1.83,`#726e61`,Dd),u.box(t,1.48,n+.68,.95,.015,.1,`#464f4c`,$),e%2==0){u.box(t-.18,2.47,n-.89,.093,2.1,.092,`#735b4b`,kd),u.beam(d(t-.18,3.52,n-.88),d(t-.18,3.27,n+.49),.049,`#708180`);let r=rd[e/2],i=3.52-1.12/1.37*.25;u.box(t-.18,(i+id)/2,n+.24,.011,i-id,.011,`#494b43`,$),u.tank(t-.18,id-r.height*.39,n+.24,.057,.108,`#ffc18a`,wd,r.power)}if(e>=2){let r=e%3!=0;u.box(t,2.22,n-.975,.96,1.53,.1,r?`#a58c63`:`#5f8285`,Ed,r?.94:.69),u.box(t,2.98,n-.74,.99,.068,.55,`#617167`,$);for(let e of[-.44,.44])u.box(t+e,2.19,n-.904,.039,1.56,.054,`#4b5550`,$);u.box(t,1.79,n-.902,.92,.041,.055,`#605d4a`,$)}}u.box(14.97,2.34,-4.76,.07,1.67,1.19,`#d2a06c`,Ed);for(let e=0;e<10;e++)u.box(14.91,2.35,-5.28+e*.113,.039,1.69,.024,`#655443`,kd);u.box(14.9,3.26,-4.77,.27,.035,.52,`#ffd49a`,wd,1.55),Ud(r,u,8.23,3.99,-4.1,-Math.PI/2,`無線横丁`,`#235557`,`#d5ebbe`,.86);let m=l(`Back lane and bathhouse`);Wd(m),Zd(m),Yd(m),Xd(r);for(let e of[[-10.9,12.5,4.2,3.8,7.9,0],[-5.4,14.8,4.4,4,5.2,1],[-1.7,17.2,2.2,3,6.8,0],[2.75,11.8,3.1,3.2,5.1,1],[7.04,14.8,3.9,4,8.7,0],[-15.9,14.8,4.6,3.1,5.8,2]])Vd(m,s,...e,!0);let h=l(`Offices and the radio exchange`);for(let[e,t,n,r,i,a]of[[7.8,-30,3.2,4.1,5.4,0],[18.8,-26.8,4.5,5.9,10,2],[20.4,-19.6,5.1,4.3,13.3,2],[20.6,-11.6,6.1,5.4,10.1,0],[20.7,-4.4,4.6,4.6,15.6,2],[23,3.4,5.4,4.8,10.8,1],[18.9,10,4.1,4.3,12.5,0],[20,21.5,5.2,6.1,11.6,2],[-16,27,5.1,5.5,11.2,2],[-7.1,25.5,5.9,4.5,12.6,2],[.55,27.9,4.2,4.5,11.8,0],[7.6,25.9,4.6,4.3,12.2,2],[4.3,-37.2,4.4,5.1,8.7,2],[-3.6,-34,4.3,4.8,11.2,0]])Vd(h,s,e,t,n,r,i,a,!1);Gd(u,9.02,4.55,5.11,1.64),Gd(u,10.73,-10.32,6.72,1.64,!0),Gd(m,.64,11.89,5.12,1.64),Jd(u,12.55,7.12,2.04,.5,4.9),qd(m,-1.7,17.2,2.2,3,6.83),Kd(m,-.1,14.96,8.08),Kd(u,10.45,3.03,7.12),Vd(h,s,25.2,12.5,4.6,3.8,17.1,2,!1);for(let[e,t,n]of[[0,3.42,2.69],[1,2.38,1.88],[2,1.36,1.05]]){let r=16.37+e*.91;h.box(25.2,r+.44,12.5,t,.89,n,`#425f70`,$);for(let e of[-1,1])h.box(25.2+e*t*.5,r+.73,12.5,.041,.071,n,`#a8d4d1`,wd,1.68),h.box(25.2,r+.73,12.5+e*n*.5,t,.071,.041,`#a8d4d1`,wd,1.68)}h.tank(25.2,20.12,12.5,.05,2.78,Md),h.tank(25.2,21.55,12.5,.071,.12,`#ff855e`,Td),Vd(h,s,11.85,-21.2,2.34,2.2,8.85,2,!1),Qd(h,16.4,-24.5,17.4),Qd(h,4.62,23.5,15.7,.86);let g=(e,t,n)=>{let r=n*Math.PI/4+.041*e;return d(2.15+t*Math.cos(r),e,-40.7+t*Math.sin(r))};h.tank(2.15,6.55,-40.7,1.14,18.2,`#536f79`,Cd);for(let e=0;e<12;e++){let t=6.8+e*.79,n=1.85-e*.054;for(let r=0;r<8;r++){let i=g(t,n,r),a=g(t,n,r+1);h.beam(i,a,.049,`#9eafac`,$),h.beam(i,g(t+.79,n-.054,r),.055,`#abbebc`,$),e%3==r%3&&h.beam(i.clone().lerp(a,.12),i.clone().lerp(a,.72),.031,r%4==1?`#ffc89b`:`#94ece6`,wd),e%2==0&&h.beam(i,g(t+1.58,n-.108,r+1),.058,`#8a9e9f`,$)}}for(let[e,t]of[[12.28,2.18],[15.53,1.76]])h.tank(2.15,e,-40.7,t,.24,`#415b67`,$),h.tank(2.15,e+.16,-40.7,t-.07,.14,`#c7dcd3`,jd),h.tank(2.15,e+.272,-40.7,t+.04,.083,`#90a7a8`,$);for(let e=0;e<4;e++)h.beam(g(15.84,1.13,e*2),d(2.15,19.13,-40.7),.07,`#b6c0b6`,$);h.tank(2.15,19.33,-40.7,.064,1.67,`#aab6b3`,$),h.tank(2.15,20.21,-40.7,.083,.12,`#ff7752`,Td),$d(h),Hd(h,10.3,-24,-2,19.3),Hd(h,-.05,21,-1.85,12.7),Ud(r,u,8.48,5.02,-6.43,-Math.PI/2,`神田無線`,`#8f362b`,`#ffe3ad`,1.36),Ud(r,u,9.18,3.99,5.55,-Math.PI/2,`旅館あおい`,`#214b59`,`#b4ede1`,1.15),Ud(r,m,2.02,4.1,9.98,Math.PI,`電気商会`,`#ab4d31`,`#ffedd0`,1.05),Ud(r,m,-1.52,4.92,15.43,Math.PI,`銭湯`,`#1e4d60`,`#c8f1ef`,1.32),Ud(r,h,17.31,8.32,-23.59,0,`部品センター`,`#384c5b`,`#a9d9dd`,1.3),h.box(0,-4.88,0,88,.22,88,`#3b4b54`,$);for(let e of[[-11,3,4.3,5.2,6.1,1],[-12,-6.9,5.1,5.5,8.7,0],[-19.8,1.4,4.7,4.2,10.7,2],[-21.5,-12.9,5.8,6.2,12.7,2],[-7.2,-18.1,4.4,4.9,8.6,1],[-17,-23,5.2,4.1,9.5,0]])Vd(h,s,...e,!1);for(let e=-32;e<26;e+=2.7)h.box(6.63,-4.746,e,.045,.016,.96,`#a09e86`,Sd);u.finish(),m.finish(),h.finish(),c.forEach(e=>e.dispose());let _=0;for(let e of r.children.filter(e=>e.isInstancedMesh)){let t=Float32Array.from({length:e.count},(e,t)=>_+t);e.geometry.setAttribute(`lightIndex`,new ve(t,1)),_+=e.count}return t&&gd(t,o,_),t&&a(t,`./objects/district-light.bin.gz`,e=>{let t=Math.ceil(_*24/1024);if(e.length!==t*1024*4)throw Error(`District lighting and architecture differ`);let n=new fe(e,1024,t);n.needsUpdate=!0,o.uniforms.cityLight.value=n}),(e,t)=>{i.value=e,p(e),o.uniforms.cabZ.value=t}}function tf(e,t,n,r,i){let a=f(622);t.add(td());let o=$u(e,n),s=i.concrete_floor_worn_001,l=new at({color:`#374f50`,map:s.map,normalMap:s.normalMap,normalScale:new V(.48,.48),roughnessMap:s.roughnessMap,roughness:.83,metalness:.035,clearcoat:.16,clearcoatRoughness:.36});l.userData.landingFinish=!0,e.box(1.28,-.103,2.93,8.95,.18,2.9,l),e.box(3,-.62,-.6,2.7,.35,40,n.floor);let u=new K;u.name=`Kanda track and overhead line`,u.position.y=qa,t.add(u);let p=new m(u);for(let e=-15;e<17;e+=1.07)p.box(3.73,.574,e,.049,.055,1.1,n.steel),p.box(3.73,1.125,e,.052,.071,1.1,n.shadow),p.rod(d(3.73,.585,e-.51),d(3.73,1.108,e+.51),.029,n.iron,4),p.rod(d(3.73,1.108,e-.51),d(3.73,.585,e+.51),.022,n.iron,4),Math.round((e+15)/1.07)%4==0&&p.rod(d(3.73,-.45,e),d(3.73,1.12,e),.036,n.shadow,8);let h=new Y({color:`#536d70`,roughness:.53,metalness:.32,normalMap:n.iron.normalMap,normalScale:new V(.16,.16)});h.userData.landingFinish=!0;let _=h.clone();_.color.set(`#b7c9c8`),_.roughnessMap=n.iron.roughnessMap,_.metalness=.41,_.roughness=.53;let v=-10.6,y=1.2,b={x:2.93,y:2.045,tilt:.46,width:.05,length:.93},x=new Re({color:new J(12.4,18.9,20.8)}),S=h.clone(),C=_.clone();for(let e of[S,C])e.userData={railFinish:!0},e.onBeforeCompile=e=>{e.vertexShader=`varying vec3 guardPoint;
`+e.vertexShader.replace(`#include <project_vertex>`,`#include <project_vertex>
guardPoint=(modelMatrix*vec4(transformed,1.)).xyz;`),e.fragmentShader=`varying vec3 guardPoint;
`+e.fragmentShader.replace(`#include <lights_fragment_end>`,`
        #include <lights_fragment_end>
        float before=floor((guardPoint.z-(${v}))/${y}-.5);
        for(int i=0;i<2;i++){
          float bay=before+float(i);
          if(bay<0. || bay>=8.)continue;
          float centre=${v}+(bay+.5)*${y};
          RectAreaLight strip;
          strip.position=(viewMatrix*vec4(${b.x},${b.y+qa},centre,1.)).xyz;
          strip.halfWidth=mat3(viewMatrix)*vec3(0.,0.,${b.length/2});
          strip.halfHeight=mat3(viewMatrix)*vec3(${b.width*Math.cos(b.tilt)/2},${b.width*Math.sin(b.tilt)/2},0.);
          strip.color=vec3(${x.color.toArray().join(`,`)});
          RE_Direct_RectArea(strip,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
        }`)};let w=8*y,T=-5.8;p.box(3.32,1.16,T,.56,.072,w,n.iron,.006);for(let e of[1.29,1.66,2.11])p.box(3.06,e,T,.047,.036,w,C,.004);for(let e=0;e<=8;e++){let t=v+e*y;if(p.box(3.39,1.1,t,.74,.064,.09,n.iron,.003),p.rod(d(3.73,.64,t),d(3.07,1.1,t),.032,n.iron,4),p.box(3.06,1.65,t,.046,.92,.054,C,.003),e===8)break;let r=t+y/2;for(let e of[-.37,.37])p.box(2.993,2.082,r+e,.16,.027,.034,C,.003);p.box(b.x-.004,b.y+.014,r,.059,.025,b.length+.06,S,.004,[0,0,b.tilt]),p.box(b.x,b.y,r,b.width,.01,b.length,x,.003,[0,0,b.tilt]),p.box(2.904,2.044,r,.008,.027,b.length+.056,C,.002);for(let e of[-1,1]){let t=y/2,n=2.11-1.66;p.box(3.043,1.885,r+e*t/2,.017,Math.hypot(t,n),.041,C,.003,[e*Math.atan2(t,n),0,0])}for(let[e,n]of[[t,2.09],[r,1.66]]){p.box(3.028,n,e,.017,.081,.1,C,.004);for(let t of[-.031,.031])p.rod(d(3.014,n,e+t),d(3.021,n,e+t),.008,S,8)}p.box(3.055,1.273,r,.073,.082,.15,S,.008),p.box(3.016,1.267,r,.007,.028,.083,x,.003),p.box(3.01,1.294,r,.035,.013,.135,C,.002)}for(let[t,r]of[[-5,.43],[1.85,6]]){let i=Math.ceil((r-t)/1.1);for(let a=0;a<=i;a++){let o=t+(r-t)*a/i;e.rod(d(o,.02,4.04),d(o,1.04,4.04),.018,n.shadow,8)}e.rod(d(t,1.045,4.04),d(r,1.045,4.04),.022,n.iron,9),e.rod(d(t,.45,4.04),d(r,.45,4.04),.009,n.iron,6)}for(let e=-20;e<25;e+=6)p.rod(d(5.1,-.6,e),d(5.1,4.3,e),.05,n.iron,12),p.rod(d(5.1,4.22,e),d(3.64,4.08,e),.025,n.iron,8),p.wire([[4.32,4.06,e],[4.32,3.91,e+3],[4.32,4.06,e+6]],.009,n.wire);for(let e of[-17.8,-5.8,6.2,18.2]){for(let t of[2.72,6.22])p.box(t,2.12,e,.105,6.04,.14,n.iron,.009),p.box(t,4.96,e,.25,.17,.27,n.shadow,.012);for(let t of[-.095,.095]){p.rod(d(2.72,5.04,e+t),d(6.22,4.86,e+t),.036,n.iron,6),p.rod(d(2.72,4.48,e+t),d(6.22,4.32,e+t),.025,n.shadow,6);for(let r=0;r<6;r++){let i=2.72+r*3.5/6,a=5.04-.18*r/6,o=a-.55;p.rod(d(i,r%2?o:a,e+t),d(i+3.5/6,r%2?a-.03:o-.03,e+t),.016,n.iron,6)}}p.rod(d(2.76,3.8,e),d(3.48,4.46,e),.038,n.shadow,7);for(let t of[3.98,4.72]){p.wire([[t,4.48,e],[t,4.12,e+3],[t,4,e+6],[t,4.12,e+9],[t,4.48,e+12]],.011,n.iron),p.rod(d(t,3.87,e),d(t,3.87,e+12),.009,n.shadow,8);for(let r=1;r<6;r++){let i=r*2;p.rod(d(t,3.87,e+i),d(t,4+.48*(1-i/6)**2,e+i),.005,n.wire,6)}}}let E=ef(t,r,i);ad(t,i),nd(t,i);for(let t=-5;t<5;t+=.85)t>.42&&t<2.03||(e.box(t,1.08,6.24,.88,.057,.065,n.iron),e.box(t,.51,6.24,.88,.043,.065,n.steel),e.rod(d(t-.42,.52,6.24),d(t+.42,1.08,6.24),.022,n.steel,4),e.rod(d(t+.42,.52,6.25),d(t-.42,1.08,6.25),.017,n.iron,4));for(let t of[-1.18,.42]){e.rod(d(t,-.05,2.47),d(t,3.62,2.47),.065,n.olive,28);for(let r of[.18,1.22,2.48])e.rod(d(t,r,2.47),d(t,r+.054,2.47),.079,n.iron,24)}e.wire([[.42,2.24,2.47],[.42,2.44,2.47],[.47,2.5,2.47],[.62,2.5,2.46],[.7,2.58,2.46]],.065,n.olive,24);for(let t of[.16,1.26,2.25])e.rod(d(.42,t,2.47),d(.42,t+.035,2.47),.077,n.iron,24),e.box(.495,t+.02,2.47,.07,.043,.034,n.iron,.003);e.box(.42,.023,2.47,.205,.033,.185,n.iron,.007);let D=new at({color:`#546462`,roughness:.62,metalness:.69,clearcoat:.38,clearcoatRoughness:.24,normalMap:n.iron.normalMap,normalScale:new V(.18,.18)});D.userData.landingFinish=!0;for(let t of[1.645,1.923]){e.box(-.045,.003,t,1.23,.026,.021,D,.003);for(let r of[-.6,-.2,.2,.5])e.rod(d(r,.015,t),d(r,.019,t),.0055,n.iron,8)}e.box(-.032,-.017,1.783,1.206,.03,.258,n.gasket);for(let t=0;t<38;t++)e.box(-.619+t*.0317,.003,1.783,.0048,.03,.258,D,.0011);for(let t=0;t<5;t++)e.box(-.032,-.001,1.672+t*.055,1.206,.02,.005,D,.001);e.box(.17,.512,3.404,.56,.079,.138,n.iron,.012),e.box(.17,.464,3.4,.474,.012,.074,n.cyan,.003),e.box(.17,.48800000000000004,3.338,.557,.076,.013,n.shadow,.003);for(let t of[-.045,.387])e.box(t,.54,3.46,.034,.043,.165,n.iron,.004);let O=new at({color:`#3b7278`,metalness:.63,roughness:.23,clearcoat:.78,clearcoatRoughness:.18,normalMap:n.iron.normalMap,normalScale:new V(.12,.12)}),k=new Y({color:`#164652`,metalness:.21,roughness:.52,normalMap:n.iron.normalMap,normalScale:new V(.18,.18)});O.userData.landingFinish=k.userData.landingFinish=!0,k.roughnessMap=n.iron.roughnessMap,O.roughnessMap=n.iron.roughnessMap,k.onBeforeCompile=e=>{e.vertexShader=`varying vec2 parapetFace;
`+e.vertexShader.replace(`#include <project_vertex>`,`#include <project_vertex>
parapetFace=(modelMatrix*vec4(transformed,1.)).xy;`),e.fragmentShader=`varying vec2 parapetFace;
`+e.fragmentShader.replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
      float across=abs(mod(parapetFace.x+.385,.77)-.385);
      float seam=smoothstep(.325,.377,across);
      float below=.97-parapetFace.y;
      float channel=across-.305-.003*sin(parapetFace.y*13.);
      float run=exp(-abs(channel)/(.004+.011*max(below,0.)))
                *smoothstep(-.009,.008,below)*exp(-max(below,0.)*3.4);
      float wet=clamp((seam+.82*run)*(.55+.72*texelRoughness.g),0.,1.);
      diffuseColor.rgb*=1.-.36*wet;
      roughnessFactor=mix(max(.38,roughnessFactor),.20,wet);`)};for(let t=-3;t<=3;t++){let r=t*.77;e.box(r,.548,3.55,.761,1.11,.12,k,.014),e.box(r,.55,3.476,.697,.943,.024,k,.012);for(let t of[r-.305,r+.305])for(let r of[.139,.97])e.rod(d(t,r,3.465),d(t,r,3.452),.01,n.brass,9);for(let t=0;t<6;t++)e.box(r-.197+t*.079,.105,3.459,.047,.011,.006,n.gasket,.002)}e.box(0,1.133,3.56,5.43,.072,.356,O,.011),e.box(0,1.174,3.541,5.43,.012,.332,O,.002),e.box(0,1.111,3.369,5.43,.061,.014,n.iron,.004),Pu(e,n,_,h),Fu(e,n,i);let A=.25,j=2.17,M=3.19;for(let[t,r,i,a]of[[-2.23,A,1.71,2.17],[A,j,M,3.51],[j,2.63,1.71,2.17]]){let o=Math.max(1,Math.round((r-t)/.48)),s=(r-t)/o;for(let n of[i,a])e.box((t+r)/2,n,6.05,r-t,.038,.061,h,.004);for(let r=0;r<o;r++){let o=t+r*s,c=o+s;e.rod(d(o,r%2?a:i,6.05),d(c,r%2?i:a,6.05),.018,h,4),e.box(o,i,6.016,.093,.073,.018,n.iron,.003)}}for(let t of[A,j]){e.box(t,2.24,6.05,.068,2.62,.131,h,.005);for(let r of[1.71,2.17,M,3.51])e.box(t,r,5.969,.13,.128,.019,n.iron,.003);e.box(t,1.095,6.05,.19,.055,.23,n.iron,.004)}for(let t of[3.214,3.247,3.281])e.rod(d(A,t,6.093),d(j,t,6.093),.012,n.wire,8);for(let t=0;t<6;t++){let r=-1.77+t*.72,i=r>A&&r<j?3.1:1.52;e.box(r,i,6.16,.45,.07,.08,n.iron,.008),e.box(r,i-.01,6.111,.33,.029,.014,t===2||t===4?n.blackGlass:x,.004)}let N=ld();e.box(1.13,1.014,6.73,1.42,.07,1.31,N.tread,.008);for(let t=0;t<15;t++)e.box(1.13,1.0515,6.134+t*.084,1.39,.008,.018,h,.002);for(let t of[.46,1.8])e.box(t,1.28,6.76,.033,.48,.036,n.iron,.004),e.rod(d(t,1.51,6.1),d(t,1.56,7.39),.016,N.rail,10);let P=4.37,F=.251,I=1.046/7;for(let t=0;t<7;t++){let r=P+(t+.5)*F,i=(t+1)*I;ud(e,N.crest,1.13,i+6e-4,r+.014),e.box(1.13,i-.026,r,1.38,.052,.263,N.tread,.006),e.box(1.13,i+5e-4,r-F*.5+.007,1.365,.009,.027,N.nosing,.002);for(let t of[-.51,.51])e.box(1.13+t,i+.001,r-F*.5+.036,.107,.006,.026,n.brass,.001)}for(let t of[.461,1.799]){e.rod(d(t,.021,4.33),d(t,1.011,6.114),.045,h,4),e.box(t,.024,4.36,.147,.056,.156,n.iron,.004);for(let n of[0,3,7]){let r=P+n*F,i=n*I;e.rod(d(t,i+.006,r),d(t,i+.509,r),.018,N.rail,14),e.rod(d(t,i+.017,r),d(t,i+.042,r),.027,N.nosing,16),e.box(t,i+.012,r,.092,.012,.112,N.tread,.003);for(let n of[-1,1]){let a=t+n*.026,o=r+n*.037;e.rod(d(a,i+.017,o),d(a,i+.022,o),.0098,N.nosing,12),e.rod(d(a,i+.022,o),d(a,i+.031,o),.0076,N.rail,6)}}e.rod(d(t,.509,P),d(t,1.555,6.127000000000001),.022,N.rail,14),e.rod(d(t,1.555,6.127000000000001),d(t,1.555,6.25),.022,N.rail,14)}let L=new Re({color:new J(2.2,3,2.91)});for(let t=0;t<9;t++){let r=-4.5-t*3.1;e.box(6.28,2.97,r,.21,.062,1.71,n.olive,.012),e.box(6.22,2.933,r,.089,.019,1.56,L,.006),e.rod(d(6.43,.9,r+.53),d(6.43,3.05,r+.53),.031,n.iron,9),t%3==0&&(e.box(5.64,3.34,r,.2,.27,.19,n.gasket,.04),e.oval(5.54,3.36,r,.016,.048,.05,t%2?n.ice:n.redLED))}let R=c(1080,218,(e,t,n)=>{let r=e.createLinearGradient(0,0,0,n);r.addColorStop(0,`#c0cec1`),r.addColorStop(.33,`#e3e5d1`),r.addColorStop(1,`#bbc1aa`),e.fillStyle=r,e.fillRect(0,0,t,n);let i=f(7511);for(let r=0;r<12400;r++){let a=i()*t,o=i()*n;e.fillStyle=r%4?`rgba(64,64,53,.07)`:`rgba(246,240,215,.15)`,e.fillRect(a,o,i()*3+.5,1)}e.textBaseline=`middle`,e.fillStyle=`#293d3b`,e.font=`bold 96px "Hiragino Kaku Gothic ProN",sans-serif`,e.fillText(`神田`,156,87),e.font=`600 45px sans-serif`,e.fillText(`Kanda`,392,74),e.font=`500 24px "Hiragino Kaku Gothic ProN",sans-serif`,e.fillText(`かんだ`,396,118),e.strokeStyle=`#a64b39`,e.lineWidth=9,e.beginPath(),e.roundRect(29,36,92,93,18),e.stroke(),e.textAlign=`center`,e.font=`700 22px sans-serif`,e.fillText(`TT`,75,65),e.font=`bold 43px sans-serif`,e.fillText(`02`,75,102),e.textAlign=`left`,e.fillStyle=`#327467`,e.fillRect(0,151,t,51),e.fillStyle=`#f0eddb`,e.font=`500 28px "Hiragino Kaku Gothic ProN",sans-serif`,e.fillText(`東京`,32,177),e.textAlign=`right`,e.fillText(`秋葉原　 →`,1046,177)}),z=new Y({map:R,emissiveMap:R,emissive:`#e6e8d8`,emissiveIntensity:.77,roughness:.43,metalness:.16});for(let t of[-5.18,-17.58]){e.box(6.1,2.62,t,.1,.302,1.47,n.iron,.014),e.face(6.044,2.62,t,1.42,.279,z,[0,-g/2,0]);for(let r of[-.144,.144])e.box(6.042,2.62+r,t,.019,.01,1.44,n.steel,.003);for(let r of[-.697,.697])for(let i of[-.12,.12])e.oval(6.039,2.62+i,t+r,.0048,.0065,.0065,n.iron);for(let r of[-.57,.57])e.rod(d(6.1,2.75,t+r),d(6.1,2.98,t+r),.014,n.steel,8)}let ee=yo(t,i);p.box(4.5,1.04,-2.5,1.88,.31,58,n.floor);let B=sd(p,u,i.gravel_stones);p.finish();let H=new Float32Array(2760);for(let e=0;e<460;e++){let t=1.76+a()*6,n=a()*6,r=-9+a()*20;H.set([t,n,r,t+.006,n+.09+a()*.09,r-.011],e*6)}let U=new _t;U.setAttribute(`position`,new lt(H,3));let te=new Ot({transparent:!0,depthWrite:!1,uniforms:{time:{value:0}},vertexShader:`
    uniform float time;void main(){vec3 p=position;p.y=mod(p.y-time*2.8,6.)-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:`void main(){gl_FragColor=vec4(.45,.64,.66,.15);}`}),ne=new le(U,te);return ne.frustumCulled=!1,t.add(ne),{train:ee,blinds:o,update(e){return ee.position.z=Qa(e),te.uniforms.time.value=e,B(ee.position.z+ro[1]),E(e,ee.position.z+ro[1]),ee.position.z}}}function nf(e,t){let n=new Y({color:`#787965`,metalness:.55,roughness:.64,map:t.iron.map,normalMap:t.iron.normalMap,normalScale:new V(.19,.19),roughnessMap:t.iron.roughnessMap}),r=new Y({color:`#323d3a`,metalness:.47,roughness:.61,normalMap:t.iron.normalMap,normalScale:new V(.095,.095)}),i=.025,a=.73;e.box(i,2.785,a,.7,.163,.42,n,.021),e.box(i,2.7720000000000002,.96,.6,.133,.13,t.shadow,.012);for(let r of[-1,1]){e.box(i+r*.342,2.6950000000000003,a,.024,.119,.429,n,.007),e.box(i,2.6990000000000003,a+r*.211,.69,.109,.021,n,.005),e.box(i+r*.326,2.629,a,.044,.025,.439,t.iron,.005),e.box(i,2.629,a+r*.201,.651,.025,.036,t.iron,.005);for(let n of[-1,1]){let o=i+r*.331,s=a+n*.196;e.rod(d(o,2.608,s),d(o,2.6210000000000004,s),.0086,t.steel,6),e.rod(d(o,2.8400000000000003,s),d(o,2.918,s),.006,t.iron,12)}}e.box(i,2.742,a,.639,.012,.386,t.gasket,.002);for(let t=0;t<18;t++)e.box(-.26399999999999996+t*.034,2.664,a,.018,.052,.364,r,.0018,[0,-.035,.39]);let o=[[-.34,2.775,a],[-.55,2.775,a],[-.75,2.775,.777],[-.94,2.775,.862],[-1.1,2.775,.899],[-1.207,2.748,.9019999999999999],[-1.249,2.676,.9019999999999999],[-1.254,2.5,.9019999999999999]];e.wire(o,.076,n,32);for(let[n,r]of[[-.396,-.409],[-.429,-.443],[-.544,-.56]])e.rod(d(n,2.775,a),d(r,2.775,a),.086,t.iron,36);for(let[i,a,o]of[[-1.254,.9019999999999999,.075],[-1.377,.817,.029]]){e.rod(d(i,.108,a),d(i,2.55,a),o,n,36);for(let n of[.27,1.22,2.26])e.rod(d(i,n,a),d(i,n+.038,a),o+.006,t.iron,32),e.box(i-.041,n+.02,a,.118,.029,.024,r,.003),e.rod(d(i+o-.005,n+.02,a),d(i+o+.008,n+.02,a),.006,t.brass,6);e.rod(d(i,.052,a),d(i,.097,a),o*1.27,r,28)}for(let n of[-.42,-.69])e.wire([[n,2.909,.85],[n,2.788,.843],[n,2.692,.785],[n,2.681,.704],[n,2.754,.637],[n,2.907,.63]],.006,t.iron,8)}function rf(e,n){let r=f(1279);((t,r,i,a,o)=>e.face(t,r,i,a,o,n.contactShade,[-g/2,0,0]))(-1.053,.935,.355,.52,.5);let i=(e,t,n)=>{let i=c(420,178,(i,a,o)=>{i.fillStyle=n,i.fillRect(0,0,a,o),i.strokeStyle=`#4c503b`,i.strokeRect(5,5,a-10,o-10),i.fillStyle=`#353c33`,i.font=`600 41px "Hiragino Kaku Gothic ProN",sans-serif`,i.fillText(e,18,59),i.fillRect(16,76,388,2),i.font=`19px monospace`,i.fillText(t,18,111);for(let e=20;e<312;e+=2+r()*4)i.fillRect(e,130,1+r()*2,24);for(let e=0;e<2300;e++)i.fillStyle=r()>.4?`#72604428`:`#e8dbbf55`,i.fillRect(r()*a,r()*o,1+r()*3,1);i.clearRect(0,0,8,6),i.clearRect(a-8,o-6,8,6)});return new Y({map:i,transparent:!0,roughness:.91,depthWrite:!1})},a=i(`定期点検`,`KANDA /  11–26`,`#a5a189`),o=i(`高電圧`,`AC 100V   50 Hz`,`#b3a07a`);e.face(-1.412,1.69,-.94,.139,.074,a,[0,g/2,-.048]),e.face(-1.405,1.58,-.87,.106,.051,o,[0,g/2,.015]),e.face(.988,2.514,-.905,.064,.031,a,[0,-g/2,0]),e.face(-1.293,.129,-.032,.105,.045,o,[0,g,0]);for(let t of[[-.995,2.45,-1.923],[1.48,.89,.43]]){let[r,i,a]=t;e.box(r,i,a,.029,.014,.005,n.brass,.002)}for(let t of[-1.72,-.87,.1,.88])for(let r of[1.03,2.568]){let i=r<2?1.535:1.439;e.rod(d(i+.003,r,t),d(i-.002,r,t),.007,n.brass,12),e.box(i-.0025,r,t,.002,.0018,.009,n.shadow)}for(let[t,r]of[-1.51,-.94].entries()){e.wire([[-1.325,2.84,r+.32],[-1.32,2.64,r+.32],[-1.328,2.5,r+.26],[-1.335,2.44,r+.1],[-1.34,2.37,r],[-1.34,1.3-t*.23,r]],.035+t*.012,n.iron,14);for(let i of[1.47,2.01,2.35])e.rod(d(-1.34,i,r),d(-1.34,i+.027,r),.043+t*.011,n.brass,16),e.box(-1.391,i+.014,r,.095,.024,.037,n.shadow);e.box(-1.341,1.241-t*.23,r,.133,.129,.16,n.olive,.017)}for(let t of[-1.89,1.48])for(let r of[-.62,.51])e.box(r,2.897,t,.082,.07,.1,n.olive,.008),e.rod(d(r,2.872,t-.04),d(r,2.872,t+.04),.019,n.iron,16);for(let t=0;t<7;t++){let r=-1.89+t*.48;for(let t of[-.62,.51])e.rod(d(t,2.872,r),d(t,2.873,r+.482),.012,n.iron,10),e.rod(d(t,2.872,r-.009),d(t,2.872,r+.018),.018,n.steel,10)}let s=c(768,400,(e,t,n)=>{e.fillStyle=`#465751`,e.fillRect(0,0,t,n),e.strokeStyle=`#939c8542`,e.lineWidth=1;for(let r=9;r<t;r+=21)e.beginPath(),e.moveTo(r,0),e.lineTo(r,n),e.stroke();for(let r=0;r<n;r+=21)e.beginPath(),e.moveTo(0,r),e.lineTo(t,r),e.stroke();for(let i=0;i<1500;i++){let a=r()*t,o=r()*n;e.strokeStyle=i%3?`#bec4a51e`:`#172d2827`,e.beginPath(),e.moveTo(a,o),e.lineTo(a+r()*60-18,o+r()*29-12),e.stroke()}}),l=new Y({map:s,roughness:.93,metalness:.02});l.userData.benchContact=!0,e.face(1.25,.8818,-.19,.53,1.03,l,[-g/2,0,0]);for(let[t,r,i]of[[1.39,-1.049,.039],[1.475,-.978,.027]]){e.rod(d(t,.886,r),d(t,.964,r),i*.64,n.iron,28),e.rod(d(t,.88,r),d(t,.891,r),i*1.12,n.olive,28);for(let a=0;a<13;a++)e.rod(d(t,.896+a*.0045,r),d(t,.899+a*.0045,r),i*.96,i>.03?n.steel:n.brass,32);e.rod(d(t,.963,r),d(t,.968,r),i*1.15,n.rubber,24)}for(let[t,r]of[[-1.37,-.03],[-1.53,.02]]){e.box(1.271,.891,t,.19,.018,.131,n.olive,.002,[0,r,0]);for(let r=0;r<4;r++)e.box(1.204+r*.027,.908,t+.017,.018,.017,.009,n.rubber,.001),e.rod(d(1.24+r*.03,.9,t-.027),d(1.24+r*.03,.925,t-.027),.006,r%2?n.brass:n.steel,10)}e.rod(d(1.46,.882,.48),d(1.46,.969,.48),.038,n.shadow,20,.046),e.rod(d(1.46,.968,.48),d(1.46,.97,.48),.0466,n.brass,36),e.rod(d(1.46,.97,.48),d(1.46,.9702,.48),.043,n.gasket,36);for(let t=0;t<6;t++){let i=1.46+(r()-.5)*.046,a=.48+(r()-.5)*.052,o=d(i,.942,a),s=d(i+(r()-.5)*.066,1.021+r()*.073,a+(r()-.5)*.05),c=e=>o.clone().lerp(s,e);e.rod(o,s,.0036,[n.red,n.wood,n.iron][t%3],t%2?6:12),t%2?(e.rod(s,c(1.075),.00365,n.ivory,6,.001),e.rod(c(1.075),c(1.098),.001,n.gasket,8,1e-4)):(e.rod(c(.94),s,.00385,n.steel,12),e.rod(s,c(1.036),.00345,n.red,10))}let u=1.342,p=.56;for(let t of[.886,.912])e.box(u,t,p,.19,.006,.124,n.iron,.0025);e.box(u,.899,p,.184,.021,.118,n.ivory,.002),e.box(u,.899,.5010000000000001,.19,.03,.009,n.rubber,.004);for(let t of[-.078,-.069,.069,.078])e.box(u+t,.914,.503,.002,.0018,.012,n.brass,8e-4);for(let t of[-.049,.049])e.box(u,.9152,p+t,.167,35e-5,8e-4,n.brass);for(let t of[-.084,.084])e.box(u+t,.9152,p,8e-4,35e-5,.099,n.brass);e.face(1.365,.9154,p,.083,.041,t(`業 務 日 誌`,{color:`#f0c686`,paper:`#283834`}),[-g/2,0,-g/2]),e.face(1.328,.9154,p,.067,.015,t(`KANDA  /  07`,{color:`#dcbb7d`,paper:`#283834`}),[-g/2,0,-g/2]),e.box(1.2810000000000001,.9154,p,.009,.0018,.125,n.rubber,7e-4),e.box(1.2810000000000001,.899,.6220000000000001,.009,.033,.0018,n.rubber,8e-4),e.box(1.24,.897,.5840000000000001,.023,.001,.009,n.red,45e-5);let m=1.405,h=-.87;for(let[t,r]of[[1.342,-1.234],[m,h]])e.box(t,.896,r,.19,.032,.124,n.shadow,.006),e.box(t,.914,r,.167,.006,.107,n.iron,.001);let _=new Y({color:`#795437`,roughness:.67}),v=new Y({color:`#b8734c`,metalness:.74,roughness:.39}),y=-.16,b=(e,t,n=0)=>d(m+e,.951+n*Math.cos(y)-t*Math.sin(y),h+t*Math.cos(y)+n*Math.sin(y));for(let t of[-.078,.078])for(let r of[-.044,.044]){let i=b(t,r,-.002);e.rod(d(i.x,.916,i.z),i,.006,n.brass,8)}e.box(...b(0,0).toArray(),.197,.004,.123,_,.0018,[y,0,0]);let x=(t,n,r,i,a,o,s)=>e.box(...b(t,n,r).toArray(),i,a,o,s,8e-4,[y,0,0]);x(-.054,.013,.016,.046,.027,.04,n.iron);for(let e=0;e<8;e++)x(-.073+e*.0054,.013,.034,.0016,.024,.035,n.steel);e.rod(b(-.086,-.037,.017),b(.084,-.037,.017),.0062,n.black,16);for(let t of[-.044,.035])for(let n=0;n<12;n++){let r=t+.00165*n;e.rod(b(r,-.037,.017),b(r+.00136,-.037,.017),.008,v,16)}for(let[t,r,i,a]of[[.071,.027,.029,.01],[.048,.032,.023,.008],[.059,.002,.019,.006]])e.rod(b(t,r,.003),b(t,r,i),a,n.gasket,16),e.rod(b(t,r,i),b(t,r,i+.0015),a*.9,n.steel,16);e.box(1.51,.894,-.948,.032,.028,.024,n.olive,.003);for(let[t,r]of[n.red,n.wire].entries()){let i=[];for(let e=0;e<=16;e++){let n=e/16,r=4.5*g*n+t*g,a=.06*g*Math.cos(g*n)-.046,o=.003*Math.cos(r)/Math.hypot(.128,a);i.push([1.492+.018*n+.0029*Math.sin(r),.966+.06*Math.sin(g*n)-.046*n+.128*o,-.82-.128*n+a*o])}i.unshift(b(.086,.05+(t?-.003:.003),.001).toArray()),i.push([1.51+(t?-.007:.007),.911,-.948]);let a=d(...i.at(-1));e.rod(a.clone().add(d(0,-.008,0)),a.clone().add(d(0,.002,0)),.0036,n.steel,12),e.wire(i,.0017,r,8)}}function af(e,t){nf(e,t);for(let[n,r,i,a]of[[0,-1.02,2.755,.099],[1,-1.26,2.69,.053],[2,.7,2.82,.039]]){let o=n===2?1.415:-1.359;e.wire([[r,i,-1.25],[r,i,-1.54],[r+(o-r)*.16,i-.009,-1.71],[r+(o-r)*.66,i-.031,-1.81],[o,i-.09,-1.83],[o,i-.28,-1.83]],a,n===1?t.redMetal:t.iron,18);for(let n of[-1.35,-1.5])e.rod(d(r,i,n),d(r,i,n+.025),a*1.12,t.steel,20);e.rod(d(o,i-.28,-1.83),d(o,i-.48,-1.83),a,t.shadow,18)}let n=-.6;e.box(-.02,2.836,n,.65,.153,.52,t.olive,.022);for(let r of[-1,1])e.box(-.02+r*.313,2.73,n,.024,.118,.51,t.olive,.006),e.box(-.02,2.73,n+r*.247,.618,.118,.024,t.olive,.006),e.box(-.02+r*.292,2.673,n,.048,.014,.49,t.iron,.004),e.box(-.02,2.673,n+r*.222,.542,.014,.046,t.iron,.004);e.box(-.02,2.8,-.346,.586,.154,.038,t.shadow,.019),e.face(-.02,2.808,-.32299999999999995,.542,.118,t.vent),e.box(-.02,2.754,n,.572,.009,.423,t.gasket,.002);for(let r=-4;r<=4;r++)e.box(-.02,2.701,n+r*.043,.571,.049,.005,t.shadow,.0015,[.46,0,0]);for(let n of[-.31,.27])for(let r of[-.8,-.39999999999999997])e.rod(d(n,2.66,r),d(n,2.6670000000000003,r),.007,t.steel,9);e.wire([[.289,2.82,-.61],[.338,2.79,-.6],[.397,2.65,-.62],[.512,2.63,-.74],[.53,2.81,-.91],[.51,2.873,-.93]],.011,t.rubber),e.box(.51,2.874,-.93,.071,.067,.072,t.olive,.008);for(let n=0;n<6;n++){let r=-1.83+n*.59;e.box(-.99,2.68,r,.36,.027,.042,t.iron,.004);for(let n of[-1.17,-.82])e.rod(d(n,2.66,r),d(n,2.89,r),.008,t.steel,8)}}function of(e){let t=e.getWorldPosition(new q),n=e.target.getWorldPosition(new q).sub(t).normalize(),r=new q,i=new q,a=new q,o=Math.sin(e.angle),s=Math.cos(e.angle),c=n.lengthSq()>0&&e.angle>0&&e.angle<=Math.PI/2,l=e=>Math.abs(e.x)*i.x+Math.abs(e.y)*i.y+Math.abs(e.z)*i.z;return u=>{if(e.distance>0&&u.distanceToPoint(t)>e.distance+.002)return!0;if(!c)return!1;u.getCenter(r).sub(t),u.getSize(i).multiplyScalar(.5);let d=r.dot(n);return d+l(n)<-.002||(a.copy(r).addScaledVector(n,-d),a.lengthSq()<1e-12?!1:(a.normalize().multiplyScalar(s).addScaledVector(n,-o),r.dot(a)-l(a)>.002))}}function sf(e,t,n,r,i=[]){let a=new Set,o=new Set;for(let t of[`Fixed room fittings`,`Kanda track and overhead line`,`Sewn bedding`,`Bed frame`,`Japanese black pine`,`Kanda rail district`])e.getObjectByName(t)?.traverse(e=>a.add(e));let s=e.getObjectByName(`Commuter train`);s?.traverse(e=>o.add(e));let c=new Map,l=new Set;e.traverse(e=>{let t=e.material;if(Array.isArray(t)){for(let e of t)l.add(e);return}if(!t?.isMeshStandardMaterial)return;if(!a.has(e)&&!o.has(e)||e.isSkinnedMesh||e.morphTargetInfluences||t.displacementMap){l.add(t);return}let n=e.isInstancedMesh?e:e.geometry;n.boundingBox||n.computeBoundingBox();let i=new qe().copy(n.boundingBox).applyMatrix4(e.matrixWorld).expandByScalar(.002);o.has(e)&&(i.min.z+=r[0]-s.position.z,i.max.z+=r[1]-s.position.z),c.has(t)||c.set(t,[]),c.get(t).push(i)});let u=t.map(e=>{if(e.userData.aperture)return null;let t=new q().setFromMatrixColumn(e.matrixWorld,2).normalize(),n=e.getWorldPosition(new q);return{normal:t,offset:t.dot(n)}}),d=n.map(e=>e.getWorldPosition(new q)),f=i.map(of),p=new Map;for(let[e,t]of c){if(l.has(e))continue;let r=u.flatMap((e,n)=>{if(!e)return[];let{normal:r,offset:i}=e;return t.every(({min:e,max:t})=>r.x*(r.x<0?t.x:e.x)+r.y*(r.y<0?t.y:e.y)+r.z*(r.z<0?t.z:e.z)>i+.002)?[n]:[]}),i=n.flatMap((e,n)=>e.distance>0&&t.every(t=>t.distanceToPoint(d[n])>e.distance+.002)?[n]:[]),a=f.flatMap((e,n)=>t.every(e)?[n]:[]);(r.length||i.length||a.length)&&p.set(e,{behind:r,distant:i,unlitSpots:a})}return p}function cf(e,t,n,r){if(!n?.length)return e;let i=e.indexOf(`i < NUM_${t}_LIGHTS;`);if(i<0)return e;let a=e.indexOf(`{`,i)+1,o=e.lastIndexOf(`}`,e.indexOf(`#pragma unroll_loop_end`,a)),s=n.map(e=>`UNROLLED_LOOP_INDEX != `+e).join(` && `);return e.slice(0,a)+`\n#if NUM_${t}_LIGHTS != ${r} || (${s})\n`+e.slice(a,o)+`
#endif
`+e.slice(o)}function lf(e,t,n,r,i,a){let o=new k,s=new Ee(1,1,4);s.texture.type=Ft,s.texture.minFilter=s.texture.magFilter=ke;let c=a.map(e=>e[0]),l=i.filter(e=>e.userData.trainPower),u=i.map(e=>1+a.findIndex(t=>t.includes(e))),d=new Float64Array(i.length),f=0,p={receiverMode:{value:0},circuitPower:{value:new q},receiverImage:{value:null}},m=new Set,h=new Map;e.traverse(e=>{e.geometry&&h.set(e.geometry,(h.get(e.geometry)??0)+1),e.isLight&&e.layers.enable(5)});let g=0;for(let t of[`Fixed room fittings`,`Bed frame`,`Sewn bedding`,`Japanese black pine`,`Kanda track and overhead line`])e.getObjectByName(t)?.traverse(e=>{let t=e.material;if(!n.has(t)||t.transparent||t.alphaTest||t.map?.isCanvasTexture||t.userData.rainField||e.isInstancedMesh||e.isSkinnedMesh||e.morphTargetInfluences||h.get(e.geometry)!==1||g>=2048)return;let r=new Uint16Array(e.geometry.attributes.position.count).fill(++g);e.geometry.setAttribute(`receiverTag`,new lt(r,1)),e.layers.enable(5),m.add(t)});let _=new nt,v=new nt,y=r.map(e=>e.clone()),b=l.map(e=>e.intensity),x=l.map(e=>e.color.clone()),S=!1,C=-1,w=-1/0,T;t.domElement.addEventListener(`webglcontextrestored`,()=>{S=!1,f=0});let E=[],D=e.onBeforeRender,O=e.onAfterRender;e.onBeforeRender=function(e,t,n,...r){E.push(p.receiverMode.value),n===o?p.receiverMode.value=f+1:p.receiverMode.value=n===T&&S?5:0,D.call(this,e,t,n,...r)},e.onAfterRender=function(...e){O.apply(this,e),p.receiverMode.value=E.pop()};let A=new J;return{tagged:m,uniforms:p,update(n,a,m,h,E=0){if(T=n,c.forEach((e,t)=>{p.circuitPower.value.setComponent(t,e.intensity/e.userData.ratedPower)}),a*m*36>201326592){S=!1,f=0,p.receiverImage.value=null,(s.width!==1||s.height!==1)&&s.setSize(1,1,4);return}if((a!==s.width||m!==s.height||E!==C||!_.equals(n.matrixWorld)||!v.equals(n.projectionMatrix)||r.some((e,t)=>!y[t].equals(e))||l.some((e,t)=>e.intensity!==b[t]||!x[t].equals(e.color)))&&(S=!1,w=h,f=0,C=E,_.copy(n.matrixWorld),v.copy(n.projectionMatrix),r.forEach((e,t)=>y[t].copy(e)),l.forEach((e,t)=>{b[t]=e.intensity,x[t].copy(e.color)}),s.setSize(a,m,4)),S||h-w<.3||!g)return;o.copy(n,!1),o.layers.set(5);let D=t.getRenderTarget(),O=e.background,k=t.getClearAlpha(),j=t.shadowMap.needsUpdate;t.getClearColor(A),p.receiverImage.value=null,i.forEach((e,t)=>{d[t]=e.intensity;let n=f===0?e.intensity:e.userData.ratedPower;e.intensity=u[t]===f?n:0});try{e.background=null,t.setClearColor(0,0),t.shadowMap.needsUpdate=!1,t.setRenderTarget(s,f),t.render(e,o)}finally{i.forEach((e,t)=>{e.intensity=d[t]}),t.setRenderTarget(D),t.setClearColor(A,k),t.shadowMap.needsUpdate=j,e.background=O}p.receiverImage.value=s.texture,f++,S=f===4}}}function uf(e,t){let n=t.extensions.has(`OES_texture_float_linear`),r=n?re:Ft,i=n?Float32Array:Uint16Array,o=n?`LTC_FLOAT_`:`LTC_HALF_`,c=16384,l=new i(2*c),u=new At(l,64,64,2),d=[...[0,1].map(e=>{let t=l.subarray(e*c,(e+1)*c),n=new fe(t,64,64);return Q[o+(e+1)]=n,n}),u];for(let e of d)e.type=r,e.format=ae,e.magFilter=x,e.minFilter=ke;return a(e,`./objects/area-light-`+(n?`float`:`half`)+`.gz`,e=>{if(e.length!==l.byteLength)throw Error(`Incomplete area-light tables`);new Uint8Array(l.buffer).set(s(e,64,64,4*i.BYTES_PER_ELEMENT));for(let e of d)e.needsUpdate=!0}),{value:u}}function df(e){let t=new WeakMap,n=0,r=e.onBeforeRender,i=e.onAfterRender;e.onBeforeRender=function(...e){n++,r.apply(this,e)},e.onAfterRender=function(...e){n++,i.apply(this,e)};let a=un.lights_pars_begin.replace(`uniform PointLight pointLights[ NUM_POINT_LIGHTS ];`,`#if NUM_POINT_LIGHT_SHADOWS == 0
       uniform int roomPointCount;
       uniform vec4 roomPointRows[2 * NUM_POINT_LIGHTS];
       PointLight roomBulbAt(int i) {
         vec4 a = roomPointRows[2*i], b = roomPointRows[2*i+1];
         return PointLight(a.xyz, b.xyz, a.w, b.w);
       }
     #else
       uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
     #endif`).replace(`uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];`,`uniform int roomLampCount;
     uniform vec3 roomLampRows[4 * NUM_RECT_AREA_LIGHTS];
     RectAreaLight roomLamp(int i) {
       return RectAreaLight(roomLampRows[4*i], roomLampRows[4*i+1],
                            roomLampRows[4*i+2], roomLampRows[4*i+3]);
     }`);function o(e,r,i){return{get value(){let a=e.value,o=t.get(a);if(o&&o.data.length===a.length*r||(o={data:new Float32Array(a.length*r),pass:-1},t.set(a,o)),o.pass!==n){for(let e=0;e<a.length;e++)i(a[e],o.data,e*r);o.pass=n}return o.data}}}return function(e){let t=e.uniforms.rectAreaLights,n=e.uniforms.pointLights;e.uniforms.roomPointCount={get value(){return n.value.length}},e.uniforms.roomPointRows=o(n,8,(e,t,n)=>{e.position.toArray(t,n),t[n+3]=e.distance,e.color.toArray(t,n+4),t[n+7]=e.decay}),e.uniforms.roomLampCount={get value(){return t.value.length}},e.uniforms.roomLampRows=o(t,12,(e,t,n)=>{e.color.toArray(t,n),e.position.toArray(t,n+3),e.halfWidth.toArray(t,n+6),e.halfHeight.toArray(t,n+9)}),e.fragmentShader=e.fragmentShader.replace(`#include <lights_pars_begin>`,a).replaceAll(`rectAreaLights[ i ]`,`roomLamp(UNROLLED_LOOP_INDEX)`)}}var ff=un.lights_fragment_begin.replace(/((pointLight|spotLight) = (?:pointLights|spotLights)\[ i \];)([\s\S]*?)(RE_Direct\([^;]+;)/g,(e,t,n,r,i)=>`${t}
    {
    vec3 delta = ${n}.position - geometryPosition;
    bool front = dot(geometryNormal,delta) > 0.;
    #ifdef USE_CLEARCOAT
      front = front || dot(geometryClearcoatNormal,delta) > 0.;
    #endif
    if (front && (${n}.distance <= 0. || dot(delta,delta) < ${n}.distance*${n}.distance)) {
      ${r}
      if (directLight.visible) { ${i} }
    }
    }`);function pf(e,t){return e.replace(/#pragma unroll_loop_start\s+for \( int i = 0; i < NUM_POINT_LIGHTS; i \+\+ \) \{([\s\S]*?)\}\s*#pragma unroll_loop_end/,(e,n)=>`
    #if NUM_POINT_LIGHT_SHADOWS == 0
      for (int i = 0; i < roomPointCount; ++i) {
        #if NUM_POINT_LIGHTS == ${t}
          if (i < 32 && (distantPoints & (1u << uint(i))) != 0u) continue;
        #endif
        ${n.replace(/#if defined\( USE_SHADOWMAP \)[\s\S]*?#endif/,``).replaceAll(`UNROLLED_LOOP_INDEX`,`i`).replace(`pointLights[ i ]`,`roomBulbAt(i)`)}
      }
    #else
      ${e}
    #endif`)}function mf(e,t){let n=e.indexOf(`RectAreaLight rectAreaLight;`),r=e.indexOf(`#pragma unroll_loop_start`,n),i=e.indexOf(`#pragma unroll_loop_end`,r)+23;return e.slice(0,r)+t+e.slice(i)}var hf=mf(un.lights_fragment_begin,`
  for (int i = 0; i < probeAreaCount; ++i) {
    rectAreaLight = rectAreaLights[i];
    RE_Direct_RectArea(rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
  }`).replace(/#pragma unroll_loop_start\s+for \( int i = 0; i < NUM_POINT_LIGHTS; i \+\+ \) \{[\s\S]*?#pragma unroll_loop_end/,e=>`#if NUM_POINT_LIGHT_SHADOWS == 0
    for (int i = 0; i < probePointCount; ++i) {
      pointLight = pointLights[i];
      getPointLightInfo(pointLight, geometryPosition, directLight);
      RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    }
  #else
    ${e}
  #endif`);function gf(e,t){let n=new Map;try{return e.traverse(({material:e})=>{if(!e?.isMeshStandardMaterial||n.has(e))return;let t=e.onBeforeCompile,r=e.customProgramCacheKey,i=r.call(e)+`-probe-light-loops`;n.set(e,{compile:t,key:r}),e.customProgramCacheKey=()=>i,e.onBeforeCompile=function(e,n){t.call(this,e,n);let{rectAreaLights:r,pointLights:i,envMap:a}=e.uniforms;e.uniforms.envMap={get value(){return a.value},set value(e){a.value=e?.userData.probeRadiance??e}},e.uniforms.probeAreaCount={get value(){return r.value.length}},e.uniforms.probePointCount={get value(){return i.value.length}},e.fragmentShader=`uniform int probeAreaCount;
uniform int probePointCount;
`+e.fragmentShader.replace(`#include <lights_fragment_begin>`,hf).replace(`#include <cube_uv_reflection_fragment>`,`
              #ifdef ENVMAP_TYPE_CUBE_UV
                #undef CUBEUV_TEXEL_WIDTH
                #undef CUBEUV_TEXEL_HEIGHT
                #undef CUBEUV_MAX_MIP
                #define CUBEUV_TEXEL_WIDTH (1.0 / float(textureSize(envMap, 0).x))
                #define CUBEUV_TEXEL_HEIGHT (1.0 / float(textureSize(envMap, 0).y))
                #define CUBEUV_MAX_MIP (log2(float(textureSize(envMap, 0).y)) - 2.0)
              #endif
              #include <cube_uv_reflection_fragment>`)},e.needsUpdate=!0}),t()}finally{for(let[e,{compile:t,key:r}]of n)e.onBeforeCompile=t,e.customProgramCacheKey=r,e.needsUpdate=!0}}var _f=un.lights_physical_pars_fragment,vf=_f.indexOf(`void RE_Direct_RectArea_Physical(`),yf=_f.indexOf(`
#endif`,vf),bf=_f.slice(0,vf)+`
uniform highp sampler2DArray areaTables;
mat3 areaSpecularBasis;
vec3 areaFresnel;
void prepareAreaLobes(vec3 n, vec3 v, PhysicalMaterial material) {
  float roughness = material.roughness;
  #if defined(USE_CLEARCOAT) && defined(LOCAL_SURFACE_LIGHT) && LOCAL_SURFACE_LIGHT == 0
    vec2 slope = vec2(roughness, material.clearcoatRoughness);
    vec2 peak = 1. / max(slope*slope*slope*slope, vec2(.00001));
    roughness = inversesqrt(sqrt(mix(peak.x, peak.y, .76*material.clearcoat)));
  #endif
  vec2 uv = LTC_Uv(n, v, roughness);
  vec4 t1 = texture(areaTables, vec3(uv, 0.)), t2 = texture(areaTables, vec3(uv, 1.));
  vec3 tangent = normalize(v - n*dot(v,n));
  mat3 basis = transposeMat3(mat3(tangent, -cross(n,tangent), n));
  areaSpecularBasis = mat3(vec3(t1.x,0.,t1.y),vec3(0.,1.,0.),vec3(t1.z,0.,t1.w)) * basis;
  areaFresnel = material.specularColor*t2.x + (1.-material.specularColor)*t2.y;
}
// Integrate the four spherical edges for both the diffuse and transformed
// specular lobe. For consecutive corners a,b,c,d, cross(a,b) carries the
// factor 1/(|a|*|b|). Pulling those factors into the edge weights lets the
// opposite edges share cross products of the rectangle's half-axes.
vec3 rectangleForm(vec3 p, vec3 w, vec3 h) {
  vec3 a=p+w-h, b=p-w-h, c=p-w+h, d=p+w+h;
  vec4 length2=vec4(dot(a,a),dot(b,b),dot(c,c),dot(d,d));
  vec4 invLength=inversesqrt(max(length2,vec4(1.e-24)));
  vec4 pairs=invLength*invLength.yzwx;
  vec4 cosine=clamp(vec4(dot(a,b),dot(b,c),dot(c,d),dot(d,a))*pairs,-1.,1.);
  vec4 y=abs(cosine);
  vec4 weight=(.8543985+(.4965155+.0145206*y)*y)/(3.417594+(4.1616724+y)*y);
  bvec4 obtuse=lessThanEqual(cosine,vec4(0.));
  if (any(obtuse))
    weight=mix(weight,.5*inversesqrt(max(1.-cosine*cosine,vec4(1.e-7)))-weight,obtuse);
  weight*=pairs;
  return 2.*(cross(w,p)*(weight.x-weight.z) + cross(p,h)*(weight.y-weight.w)
             - cross(w,h)*dot(weight,vec4(1.)));
}
// The pane-facing and normal-facing tests need only the source rectangle.
bool roomLampFacesSurface(RectAreaLight light, vec3 position, vec3 normal) {
  vec3 offset = light.position - position;
  vec3 w = light.halfWidth, h = light.halfHeight;
  if (dot(cross(w,h),offset) < 0.) return false;
  #if !defined(PINE_NEEDLES) && !defined(STREET_AREA_LIGHTS)
    if (dot(normal,offset) + abs(dot(normal,w)) + abs(dot(normal,h)) <= 0.) return false;
  #endif
  return true;
}
void addVisibleAreaLight(const in RectAreaLight light, const in vec3 p,
  const in vec3 n, const in vec3 v,
  const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  if (all(equal(light.color,vec3(0.)))) return;
  vec3 toEmitter=light.position-p, w=light.halfWidth, h=light.halfHeight;
  vec3 spec=rectangleForm(areaSpecularBasis*toEmitter,areaSpecularBasis*w,areaSpecularBasis*h);
  reflectedLight.directSpecular += light.color * areaFresnel * LTC_ClippedSphereFormFactor(spec);
  // The diffuse LTC uses an orthonormal, left-handed basis. Its length
  // is invariant and its local z component is -dot(n, viewSpaceForm).
  vec3 form=rectangleForm(toEmitter,w,h);
  float squared=dot(form,form), len=sqrt(squared), z=-dot(n,form);
  float irradiance=max(0.,(squared+z)/(len+1.));
  #ifdef PINE_NEEDLES
    irradiance += .32*max(0.,(squared-z)/(len+1.));
  #endif
  vec3 diffuseIrradiance=light.color*irradiance;
  reflectedLight.directDiffuse += diffuseIrradiance*material.diffuseColor;
  #if defined(WOVEN_CLOTH) && defined(USE_SHEEN)
    sheenSpecularDirect += PI*diffuseIrradiance*BRDF_Sheen(normalize(toEmitter),v,n,material.sheenColor,material.sheenRoughness);
  #endif
}
// Track battens and exterior fixtures use the standard Three.js entry point.
void RE_Direct_RectArea_Physical(const in RectAreaLight light, const in vec3 p,
  const in vec3 n, const in vec3 v, const in vec3 coatNormal,
  const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  if (roomLampFacesSurface(light,p,n))
    addVisibleAreaLight(light,p,n,v,material,reflectedLight);
}
`+_f.slice(yf);function xf(e){let t=e.shadow,n=new nt,r=new nt,i=new z,a=Array.from({length:8},()=>new we),o=new we,s=new V,c=new mt,l=new mt,u=t.updateMatrices.bind(t);t.updateMatrices=function(...e){u(...e);let n=t.map;if(!n?.scissorTest)return;let{x:i,y:a,z:o,w:s}=n.scissor;r.set(n.width/o,0,0,(n.width-2*i-o)/o,0,n.height/s,0,(n.height-2*a-s)/s,0,0,1,0,0,0,0,1).multiply(t.camera.projectionMatrix).multiply(t.camera.matrixWorldInverse),t.getFrustum().setFromProjectionMatrix(r)};function d(e){l.expandByPoint(s.set(e.x/e.w,e.y/e.w))}return{begin(){c.makeEmpty(),n.multiplyMatrices(t.camera.projectionMatrix,t.camera.matrixWorldInverse),i.setFromProjectionMatrix(n)},include(e){if(!t.map||!i.intersectsBox(e))return;l.makeEmpty();let r=t.camera.near;for(let t=0;t<8;t++){let i=a[t].set(t&1?e.max.x:e.min.x,t&2?e.max.y:e.min.y,t&4?e.max.z:e.min.z,1).applyMatrix4(n);i.w>=r&&d(i)}for(let e=0;e<8;e++)for(let t of[1,2,4]){if(e&t)continue;let n=a[e],i=a[e|t];n.w<r!=i.w<r&&d(o.copy(n).lerp(i,(r-n.w)/(i.w-n.w)))}l.min.max(Sf),l.max.min(Cf),l.isEmpty()||c.union(l)},invalidate(){if(c.isEmpty())return!1;let e=t.map;if(e&&(!t.needsUpdate||e.scissorTest)){let n=Math.max(0,Math.floor((c.min.x+1)*e.width/2)-2),r=Math.max(0,Math.floor((c.min.y+1)*e.height/2)-2),i=Math.min(e.width,Math.ceil((c.max.x+1)*e.width/2)+2),a=Math.min(e.height,Math.ceil((c.max.y+1)*e.height/2)+2),o=e.scissor,s=t.needsUpdate?Math.min(n,o.x):n,l=t.needsUpdate?Math.min(r,o.y):r;t.needsUpdate&&(i=Math.max(i,o.x+o.z),a=Math.max(a,o.y+o.w)),o.set(s,l,i-s,a-l),e.scissorTest=o.z<e.width||o.w<e.height}return t.needsUpdate=!0,!0}}}var Sf=new V(-1,-1),Cf=new V(1,1);function wf(e,t){let n=Math.min(t,e.mapSize.x),r=Math.min(t,e.mapSize.y),i=new M(n,r,re);i.compareFunction=515,i.minFilter=i.magFilter=x,e.map=new ze(n,r,{minFilter:ke,magFilter:ke,depthTexture:i}),e.camera.updateProjectionMatrix()}function Tf(e){let t=[];if(e.traverse(e=>{e.isSpotLight&&e.castShadow&&t.push(e)}),!t.length||t.some(e=>e.map||!e.shadow.map?.depthTexture))return(e,t)=>t;let n={value:t.map(e=>e.shadow.map.depthTexture)},r=`
#if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF_SOFT) && NUM_SPOT_LIGHT_SHADOWS == ${t.length}
  uniform highp sampler2DShadow roomSpotDepth[NUM_SPOT_LIGHT_SHADOWS];
  #define roomShadowMap roomSpotDepth
  #define roomGetShadow filteredSpotShadow
  float filteredSpotShadow(highp sampler2DShadow depths, vec2 size, float intensity,
                           float bias, float radius, vec4 clip) {
    vec3 p = clip.xyz / clip.w;
    p.z += bias;
    if (any(lessThan(p.xy, vec2(0.))) || any(greaterThan(p, vec3(1.)))) return 1.;
    vec2 f = fract(p.xy * size + .5);
    vec2 base = p.xy - f / size;
    // Each axis has four weights [1-f, 1, 1, f]. Bilinear comparison can
    // integrate each adjacent pair with one lookup at its weighted centre.
    vec2 left = 2. - f, right = 1. + f;
    vec2 a = base + (-1. + 1. / left) / size;
    vec2 b = base + (1. + f / right) / size;
    float lo = left.x * texture(depths, vec3(a, p.z))
             + right.x * texture(depths, vec3(b.x, a.y, p.z));
    float hi = left.x * texture(depths, vec3(a.x, b.y, p.z))
             + right.x * texture(depths, vec3(b, p.z));
    return mix(1., (left.y * lo + right.y * hi) / 9., intensity);
  }
#else
  #define roomShadowMap spotShadowMap
  #define roomGetShadow getShadow
#endif`;return(e,t)=>(e.uniforms.roomSpotDepth=n,e.fragmentShader=e.fragmentShader.replace(`#include <shadowmap_pars_fragment>`,`#include <shadowmap_pars_fragment>
`+r),t.replace(`getShadow( spotShadowMap[ i ],`,`roomGetShadow( roomShadowMap[ i ],`))}var Ef=class extends O{constructor(){super();let e=new Ae;e.deleteAttribute(`uv`);let t=new Y({side:1}),n=new Y,r=new P(16777215,900,28,2);r.position.set(.418,16.199,.3),this.add(r);let i=new Z(e,t);i.position.set(-.757,13.219,.717),i.scale.set(31.713,28.305,28.591),this.add(i);let a=new Z(e,n);a.position.set(-10.906,2.009,1.846),a.rotation.set(0,-.195,0),a.scale.set(2.328,7.905,4.651),this.add(a);let o=new Z(e,n);o.position.set(-5.607,-.754,-.758),o.rotation.set(0,.994,0),o.scale.set(1.97,1.534,3.955),this.add(o);let s=new Z(e,n);s.position.set(6.167,.857,7.803),s.rotation.set(0,.561,0),s.scale.set(3.927,6.285,3.687),this.add(s);let c=new Z(e,n);c.position.set(-2.017,.018,6.124),c.rotation.set(0,.333,0),c.scale.set(2.002,4.566,2.064),this.add(c);let l=new Z(e,n);l.position.set(2.291,-.756,-2.621),l.rotation.set(0,-.286,0),l.scale.set(1.546,1.552,1.496),this.add(l);let u=new Z(e,n);u.position.set(-2.193,-.369,-5.547),u.rotation.set(0,.516,0),u.scale.set(3.875,3.487,2.986),this.add(u);let d=new Z(e,Df(50));d.position.set(-16.116,14.37,8.208),d.scale.set(.1,2.428,2.739),this.add(d);let f=new Z(e,Df(50));f.position.set(-16.109,18.021,-8.207),f.scale.set(.1,2.425,2.751),this.add(f);let p=new Z(e,Df(17));p.position.set(14.904,12.198,-1.832),p.scale.set(.15,4.265,6.331),this.add(p);let m=new Z(e,Df(43));m.position.set(-.462,8.89,14.52),m.scale.set(4.38,5.441,.088),this.add(m);let h=new Z(e,Df(20));h.position.set(3.235,11.486,-12.541),h.scale.set(2.5,2,.1),this.add(h);let g=new Z(e,Df(100));g.position.set(0,20,0),g.scale.set(1,.1,1),this.add(g)}dispose(){let e=new Set;this.traverse(t=>{t.isMesh&&(e.add(t.geometry),e.add(t.material))});for(let t of e)t.dispose()}};function Df(e){let t=new Re;return t.color.setScalar(e),t}var Of={size:[5,4,6],min:[-1.22,.19,-1.85],max:[1.34,2.72,1.35]},[kf,Af,jf]=Of.size,Mf=`
uniform highp sampler3D roomBounce;
vec3 bounceLobe(vec3 grid,float face){
  return texture(roomBounce,(grid+vec3(face*${kf}.,0.,0.))/vec3(${kf*6}.,${Af}.,${jf}.)).rgb;
}
vec3 sampleBounce(vec3 p, vec3 n){
  vec3 uv=clamp((p-vec3(${Of.min}))/(vec3(${Of.max})-vec3(${Of.min})),0.,1.);
  vec3 grid=uv*vec3(${kf-1}.,${Af-1}.,${jf-1}.)+.5;
  vec3 w=n*n;
  return w.x*bounceLobe(grid,n.x<0.?1.:0.)+w.y*bounceLobe(grid,n.y<0.?3.:2.)+w.z*bounceLobe(grid,n.z<0.?5.:4.);
}
`;function Nf(e){let t=new Me(new Uint16Array(4),1,1,1);t.format=ae,t.type=Ft,t.minFilter=t.magFilter=x,t.needsUpdate=!0;let n=kf*Af*jf*6*4,r,i,o=-1;function s(e){let a=Math.round(X.clamp(e,0,1)*128);if(!r||a===o)return;let s=t.image.data,c=a/128;for(let e=0;e<n;e++)s[e]=D.toHalfFloat(r[e]+i[e]*c);o=a,t.needsUpdate=!0}return a(e,`./objects/bounce.bin.gz`,e=>{if(e.length!==n*4)throw Error(`Incomplete irradiance probes`);let a=new Uint16Array(e.buffer,e.byteOffset,n*2);r=new Float32Array(n),i=new Float32Array(n);for(let e=0;e<n;e++)r[e]=D.fromHalfFloat(a[e]),i[e]=D.fromHalfFloat(a[n+e])-r[e];t.image={data:new Uint16Array(n),width:kf*6,height:Af,depth:jf}}),{texture:t,update:s}}var Pf={x:-.19,y:1.95,z:3.53,width:2.12,height:1.54},Ff=`
uniform vec4 doorAperture;
vec4 clipToGate(vec3 p,vec3 source,vec2 halfSize,float z,vec4 bounds){
  if(p.z>=z || source.z<=z)return vec4(-1.,-1.,1.,1.);
  float fraction=max(.0001,(z-p.z)/(source.z-p.z));
  vec2 center=mix(p.xy,source.xy,fraction);
  vec2 scale=1./(fraction*halfSize);
  return clamp((bounds-center.xyxy)*scale.xyxy,-1.,1.);
}
vec4 exposedSource(vec3 p,vec3 source,vec2 halfSize){
  vec4 leaf=clipToGate(p,source,halfSize,${Is.z},doorAperture);
  vec4 trim=clipToGate(p,source,halfSize,${en.z},vec4(${en.left},0.,${en.right},2.475));
  vec2 lo=max(leaf.xy,trim.xy);
  return vec4(lo,max(lo,min(leaf.zw,trim.zw)));
}
float landingTransmission(vec3 p,vec3 source,vec2 radius){
  vec4 cut=exposedSource(p,source,radius);
  vec2 span=.5*(cut.zw-cut.xy);
  return span.x*span.y;
}
`,If=`RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );`;function Lf(e,t,n,r,i,a,o,s,c,l,u){let f=uf(u,t),p,m;function h(){if(m)return;let n=new Nn(t),r=new Ef;p=n.fromScene(r,.04),m=new te({width:3*zf,height:4*zf},306),m.userData.probeRadiance=p.texture,e.environment=m,e.environmentIntensity=.052,r.dispose(),n.dispose()}e.add(new T(11585217,4797223,.12));function g(t,n,r,i,a,o,s){let c=new it(t,n,r,i);return c.position.set(...a),c.lookAt(d(...o)),s&&(c.userData.berthChannel=s),e.add(c),c}function _(t,n,r,i,a=!1){let o=new P(t,n,r,2);return o.position.set(...i),o.castShadow=a,e.add(o),o}function v(t,n,r,i,a,o,s){let c=new w(t,n,10,a,o,1.75);return c.position.set(...r),c.target.position.set(...i),c.userData.fixedSpot=!0,c.castShadow=!0,c.shadow.mapSize.set(s,s),c.shadow.bias=-25e-5,c.shadow.normalBias=.012,c.shadow.camera.near=.12,e.add(c,c.target),c}let y=g(16754278,2.8,1.69,.29,[-.17,2.3,-1.86],[-.18,.42,.1],`clothFixture.y`),b=g(16745029,8.1,.08,.8,[-.88,1.52,-1.87],[-.57,.9,-.16],`clothLight.y`),x=v(16757117,1.9,[-.84,1.65,-1.78],[-.4,.68,-.86],1.28,.7,1024);_(16750687,.075,3.15,[-.63,1.69,-1.72]).userData.berthChannel=`clothLight.y`,g(16748619,.83,.75,.74,[-1.32,1.19,-.19],[-.1,.94,-.4]);let S=6.7;function C(e,t,n){let r=(e+t)/2;return g(9231081,S,qu.width,t-e,[qu.x,r,qu.z],[0,r,qu.z],n)}let E=C(qu.sill,qu.division,`lowerWindowVisibility`);E.userData.blindAperture=l.aperture,v(11258062,3.5,[2.04,2.26,-.24],[-.97,.5,.42],.88,.55,1024);let D=g(5683142,6.45,Pf.width,Pf.height,[Pf.x,Pf.y,Is.z],[Pf.x,Pf.y,Is.z-1],`clothFixture.z`);D.name=`Service gallery through the doorway`,D.userData.aperture=c.aperture,D.userData.diffuseReturn=!0,g(16755840,.15,1.38,1.64,[-.1,1.5,1.96],[-.05,1.3,-1.75]),_(9620929,.042,.52,[1.14,1.06,-.27]),g(12563104,.22,.47,.69,[1.27,1.33,-1.55],[1.12,1.46,-2.08]),g(12693668,.39,1.05,.63,[-.22,.98,-.59],[-.21,.56,-1.48]),g(10668234,1.35,1.22,.64,[-.09,.93,.68],[-.11,.03,.29]).userData.diffuseReturn=!0,g(16753265,2.85,1.76,.5,[-.7,2.26,-.68],[-.93,2.89,-.61]),E.name=`Light from passing train`;let O=v(16768944,.075,[1.16,1.275,-1.08],[1.14,.87,-.76],.9,.69,512);v(7916508,12.1,[.3,2.54,2.66],[-.11,.015,2.23],.72,.38,512);let k=Nu;g(10871279,20,k.width,k.depth,[k.x,k.y-.006,k.z],[k.x,.09,2.46]).userData.doorRadius=[k.width/2,k.depth/2],_(4043197,5.2,6,[.45,1.7,4.42]).userData.doorRadius=[.34,.21],g(16758152,.71,.64,.95,[-1.21,1.47,.93],[-.77,1.25,1.55]);let A=_(4569038,2.7,5.1,[.21,1.82,3.23]);A.userData.doorRadius=[.31,.15];let j=Mu;g(12973311,45,j.width,j.height,[j.x,j.y,j.z],[j.x,j.y-Math.sin(j.tilt),j.z+Math.cos(j.tilt)]),g(16756093,2.65,.18,.76,[-.97,1.61,-1.84],[-1.36,1.4,-.71]),g(16746570,4.6,.088,.65,[-1.3,1.19,-.19],[-.92,1.05,-.57],`clothLight.w`),g(16756086,6.65,.31,.13,[-.68,.95,-1.65],[.58,.68,-1.15]),g(11719128,2.15,.39,.24,[-.29,.9,-.78],[-.95,.62,-1.53]),g(16749659,6.25,.23,.61,[-1.25,1.19,-.18],[-1.46,1.19,-.19]),g(9167856,9.7,.474,.074,[.17,.455,3.4],[.14,.024,2.67]).userData.doorRadius=[.237,.037];let M=C(qu.division,qu.head,`upperWindowVisibility`);M.name=`Platform sky through the blind blades`,g(16751725,4.4,.12,.54,[-1.06,1.28,-1.8],[.27,.62,-1.12]);let N=g(11132904,4.6,1.53,.24,[qu.x,1.48,.34],[0,1.48,.34],`clothLight.z`);N.name=`Carriage window strip`;let F=s.getObjectByName(`CRT phosphor plane`),I=g(2349804,7.5,Ml.width*s.scale.x,Ml.height*s.scale.y,F.getWorldPosition(d()).toArray(),F.localToWorld(d(0,0,1)).toArray(),`clothLight.x`);I.name=`CRT phosphor spill`,_(16742460,.37,1.55,[-1.292,1.15,-.18]).userData.berthChannel=`clothLight.w`,g(4767181,2.35,.72,.43,[.18,.47,1.77],[.1,.029,1.08]).userData.doorRadius=[.36,.215];let L=g(16741443,25,.055,.73,[-.89,1.53,-1.85],[-.89,1.53,-2.09]);g(12701889,3.55,.48,.16,[.7,1.17,.98],[1.18,.99,.93]);let R=g(16769463,0,.69,.27,[1.46,1.91,.28],[.574,.68,-.156],`clothLight.z`);R.name=`Window slit across the operator chair`;for(let[e,t]of[[y,1],[b,2],[L,2],[I,3]])e.userData.circuit=t,e.userData.ratedPower=e.intensity;let z=[E,M,N,R];for(let e of z)e.userData.trainPower=!0;let ee=new J(9165033),B=new J(10804956),V=e.getObjectByName(`Glazed coffee service`),H=e.getObjectByName(`Kanda shortwave receiver`),U=H?.position.x??0,ne=!1,re=-1/0,ie=0;return{tables:f,prepareStudioEnvironment:h,releaseStudioEnvironment(){m&&=(e.environment===m&&(e.environment=null),delete m.userData.probeRadiance,m.dispose(),p.dispose(),p=void 0)},tapCup(){re=ie},setTask:e=>{ne=e},update:(e,t)=>{let c=Ol(e),u=ys(e);i?.set(e,u.english,u.fault,u.power),y.intensity=2.8*u.power,I.intensity=6.8+1.4*El(e),O.intensity=ne?.62*c:.075,b.intensity=8.1*c,x.intensity=1.9*c,L.intensity=25*c,r&&(r.emissiveIntensity=3.8*c);let d=-1.2-t,f=X.smoothstep(d,ro[0]-.35,ro[0]+.72)*(1-X.smoothstep(d,ro[1]-.63,ro[1]+.4)),p=So(e,t);a.update(e,p),o.rotation.x=.095+.0022*p.roll,s.position.y=.884+24e-5*p.heave,s.rotation.z=75e-5*p.roll,ie=e;let m=1.8*Math.exp(-2.6*Math.max(0,e-re));n?.set(e,p.strength+m),V&&(V.position.x=38e-5*p.sway,V.position.z=23e-5*p.heave),H&&(H.position.x=U+27e-5*p.roll);let h=.5+.5*Math.cos(d*2*Math.PI/.651);E.color.copy(ee).lerp(B,f*.79),M.color.copy(E.color);let g=X.clamp(l.aperture.x,qu.sill,qu.head),_=g-qu.sill,v=qu.head-g;E.position.y=(qu.sill+g)/2,M.position.y=(g+qu.head)/2,E.height=Math.max(1e-4,_),M.height=Math.max(1e-4,v);let C=S+f*(.7+1.35*h);E.intensity=_>0?C:0,M.intensity=v>0?C:0,N.intensity=4.5+f*(7.9+2.2*h),R.intensity=f*(12.5+9.2*h),A.intensity=2.7+.08*Math.sin(e*.78)}}}function Rf(e,t){let n=[];e.traverse(e=>{e.isSpotLight&&e.castShadow&&(e.shadow.autoUpdate=!1,e.shadow.needsUpdate=!0,t.shadowMap.type===2&&wf(e.shadow,t.capabilities.maxTextureSize),n.push(xf(e)))});let r=new Map,i=0;function a(e){for(let t of n)t.include(e)}return()=>{i++;for(let e of n)e.begin();e.traverseVisible(e=>{if(!e.isMesh||!e.castShadow)return;let t=e.instanceMatrix?.version??0,n=r.get(e);if(n){if(n.frame=i,n.version===t&&n.matrix.equals(e.matrixWorld))return;a(n.box)}else n={matrix:new nt,box:new qe,frame:i},r.set(e,n);let o=e.isInstancedMesh?e:e.geometry;(!o.boundingBox||e.isInstancedMesh&&n.version!==t)&&o.computeBoundingBox(),n.version=t,n.matrix.copy(e.matrixWorld),n.box.copy(o.boundingBox).applyMatrix4(n.matrix),a(n.box)});for(let[e,t]of r)t.frame!==i&&(a(t.box),r.delete(e));for(let e of n)e.invalidate()&&(t.shadowMap.needsUpdate=!0)}}var zf=128;function Bf(e,t,n){let r=new Nn(t);return r.compileCubemapShader(),gf(e,n),r}function Vf(e,t,n,r,i){let a=new S(zf,{type:Ft}),o=new De(.04,55,a),s=e.getObjectByName(`Commuter train`);function c(){let n=s.visible;try{return s.visible=!1,i(o,t,e)}finally{s.visible=n}}o.position.set(0,1.34,-.35);let l;try{l=c()}finally{n()}let u=r??new Nn(t),f=u.fromCubemap(l);l!==a.texture&&l.dispose(),e.environment=f.texture,e.environmentIntensity=.64;let p=e.getObjectByName(`Glazed coffee service`);if(p){let t=d(ql.x,.953,ql.z);p.visible=!1,o.position.copy(t);try{l=c()}finally{p.visible=!0}let n=u.fromCubemap(l);l!==a.texture&&l.dispose();for(let e of p.children)e.material.envMap=n.texture,e.material.envMapIntensity=e.material.name===`Black coffee`?1.29:1.16,e.material.userData.reflectionOrigin=t;e.getObjectByName(`Bench oscilloscope`)?.traverse(e=>{e.material?.name===`CRT faceplate glass`&&(e.material.envMap=n.texture,e.material.envMapIntensity=1,e.material.userData.reflectionOrigin=t)})}pd(e,t,i),bo(e,t,u,i),dd(e,t,o,u,i),u.dispose(),a.dispose()}function Hf(e,t,n,{tables:r,prepareStudioEnvironment:a,releaseStudioEnvironment:o},s,c,u=Oa){u===Oa&&a(),gf(e,()=>Vf(e,t,o,c,u));let f=[],p=[],m=[];e.traverse(e=>{e.isRectAreaLight&&f.push(e),e.isPointLight&&p.push(e),e.isSpotLight&&m.push(e)});let h=f.findIndex(e=>e.userData.aperture),g=f[h];function _(){return p.map((e,t)=>{let n=e.userData.doorRadius;return n?`if (UNROLLED_LOOP_INDEX == ${t})
        pointLight.color*=landingTransmission(probePosition,vec3(${e.position.toArray().map(e=>e.toFixed(3)).join(`,`)}),vec2(${n.join(`,`)}));`:``}).join(`
`)}let v=p.map((e,t)=>{let n=e.userData.berthChannel||e.userData.doorRadius&&`clothFixture.z`;return n?`if (UNROLLED_LOOP_INDEX == ${t}) pointLight.color*=${n};`:``}).join(`
`),y=_()+`
#ifdef WOVEN_CLOTH
`+v+`
#endif`,b=f.flatMap((e,t)=>{let n=e.userData.doorRadius;return n?`if (i == ${t}) rectAreaLight.color *= landingTransmission(probePosition, vec3(${e.position.toArray().map(e=>e.toFixed(3)).join(`,`)}), vec2(${n.join(`,`)}));`:[]}).join(`
`),x=f.findIndex(e=>e.userData.blindAperture),S=f.findIndex(e=>e.name===`Platform sky through the blind blades`),C=f.findIndex(e=>e.name===`Carriage window strip`),w=f.findIndex(e=>e.name===`CRT phosphor spill`),T=f.findIndex(e=>e.name===`Window slit across the operator chair`),E=f.flatMap((e,t)=>e.userData.berthChannel?[{match:`i == `+t,channel:e.userData.berthChannel}]:[]),D=E.map(({match:e,channel:t},n)=>`${n?`else `:``}if (${e}) rectAreaLight.color *= ${t};`).join(`
`)+(E.length?`
else continue;`:`continue;`),O=f.flatMap((e,t)=>e.userData.diffuseReturn?[`i == `+t]:[]).join(` || `),k=new Set,A=df(e),j=new Set,M=sf(e,f,p,$a,m.every(e=>e.userData.fixedSpot&&e.castShadow&&!e.map)?m:[]),N=Tf(e),P=f.reduce((e,t,n)=>n<32&&!t.userData.berthChannel?(e|1<<n)>>>0:e,0),F=e=>(M.get(e)?.behind??[]).reduce((e,t)=>t<32?(e|1<<t)>>>0:e,e.defines?.WOVEN_CLOTH?P:0),I=e=>(M.get(e)?.distant??[]).reduce((e,t)=>t<32?(e|1<<t)>>>0:e,0);e.traverse(({material:e})=>{if(!e?.isMeshStandardMaterial)return;let{streetSteel:t,landingFinish:n,streetCounter:r,railFinish:i}=e.userData;(t||n||r||i?j:k).add(e)});let L=new Map;for(let e of[j,k]){let t=new Map;for(let n of e){let e=JSON.stringify([n.type,n.customProgramCacheKey(),n.defines,!!n.map,!!n.normalMap]),r=M.get(n)?.unlitSpots??[],i=t.get(e);i?i.slots=i.slots.filter(e=>r.includes(e)):(i={slots:r},t.set(e,i)),L.set(n,i)}}let R=pf(ff.replace(`pointLight = pointLights[ i ];`,`pointLight = pointLights[ i ];\n${y}`),p.length),z=pf(ff,p.length),ee=(e,t)=>{t.uniforms.distantPoints={value:I(e)},t.fragmentShader=`uniform highp uint distantPoints;
`+t.fragmentShader;let n=j.has(e)?z:R;return N(t,cf(n,`SPOT`,L.get(e).slots,m.length))},B=e=>`/`+L.get(e).slots.join(`,`);for(let e of j){let t=e.onBeforeCompile.bind(e),n=e.customProgramCacheKey();e.onBeforeCompile=(n,i)=>{t(n,i),n.uniforms.areaTables=r;let a=ee(e,n);n.uniforms.roomBackLights={value:F(e)};let o=mf(a,`
        prepareAreaLobes(geometryNormal,geometryViewDir,material);
        for (int i=0; i < roomLampCount; ++i) {
          #if NUM_RECT_AREA_LIGHTS == ${f.length}
            if (i < 32 && (roomBackLights & (1u << uint(i))) != 0u) continue;
          #endif
          rectAreaLight=roomLamp(i);
          ${If}
        }
      `);n.fragmentShader=`uniform highp uint roomBackLights;
`+n.fragmentShader.replace(`#include <lights_physical_pars_fragment>`,`#define STREET_AREA_LIGHTS
`+bf).replace(`#include <lights_fragment_begin>`,o),A(n)};let i=n+`-street-area-lights`+B(e);e.customProgramCacheKey=()=>i,e.needsUpdate=!0}let V=[1,2,3].map(e=>f.filter(t=>t.userData.circuit===e)),H=[...k].find(e=>e.userData.chairBase)?.userData.chairBase,U=lf(e,t,k,[g.userData.aperture,f[x].userData.blindAperture,...H?[H]:[]],f,V);for(let t of k){let a=e.userData.reflectionTrain&&(t.userData.reflectionOrigin||t.userData.railGloss);U.tagged.has(t)&&(t.defines={...t.defines,FIXED_RECEIVER:1});let o=s&&t.defines?.PROBED_ENAMEL&&O?`if (${O}) continue;`:``,c=F(t),u=t.onBeforeCompile.bind(t),p=t.customProgramCacheKey();t.onBeforeCompile=(p,m)=>{u(p,m),p.uniforms.roomBackLights={value:c},p.uniforms.reflectionOrigin={value:t.userData.reflectionOrigin??d(0,1.34,-.35)},p.uniforms.areaTables=r,Object.assign(p.uniforms,U.uniforms),p.uniforms.visibilityField={value:n},p.uniforms.doorAperture={value:g.userData.aperture},p.uniforms.blindOpening={value:f[x].userData.blindAperture},s&&(p.uniforms.roomBounce={value:s}),t.userData.contactAtlas&&(p.uniforms.contactAtlas={value:t.userData.contactAtlas}),t.userData.chairBase&&(p.uniforms.chairBase={value:t.userData.chairBase});let _=mf(ee(t,p).replace(`IncidentLight directLight;`,`IncidentLight directLight;
          #ifdef FIXED_RECEIVER
            if (receiverMode == 0 || receiverMode == 5) {
          #endif`).replace(`#if ( NUM_RECT_AREA_LIGHTS`,`
          #ifdef FIXED_RECEIVER
            }
          #endif
          #if ( NUM_RECT_AREA_LIGHTS`).replace(`RectAreaLight rectAreaLight;`,`
        #ifdef FIXED_RECEIVER
          vec4 storedLight = vec4(0.);
          if (receiverMode == 5 && surfaceTag > .5)
            storedLight = texelFetch(receiverImage,ivec3(ivec2(gl_FragCoord.xy),0),0);
          bool cached = receiverMode == 5 && surfaceTag > .5 && storedLight.a == floor(surfaceTag + .5);
          if (receiverMode > 0 && receiverMode < 5) {
            reflectedLight.directDiffuse = reflectedLight.directSpecular = vec3(0.);
            #ifdef USE_SHEEN
            sheenSpecularDirect = vec3(0.);
            #endif
          }
        #endif
        #ifdef LOCAL_SURFACE_LIGHT
          vec4 nearby=surfaceLight(probePosition,LOCAL_SURFACE_LIGHT);
        #elif defined(LOCAL_OBJECT_LIGHT)
          vec3 nearby=receiverLight;
        #endif
        #ifdef FIXED_RECEIVER
          if (!cached) {
        #endif
        prepareAreaLobes(geometryNormal,geometryViewDir,material);
        vec3 wn=inverseTransformDirection(normal,viewMatrix);
        vec4 lightVisibility=roomVisibility(probePosition+wn*.047);
        float railY=clamp(blindOpening.x,${qu.sill},${qu.head});
        #ifdef WOVEN_CLOTH
          // Each baked zone accounts for static obstructions such as the
          // meter and sill. Blend by the height of each zone in the aperture.
          float lowerWindowVisibility=mix(clothLight.z,clothFixture.x,
            max(0.,railY-${qu.division})/max(.0001,railY-${qu.sill}));
          float upperWindowVisibility=mix(clothFixture.x,clothLight.z,
            max(0.,${qu.division}-railY)/max(.0001,${qu.head}-railY));
        #endif
        RectAreaLight rectAreaLight;`),`
      for (int i = 0; i < roomLampCount; ++i) {
        #if NUM_RECT_AREA_LIGHTS == ${f.length}
          if (i < 32 && (roomBackLights & (1u << uint(i))) != 0u) continue;
        #endif
        ${o}
        rectAreaLight = roomLamp(i);
        if (all(equal(rectAreaLight.color,vec3(0.)))) continue;
        // Opening the gallery door clips and moves its emitter. Test that source
        // against its projected rectangle below. All other footprints are final.
        if (i != ${h} && !roomLampFacesSurface(rectAreaLight, geometryPosition, geometryNormal)) continue;
        ${b}
        if (i == ${S}) {
          float upperMid=.5*(railY+${qu.head});
          rectAreaLight.color*=bladeTransmission(probePosition,upperMid);
        } else if (i == ${C} || i == ${T}) {
          float beamY = i == ${C} ? 1.48 : 1.91;
          float beamHeight = i == ${C} ? .24 : .27;
          float clearShare=clamp((railY-beamY)/beamHeight+.5,0.,1.);
          rectAreaLight.color*=mix(bladeTransmission(probePosition,beamY),1.,clearShare);
        }
        if (i == ${h}) {
          vec4 gate=exposedSource(probePosition,vec3(${Pf.x},${Pf.y},${Pf.z}),vec2(${Pf.width/2},${Pf.height/2}));
          vec2 center=.5*(gate.xy+gate.zw), span=.5*(gate.zw-gate.xy);
          rectAreaLight.position+=viewMatrix[2].xyz*${Pf.z-Is.z};
          rectAreaLight.color*=1.-step(${Is.z},probePosition.z);
          rectAreaLight.position+=center.x*rectAreaLight.halfWidth+center.y*rectAreaLight.halfHeight;
          rectAreaLight.color*=step(.00001,min(span.x,span.y));
          rectAreaLight.halfWidth*=max(.00001,span.x);
          rectAreaLight.halfHeight*=max(.00001,span.y);
          if (!roomLampFacesSurface(rectAreaLight, geometryPosition, geometryNormal)) continue;
        }
        if (i == ${T}) {
          // Project the slit along the ray from the carriage to the chair.
          // The source subtends a wider penumbra on the more distant floor.
          vec3 fromChair=probePosition-vec3(.574,.68,-.156);
          float band=dot(fromChair,vec3(.48,-.70,1.));
          float spread=.071+.27*(1.-smoothstep(.04,1.04,probePosition.y));
          float overlap=max(0.,min(.088,band+spread)-max(-.088,band-spread));
          // This source represents light already through the blind. The
          // exterior and the aluminium blades are upstream of its aperture.
          float afterBlind=1.-smoothstep(${f[T].position.x-.015},${f[T].position.x},probePosition.x);
          rectAreaLight.color *= afterBlind*overlap/(2.*spread);
        }
        #if defined(LOCAL_SURFACE_LIGHT) || defined(LOCAL_OBJECT_LIGHT)
          #if defined(LOCAL_SURFACE_LIGHT) && LOCAL_SURFACE_LIGHT == 0
            if (i == ${w}) rectAreaLight.color *= nearby.a;
            else
          #endif
          if (i == ${x} || i == 6 || i == ${C} || i == ${S} || i == 22)
            rectAreaLight.color *= mix(.035,1.,nearby.b);
          else if (i == 0 || i == 1 || i == 2 || i == 14 || i == 15 || i == 16 || i == 20)
            rectAreaLight.color *= mix(.035,1.,nearby.g);
          else rectAreaLight.color *= mix(.08,1.,nearby.r);
        #endif
        #ifdef WOVEN_CLOTH
          ${D}
        #else
          if (i == 0) rectAreaLight.color *= mix(.09,1.,lightVisibility.g);
          else if (i == 1) rectAreaLight.color *= mix(.11,1.,lightVisibility.b);
          #if !defined(LOCAL_OBJECT_LIGHT) && (!defined(LOCAL_SURFACE_LIGHT) || LOCAL_SURFACE_LIGHT == 1)
            else if (i == ${x} || i == ${S} || i == ${C})
              rectAreaLight.color *= lightVisibility.r;
          #endif
        #endif
        #if defined(USE_CLEARCOAT) && defined(LOCAL_SURFACE_LIGHT) && LOCAL_SURFACE_LIGHT == 0
          vec3 priorSpecular = reflectedLight.directSpecular;
        #endif
        addVisibleAreaLight(rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, material, reflectedLight);
        #if defined(USE_CLEARCOAT) && defined(LOCAL_SURFACE_LIGHT) && LOCAL_SURFACE_LIGHT == 0
          if (i == ${w}) {
            // A tube has a bright centre and dim corners. Locate the mirror
            // ray on the emitting face, then average its field over the lobe.
            vec3 a=rectAreaLight.halfWidth,b=rectAreaLight.halfHeight;
            vec3 plane=cross(a,b), ray=reflect(-geometryViewDir,geometryNormal);
            float denom=dot(ray,plane);
            if(abs(denom)>.000001){
              float travel=dot(rectAreaLight.position-geometryPosition,plane)/denom;
              if(travel>0.){
                vec3 onFace=geometryPosition+travel*ray-rectAreaLight.position;
                vec2 halfSize2=vec2(dot(a,a),dot(b,b));
                vec2 uv=clamp(vec2(dot(onFace,a),dot(onFace,b))/halfSize2,-1.,1.);
                float field=.14+2.12*exp2(-2.55*dot(uv,uv));
                float footprint=2.*travel*material.clearcoatRoughness*material.clearcoatRoughness;
                float resolved=halfSize2.y/(halfSize2.y+footprint*footprint);
                reflectedLight.directSpecular=priorSpecular+
                  (reflectedLight.directSpecular-priorSpecular)*mix(1.,field,resolved);
              }
            }
          }
        #endif
      }
      #ifdef FIXED_RECEIVER
        }
      #endif
      `);p.fragmentShader=`#ifdef LOCAL_SURFACE_LIGHT
          uniform sampler2D contactAtlas;
          ${l}
        #elif defined(LOCAL_OBJECT_LIGHT)
          varying vec3 receiverLight;
        #endif
        #ifdef FIXED_RECEIVER
         uniform int receiverMode;
         uniform highp sampler2DArray receiverImage;
         uniform vec3 circuitPower;
         varying float surfaceTag;
         #endif
         uniform highp uint roomBackLights;
         uniform vec3 blindOpening;
         float bladeTransmission(vec3 p,float sourceY){
           float slope=(sourceY-p.y)/max(.01,${qu.x}-p.x);
           return clamp(1.-abs(blindOpening.y-slope*blindOpening.z),0.,1.);
         }`+Ff+i+`
`+p.fragmentShader.replace(`#include <lights_fragment_begin>`,_).replace(`#include <lights_physical_pars_fragment>`,bf).replace(`#include <aomap_fragment>`,`
        #include <aomap_fragment>
        #ifdef PINE_NEEDLES
          reflectedLight.indirectDiffuse*=mix(.32,1.,nearby.r);
          reflectedLight.indirectSpecular*=mix(.36,1.,nearby.r);
        #elif defined(LOCAL_SURFACE_LIGHT) || defined(LOCAL_OBJECT_LIGHT)
          reflectedLight.indirectDiffuse*=mix(.035,1.,nearby.r);
          reflectedLight.indirectSpecular*=mix(.045,1.,nearby.r);
          reflectedLight.directDiffuse*=mix(.38,1.,nearby.r);
          reflectedLight.directSpecular*=mix(.46,1.,nearby.r);
        #endif
        #if defined(PINE_BARK) || defined(PINE_NEEDLES)
          // Light returned by the warm cabinet top and the window-facing wall.
          vec3 pineNormal = inverseTransformDirection(normal,viewMatrix);
          float windowFacing = .18 + .82*max(0.,dot(pineNormal,normalize(vec3(1.,.6,.38))));
          float cabinetFacing = .12 + .88*max(0.,dot(pineNormal,normalize(vec3(.52,-.64,.37))));
          vec3 pineBounce = vec3(.35,.44,.48)*windowFacing + vec3(.60,.31,.13)*cabinetFacing;
          #ifdef PINE_NEEDLES
            // The return from the cabinet and window passes through the
            // same shoots as the incident light before reaching this needle.
            pineBounce *= nearby.r * mix(nearby.g,nearby.b,windowFacing);
            // Light crosses the thin tips even when the illuminated facet
            // faces away. Use the measured path through the surrounding pad.
            pineBounce += vec3(.32,.45,.22) * nearby.b * (.85-.56*windowFacing);
          #endif
          reflectedLight.indirectDiffuse += material.diffuseColor * pineBounce;
        #endif
        #ifdef WOVEN_CLOTH
          reflectedLight.indirectDiffuse*=clothLight.x;
          reflectedLight.indirectSpecular*=clothLight.x;
          #ifdef USE_SHEEN
            sheenSpecularIndirect*=clothLight.x;
          #endif
        #else
          float localAO = roomVisibility(probePosition+inverseTransformDirection(normal,viewMatrix)*.045).a;
          reflectedLight.indirectDiffuse*=mix(.27,1.0,smoothstep(.22,.85,localAO));
          reflectedLight.indirectSpecular*=mix(.45,1.,smoothstep(.19,.81,localAO));
        #endif
        #if defined(FIXED_RECEIVER) && NUM_RECT_AREA_LIGHTS > 0
          if (receiverMode > 0 && receiverMode < 5) {
            vec3 power = reflectedLight.directDiffuse + reflectedLight.directSpecular;
            #ifdef USE_SHEEN
              power += sheenSpecularDirect / (1. - .157 * max3(material.sheenColor));
            #endif
            gl_FragColor = vec4(power,floor(surfaceTag + .5));
            return;
          }
          if (cached) {
            ivec2 pixel = ivec2(gl_FragCoord.xy);
            reflectedLight.directSpecular += storedLight.rgb
              + texelFetch(receiverImage,ivec3(pixel,1),0).rgb * circuitPower.x
              + texelFetch(receiverImage,ivec3(pixel,2),0).rgb * circuitPower.y
              + texelFetch(receiverImage,ivec3(pixel,3),0).rgb * circuitPower.z;
          }
        #endif
      `),p.vertexShader=`#ifdef LOCAL_OBJECT_LIGHT
          attribute vec3 contactLight;
          varying vec3 receiverLight;
        #endif
        #ifdef FIXED_RECEIVER
          attribute float receiverTag;
          varying float surfaceTag;
        #endif
        varying vec3 probePosition;
`+p.vertexShader.replace(`#include <project_vertex>`,`#include <project_vertex>
          #ifdef FIXED_RECEIVER
            surfaceTag=receiverTag;
          #endif
          probePosition=(modelMatrix*vec4(transformed,1.)).xyz;
          #ifdef LOCAL_OBJECT_LIGHT
            receiverLight=contactLight;
          #endif
          `);let v=un.envmap_physical_pars_fragment.replace(`vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec`,`
        vec3 p=probePosition;
        if(all(greaterThan(p,vec3(-1.45,0.,-2.1)))&&all(lessThan(p,vec3(1.58,2.95,1.56)))){
          vec3 boundary=mix(vec3(-1.45,0.,-2.1),vec3(1.58,2.95,1.56),step(vec3(0.),reflectVec));
          vec3 intersects=(boundary-p)/(reflectVec+vec3(.000001));
          float t=min(intersects.x,min(intersects.y,intersects.z));
          if(reflectionOrigin.x>.9 && reflectVec.y<-.001){
            float bench=(.878-p.y)/reflectVec.y;
            vec3 hit=p+bench*reflectVec;
            if(bench>0. && hit.x>.78 && hit.x<1.59 && hit.z>-1.38 && hit.z<1.42)t=min(t,bench);
          }
          reflectVec=normalize(p+t*reflectVec-reflectionOrigin);
        }
        vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec`);t.userData.benchView&&(Object.assign(p.uniforms,t.userData.benchView),v=ms+v.replace(`vec3 p=probePosition;`,`vec3 incidentRay=reflectVec;vec3 p=probePosition;`).replace(`return envMapColor.rgb * envMapIntensity;`,`return enamelReflection(envMapColor.rgb*envMapIntensity,p,incidentRay,roughness);`)),a&&(p.uniforms.reflectionTrain={value:e.userData.reflectionTrain.texture},p.uniforms.railTravel=e.userData.reflectionTrain.travel,v=ts+v.replace(`vec3 p=probePosition;`,`vec3 enteringRay=reflectVec;vec3 p=probePosition;`).replace(`return envMapColor.rgb * envMapIntensity;`,`return windowReflection(envMapColor.rgb,p,enteringRay,roughness)*envMapIntensity;`)),s&&(v=Mf+v.replace(`vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );`,`if(all(greaterThan(probePosition,vec3(-1.50,-.03,-2.14))) && all(lessThan(probePosition,vec3(1.61,2.97,1.60))))
               return sampleBounce(probePosition+worldNormal*.04,worldNormal);
             $&`)),p.fragmentShader=`uniform vec3 reflectionOrigin;
varying vec3 probePosition;
`+p.fragmentShader.replace(`#include <envmap_physical_pars_fragment>`,v),A(p)};let m=(a?`moving-window-`:``)+p+B(t)+(s?`room-bounce`:`room-probe`);t.customProgramCacheKey=()=>m,t.needsUpdate=!0}return U}function Uf(t,n,r,i=u(r),a=!1){let o=new K;o.name=`Fixed room fittings`,t.add(o);let s=[],c=new m(o,s),{m:l,file:d,scans:f,textures:h}=lu(r,n.capabilities.getMaxAnisotropy()),g=Xl(t,l);p(r,g,`tea-light.bin.gz`,`contactLight`);let v=Us(t,l);nn(c,l);let y=new K;y.name=`Bed frame`,t.add(y);let b=new m(y);Qt(b,l),b.finish();let x=Ks(t,l,f),S=ol(t,l,d,()=>h.inspect(`fridge`)),C=hu(t,r,f.rough_linen,f.fleece,a);ju(t,l);let w=Du(c,t,l),T=Kl(t,l,w.receiver),E=gl(t,l,f.corduroy),D=tf(c,t,l,r,f),O=qs(t,l,r);rf(c,l),af(c,l),c.finish();let k=new Re({colorWrite:!1});function A(e,n,r){let i=new Z(new Ae(...n),k);i.name=e+` interior`,i.position.set(...r),i.layers.set(4),i.renderOrder=-10001,t.getObjectByName(e).add(i)}A(`Kanda service laptop`,[.321,.016,.203],[0,.012,0]),A(`Hinged terminal display`,[.315,.188,.013],[0,.099,0]),A(`Bench oscilloscope`,[.471,.244,.316],[0,.1605,-.02]);let j=new Z(e(s),k),M=Mo(s);for(let e of s)e.dispose();j.name=`Opaque room interiors`,j.layers.set(4),j.renderOrder=-1e4,t.add(j);let N=E.parent;_(r,l,t,N.parent);let P=Fc(t,l,r),F=tl(t,l,d,f.rough_linen),I=Lf(t,n,g.userData.surfaceMotion,l.berthTube,l.sign.userData.display,{update:(e,t)=>T.update(e,t,w.tuned(e))},E,t.getObjectByName(`Bench oscilloscope`),v,D.blinds,r);return{textures:h,refineBedding:C,solidWalls:M,field:i,library:F,games:P,keyring:x,fridge:S,finds:O,finishes:l,terminal:T,swivel:N,worktop:l.worktop,door:v,radio:w,rail:D,lights:I,file:d,scans:f}}var Wf=[96,192,112],Gf={min:[-1.45,0,-2.1],size:[3.03,2.96,3.66]},Kf=`
uniform highp sampler3D suspendedLight;
${Qu}
// Dust scatters the station lights forward through the slats. Use the same
// direction as the light-field bake for the haze and the resolved motes.
float windowScatter(vec3 sightline){
  const float g=.52;
  float cosine=dot(sightline,normalize(vec3(1.,.47,-.39)));
  float d=1.+g*g-2.*g*cosine;
  return min(1.65,.08+.55*(1.-g*g)/(d*sqrt(d)));
}
vec2 airLight(vec3 p){
  vec3 uv=(p-vec3(${Gf.min.map(e=>e.toFixed(3))}))/vec3(${Gf.size.map(e=>e.toFixed(3))});
  vec2 light=texture(suspendedLight,clamp(uv,0.,1.)).rg;
  light*=light;
  if(light.x>.0001)light.x*=stationAperture(p);
  return light;
}`;async function qf(e,t){let n;try{let{default:e}=await Ut(async()=>{let{default:e}=await import(`./air-volume.worker-DGYBOpR6.js`);return{default:e}},[],import.meta.url);return n=new e,await new Promise((e,r)=>{n.onmessage=({data:t})=>e(t),n.onerror=r,n.onmessageerror=r,n.postMessage({visibility:t,paneZ:Zt.z,stationSlope:Xu})})}catch{let t=await Lt(e.resolveURL(`./objects/air-light.columns.gz`));return s(t,Wf[0],Wf[1],2)}finally{n?.terminate()}}function Jf(e){let t=new Me(new Uint8Array(2),1,1,1);return t.format=St,t.type=be,t.minFilter=t.magFilter=x,t.unpackAlignment=1,t.needsUpdate=!0,{field:u(e,async n=>{let r=await qf(e,n),[i,a,o]=Wf;if(r.length!==i*a*o*2)throw Error(`Incomplete air light field`);t.image={data:r,width:i,height:a,depth:o},t.needsUpdate=!0}),airField:t}}function Yf(){let e=new qe(new q(Zt.x,Zt.y,Zt.z),new q(Zt.x,Zt.y+Zt.height,Zt.z+Zt.width)).expandByScalar(.01),t=new qe(new q(3.61,1.265+qa,0),new q(5.39,3.49+qa,0)),n=new nt,r=new z;return(i,a)=>(n.multiplyMatrices(i.projectionMatrix,i.matrixWorldInverse),r.setFromProjectionMatrix(n),t.min.z=a+ro[0],t.max.z=a+ro[1],r.intersectsBox(e)||r.intersectsBox(t))}function Xf(e){return Array.from({length:e},(e,t)=>{let n=t+.5,r=t*2.399963,i=Math.sqrt(n);return`vec3(${[Math.cos(r)*i,Math.sin(r)*i,n*.583333%1-.5].map(e=>e.toFixed(10)).join(`,`)})`}).join(`,
`)}var Zf=`
varying vec2 uv0;
uniform sampler2D source,depthImage,rainField;
uniform mat4 invProjection,projection,world;
uniform vec2 pixel;
uniform float trainZ;
void main(){
  float d=texture2D(depthImage,uv0).r;
  vec4 view=invProjection*vec4(uv0*2.-1.,d*2.-1.,1.);
  vec3 p=view.xyz/view.w;
  vec3 hit=(world*vec4(p,1.)).xyz;
  float radius=0.;
  // A field of unresolved droplets spreads transmitted light over an angular
  // cone. A surface touching the glass stays sharp, even in a cloudy patch.
  vec3 eye=world[3].xyz;
  float glassT=(${Zt.x}-eye.x)/(hit.x-eye.x+.000001);
  if(glassT>0. && glassT<1.){
    vec3 glassPoint=mix(eye,hit,glassT);
    vec2 sheet=glassPoint.zy-vec2(${Zt.z},${Zt.y});
    vec2 size=vec2(${Zt.width},${Zt.height});
    if(all(greaterThan(sheet,vec2(0.))) && all(lessThan(sheet,size))){
      vec2 edge=min(sheet,size-sheet);
      float seal=1.-smoothstep(.025,.25,min(edge.x,edge.y));
      float cloud=.5+.27*sin(sheet.x*7.8+.6*sin(sheet.y*9.))+.20*sin(sheet.y*10.7+sheet.x*2.6);
      vec4 runoff=texture2D(rainField,sheet/size);
      float haze=(.14+.45*seal+.46*smoothstep(.25,.87,cloud))*(1.-smoothstep(.08,.62,runoff.a));
      float scatter=.010*haze*(1.-glassT)*projection[1][1]*.5/pixel.y;
      radius=min(14.,length(vec2(radius,scatter)));
    }
  }
  vec2 travel=vec2(0.);
  if(hit.x>3.61 && hit.x<5.39 && hit.y>${1.265+qa} && hit.y<${3.49+qa} && hit.z>trainZ+${ro[0]} && hit.z<trainZ+${ro[1]}){
    // The camera retains its 1/48-second photographic exposure
    // as the presentation rate changes. Static rails and the window frame stay resolved.
    vec3 motion=transpose(mat3(world))*vec3(0.,0.,${Ya}/48.);
    vec4 shutter=projection*vec4(p+motion,1.);
    travel=shutter.xy/shutter.w*.5+.5-uv0;
  }
  vec3 color=texture2D(source,uv0).rgb;
  float samples=1.;
  if(radius>.28 || dot(travel/pixel,travel/pixel)>.24){
    int taps=radius<.9 && length(travel/pixel)<.85 ? 4 : 10;
    // Integrate overlapping footprints over the lens. Sampling individual
    // pinpoints leaves multiple sharp copies of a defocused wire.
    float footprint=max(1.,max(radius,length(travel/pixel)*.36)*.48);
    float lod=log2(footprint);
    const vec3 pattern[10]=vec3[10](${Xf(10)});
    vec2 discScale=radius*pixel*inversesqrt(float(taps));
    for(int j=0;j<10;j++){
      if(j>=taps)break;
      vec2 disc=pattern[j].xy*discScale;
      float exposure=pattern[j].z;
      vec2 q=clamp(uv0+disc+travel*exposure,0.,1.);
      float sd=texture2D(depthImage,q).r;
      float allow=1.-smoothstep(.00036,.0019,d-sd);
      // Mips smooth subpixel normals, while depth guards keep an in-focus
      // silhouette out of the farther blur circle.
      float localLod=lod*(1.-smoothstep(.00033,.0018,abs(d-sd)));
      color+=textureLod(source,q,localLod).rgb*allow;samples+=allow;
    }
  }
  gl_FragColor=vec4(color/samples,1.);
}`;function Qf(e,t,n,r,i,a){let o=.024,s=.5*o*t,c=(1-i)/Math.max(.1,r)+i/.43,l=s+(.024-s)*i,u=2.4-.75*i,d=.5*n*l*l/(o*u*Math.max(.2,1-l*c));e.set(c,d*(a?1:i),.019*n)}var $f=`
varying vec2 uv0;
uniform sampler2D image;
void main(){
  vec2 size=vec2(textureSize(image,0));
  vec4 centre=textureLod(image,uv0,0.);
  float radius=abs(centre.a);
  vec3 result=centre.rgb;
  if(radius>.65){
    const vec3 disc[16]=vec3[16](${Xf(16)});
    int taps=radius<2.5?6:16;
    vec2 spread=radius/(sqrt(float(taps))*size);
    // Each tap integrates a patch of the pupil. Overlapping patches keep a
    // small moving lamp continuous as it travels between sample positions.
    float lod=max(0.,log2(radius*1.75/sqrt(float(taps))));
    vec3 sum=vec3(0.);
    float total=0.;
    for(int i=0;i<16;i++){
      if(i>=taps)break;
      vec2 uv=uv0+disc[i].xy*spread;
      vec4 tap=textureLod(image,uv,lod);
      // A sharp foreground edge cannot scatter its colour far into the background.
      float separation=max(0.,centre.a-tap.a);
      float weight=1.-smoothstep(1.,3.+abs(tap.a),separation);
      sum+=tap.rgb*weight;
      total+=weight;
    }
    if(total>.001)result=mix(result,sum/total,smoothstep(.65,1.5,radius));
  }
  gl_FragColor=vec4(result,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #ifdef TONE_MAPPING
    float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    gl_FragColor.rgb+=(grain-.5)/255.;
  #endif
}`,ep=`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,tp=`float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`,np=`
${Kf}
${tp}
vec3 volume(vec3 eye,vec3 dir,float hit){
  // Integrate only inside the room and only as far as the nearest opaque surface.
  vec3 inv=1./(sign(dir)*max(abs(dir),vec3(.00001))+vec3(.0000001));
  vec3 a=(vec3(-1.448,.025,-2.09)-eye)*inv,b=(vec3(1.57,2.941,1.55)-eye)*inv;
  vec3 low=min(a,b),high=max(a,b);
  float begin=max(0.,max(low.x,max(low.y,low.z))),end=min(hit,min(high.x,min(high.y,high.z)));
  if(end<=begin)return vec3(0.);
  // Short rays end at the near casing, chair or bedding. Sample at least
  // four times per slat pitch along its normal until the 36-tap budget.
  float span=end-begin;
  float acrossSlats=abs(dir.y-.47*dir.x);
  int steps=int(clamp(ceil(span*max(18.,acrossSlats*75.)),3.,36.));
  float stepSize=span/float(steps);
  vec3 sky=vec3(.19,.33,.39)*(.48*railLight*windowScatter(dir));
  vec3 lamp=vec3(.47,.18,.069)*(.52*tubeVoltage);
  vec3 p=eye+dir*(begin+stepSize*hash(gl_FragCoord.xy)),increment=dir*stepSize,light=vec3(0.);
  // Both density waves advance by a constant phase along this ray.
  // Advance their sines together without two transcendental calls per tap.
  vec2 phase=vec2(p.z*4.6+p.y*3.2+time*.16,p.x*7.-p.z*2.1-time*.20);
  vec2 phaseStep=vec2(increment.z*4.6+increment.y*3.2,increment.x*7.-increment.z*2.1);
  vec2 gain=2.*cos(phaseStep),previous=sin(phase-phaseStep),current=sin(phase);
  for(int i=0;i<36;i++){
    if(i>=steps)break;
    vec2 beam=airLight(p);
    if(max(beam.x,beam.y)>.009){
      float air=.84+dot(current,vec2(.11,.05));
      light+=(sky*beam.x+lamp*beam.y)*air*stepSize;
    }
    p+=increment;
    vec2 nextValue=gain*current-previous;
    previous=current;
    current=nextValue;
  }return light;
}`,rp=`
float vapourNoise(vec3 p){
  vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  vec2 a=i.xy+vec2(19.,43.)*i.z, b=a+vec2(19.,43.);
  vec2 fz=vec2(
    mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y),
    mix(mix(hash(b),hash(b+vec2(1,0)),f.x),mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y));
  return mix(fz.x,fz.y,f.z);
}
float exhaust(vec3 origin,vec3 dir,float depth,vec3 vent,float tick){
  vec3 p=origin-vent,inv=1./(dir+vec3(.000001));
  vec3 a=(vec3(-.82,0.,-.80)-p)*inv,b=(vec3(1.86,3.2,.97)-p)*inv;
  vec3 lo=min(a,b),hi=max(a,b);
  float start=max(0.,max(lo.x,max(lo.y,lo.z))),end=min(depth,min(hi.x,min(hi.y,hi.z)));
  if(end<=start)return 0.;
  float stepSize=(end-start)/8.,sum=0.;
  for(int i=0;i<8;i++){
    vec3 q=p+dir*(start+(float(i)+.5)*stepSize);
    float h=q.y, spread=.12+.23*h;
    vec2 center=vec2(.14*h*h+.07*sin(h*2.5-tick),.12*sin(h*2.-tick*.65)*h);
    vec3 flow=vec3(q.x*2.1,h*1.5-tick*.48,q.z*2.1);
    float ripple=vapourNoise(flow)+.44*vapourNoise(flow*2.3);
    float weight=exp(-1.65*dot(q.xz-center,q.xz-center)/(spread*spread));
    sum+=weight*smoothstep(.28,1.12,ripple)*(1.-smoothstep(.55,3.2,h))*stepSize;
  }return 1.-exp(-1.1*sum);
}`;function ip(e,t,n,r,i,a,o,s,c,l){let u=Co(n,matchMedia(`(prefers-reduced-motion: reduce)`).matches),d={type:Ft,format:ae,minFilter:x,magFilter:x,depthBuffer:!1},f=new ze(1,1,{...d,depthBuffer:!0,minFilter:Be,generateMipmaps:!0});f.depthTexture=new M(1,1,Se);let p=new ze(1,1,d),m=new ze(1,1,d),h=new ze(1,1,d),g=new _e(2,2),_=new Z(g),v=new Mt(-1,1,1,-1,0,1),y=new O;y.add(_);let b=(e,t)=>new Ot({uniforms:e,vertexShader:ep,fragmentShader:t,depthWrite:!1,depthTest:!1}),S=b({image:{value:null},focus:{value:0}},`
    varying vec2 uv0; uniform sampler2D image; uniform float focus;
    void main() {
      gl_FragColor = vec4(texture2D(image, uv0).rgb * (1.-.28*focus), 1.);
    }`),C=b(S.uniforms,`
    varying vec2 uv0; uniform sampler2D image;
    void main() { gl_FragColor = texture2D(image, uv0); }`),w,T=!1,E,D=b({image:{value:null}},`
    varying vec2 uv0; uniform sampler2D image;
    ${tp}
    void main() {
      gl_FragColor = texture2D(image, uv0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb += (hash(gl_FragCoord.xy) - .5) / 255.;
    }`),k=b({source:{value:f.texture},axis:{value:new V},threshold:{value:1}},`
    varying vec2 uv0;uniform sampler2D source;uniform vec2 axis;uniform float threshold;
    vec3 sampleLight(vec2 u){vec3 c=textureLod(source,u,0.).rgb;float v=max(c.r,max(c.g,c.b));return c*mix(1.,smoothstep(.82,2.35,v),threshold);}
    void main(){vec3 c=sampleLight(uv0)*.227027;
    c+=(sampleLight(uv0+axis*1.384615)+sampleLight(uv0-axis*1.384615))*.316216;
    c+=(sampleLight(uv0+axis*3.230769)+sampleLight(uv0-axis*3.230769))*.070270;gl_FragColor=vec4(c,1.);}`),A=new ze(1,1,{...d,count:2}),j=A.textures[1];j.type=re,j.format=Ke,j.minFilter=j.magFilter=ke;let N=b({depthImage:{value:f.depthTexture},invProjection:{value:n.projectionMatrixInverse},projection:{value:n.projectionMatrix},world:{value:n.matrixWorld},suspendedLight:{value:r},stationBlades:{value:c},time:{value:0},railLight:{value:1},tubeVoltage:{value:1}},`
    varying vec2 uv0;uniform sampler2D depthImage;
    uniform mat4 invProjection,projection,world;uniform float time,railLight,tubeVoltage;
    layout(location = 1) out highp float sampleDepth;
    ${np}
    vec3 surfaceAt(ivec2 texel){
      ivec2 size=textureSize(depthImage,0);
      texel=clamp(texel,ivec2(0),size-1);
      float depth=texelFetch(depthImage,texel,0).r;
      vec2 uv=(vec2(texel)+.5)/vec2(size);
      // The room lens is perspective, including its off-axis inspection views.
      vec2 slope=(uv*2.-1.)*vec2(invProjection[0].x,invProjection[1].y)+invProjection[3].xy;
      float inverseDepth=invProjection[2].w*(depth*2.-1.)+invProjection[3].w;
      return vec3(slope,-1.)/inverseDepth;
    }
    vec3 surface(vec2 uv){return surfaceAt(ivec2(uv*vec2(textureSize(depthImage,0))));}
    // Each normal uses exact centers of full-resolution depth texels. Picking
    // the derivative with the lower extrapolation error preserves silhouettes.
    vec3 tangentAt(ivec2 center,ivec2 stepSize,vec3 p){
      vec3 right=surfaceAt(center+stepSize),left=surfaceAt(center-stepSize);
      float errRight=abs(p.z-(2.*right.z-surfaceAt(center+2*stepSize).z));
      float errLeft=abs(p.z-(2.*left.z-surfaceAt(center-2*stepSize).z));
      return errRight<errLeft?right-p:p-left;
    }
    float horizon(vec3 p){
      ivec2 center=ivec2(uv0*vec2(textureSize(depthImage,0)));
      vec3 x=tangentAt(center,ivec2(2,0),p),y=tangentAt(center,ivec2(0,2),p);
      vec3 n=cross(x,y);
      if(dot(n,n)<1e-17)return 1.;
      vec3 normal=normalize(n);
      if(dot(normal,-p)<0.)normal=-normal;
      vec2 radius=vec2(projection[0][0],projection[1][1])*.14/max(.08,-p.z);
      float total=0.;
      for(int j=0;j<6;j++){
        float angle=float(j)*1.047198+.32;
        vec2 offset=vec2(cos(angle),sin(angle))*radius;float raised=0.;
        for(int k=1;k<=3;k++){
          float r=float(k)*.29;vec3 h=surface(uv0+offset*r*r)-p;
          float dist=max(.0001,length(h));raised=max(raised,max(0.,dot(normal,h)/dist-.075)*(1.-smoothstep(.06,.32,dist)));
        }
        total+=raised;
      }
      return clamp(1.-total*.12,.55,1.);
    }
    void main(){vec3 p=surface(uv0),dir=normalize(mat3(world)*p);
      sampleDepth=p.z;
      gl_FragColor=vec4(volume(world[3].xyz,dir,length(p)),horizon(p));
    }`),P=Yf(),I=new ze(1,1,d),L=b({source:{value:f.texture},depthImage:{value:f.depthTexture},rainField:{value:o.texture},projection:{value:n.projectionMatrix},invProjection:{value:n.projectionMatrixInverse},world:{value:n.matrixWorld},pixel:{value:new V},trainZ:{value:0}},Zf),R=b({image:{value:null}},$f),z,ee=0,B,H=matchMedia(`(prefers-reduced-motion: reduce)`),U=b({...s,projection:{value:n.projectionMatrix},fisheye:{value:0},aperture:{value:new q},vapourTime:{value:0},transportMap:{value:A.texture},transportDepth:{value:j},transportSize:{value:new V},glass:{value:i},roomRadiance:{value:t.environment},rainField:{value:o.texture},capIndex:{value:o.caps.index},capShapes:{value:o.caps.profiles},source:{value:I.texture},depthImage:{value:f.depthTexture},bloom:{value:h.texture},invProjection:{value:n.projectionMatrixInverse},world:{value:n.matrixWorld}},`
    varying vec2 uv0;uniform float fisheye;uniform vec3 aperture;
    vec2 lensUv(){vec2 n=uv0*2.-1.;return .5+.5*n*(1.+fisheye*dot(n,n)*.5)/(1.+fisheye);}
    #define uv0 lensUv()
    uniform sampler2D source,depthImage,bloom;uniform mat4 invProjection,world;
    uniform sampler2D glass,transportMap,transportDepth,rainField;uniform mat4 projection;uniform vec2 transportSize;
    uniform sampler2D roomRadiance;
    #define ENVMAP_TYPE_CUBE_UV
    #define CUBEUV_TEXEL_WIDTH (1./float(textureSize(roomRadiance,0).x))
    #define CUBEUV_TEXEL_HEIGHT (1./float(textureSize(roomRadiance,0).y))
    #define CUBEUV_MAX_MIP log2(float(textureSize(roomRadiance,0).y)*.25)
    #include <cube_uv_reflection_fragment>
    ${tp}
    uniform float vapourTime;
    ${Vo}
    ${rn}
    ${rp}
    vec4 transportAt(float z){
      vec2 texel=uv0*transportSize-.5,blend=fract(texel),base=floor(texel);
      vec4 sum=vec4(0.);float weight=0.;
      for(int j=0;j<2;j++)for(int i=0;i<2;i++){
        vec2 offset=vec2(float(i),float(j)),uv=(base+offset+.5)/transportSize;
        float tapZ=texture2D(transportDepth,uv).r;
        vec2 w=mix(1.-blend,blend,offset);
        float k=w.x*w.y*exp(-abs(tapZ-z)*24./max(1.,-z));
        sum+=texture2D(transportMap,uv)*k;weight+=k;
      }
      return weight>.0001?sum/weight:texture2D(transportMap,uv0);
    }
    // Restrict transmission to rays which still hit the far side of the pane.
    // The window frame and foreground instrument should never bleed into glass.
    vec3 throughGlass(vec2 q,vec3 fallback,vec4 air){
      q=clamp(q,.001,.999);
      float d=texture2D(depthImage,q).r;
      vec4 v=invProjection*vec4(q*2.-1.,d*2.-1.,1.);
      vec3 hit=(world*vec4(v.xyz/v.w,1.)).xyz;
      return hit.x>1.57?textureLod(source,q,0.).rgb*air.a+air.rgb:fallback;
    }
    vec2 projectPane(vec3 p){
      vec4 v=projection*vec4(transpose(mat3(world))*(p-world[3].xyz),1.);
      return v.xy/v.w*.5+.5;
    }
    void main(){
      float d=texture2D(depthImage,uv0).r;vec4 v=invProjection*vec4(uv0*2.-1.,d*2.-1.,1.);v.xyz/=v.w;
      vec3 dir=normalize(mat3(world)*v.xyz);vec3 c=textureLod(source,uv0,0.).rgb;
      vec3 lightHalo=texture2D(bloom,uv0).rgb;
      // Refraction is sampled at the world-space intersection with the wet pane.
      vec3 eye=world[3].xyz;
      float wt=(${Zt.x}-eye.x)/(dir.x+.000001);
      vec3 pane=eye+dir*wt;
      vec2 panePoint=pane.zy-vec2(${Zt.z},${Zt.y});
      // The rail district lies behind the pane. Apply its haze to incident
      // street radiance before the nearer water bends and reflects it.
      float hit=length(v.xyz),outsideLength=0.;
      float inverseDistance=1./max(.04,-v.z);
      if(wt>0. && wt<hit && pane.y>1.04 && pane.y<2.58 && pane.z>${Zt.z} && pane.z<${Zt.z+Zt.width})outsideLength=hit-wt;
      float ft=(1.63-eye.z)/(dir.z+.000001);vec3 door=eye+dir*ft;
      if(dir.z>0. && ft>0. && ft<hit && abs(door.x+.13)<.78 && door.y>0. && door.y<2.44)outsideLength=max(outsideLength,hit-ft);
      float moist=1.-exp(-min(16.,outsideLength)*.087);
      vec3 mist=mix(vec3(.035,.088,.109),vec3(.052,.158,.206),smoothstep(-.12,.59,dir.y));
      float exteriorTransmittance=1.-moist*.62;
      vec3 exteriorScatter=mist*(1.-exteriorTransmittance);
      // Rain between the near rail and the far platform catches the station
      // fluorescents. Stop at the first surface, including a passing coach.
      float yardNear=(2.75-eye.x)/(dir.x+.000001);
      float yardFar=(8.2-eye.x)/(dir.x+.000001);
      float enterYard=max(0.,min(yardNear,yardFar));
      float leaveYard=min(hit,max(yardNear,yardFar));
      if(leaveYard>enterYard){
        vec3 mid=eye+dir*(.5*(enterYard+leaveYard));
        float lamps=exp(-.006*(mid.z+15.)*(mid.z+15.));
        float height=exp(-.28*abs(mid.y-2.3));
        float litRain=1.-exp(-min(12.,leaveYard-enterYard)*.079*lamps*height);
        exteriorScatter=mix(exteriorScatter,vec3(.14,.45,.61),litRain);
        exteriorTransmittance*=1.-litRain;
      }
      // Cool mist beyond the near downpipe catches the platform batten.
      // Integrate only the part of that air in front of opaque scenery.
      float hitZ=eye.z+dir.z*hit;
      if(min(eye.z,hitZ)<6.12 && max(eye.z,hitZ)>2.59){
        vec3 inv=1./(dir+vec3(.000001));
        vec3 a=(vec3(-1.68,1.05,2.59)-eye)*inv,b=(vec3(1.5,3.12,6.12)-eye)*inv;
        vec3 lo=min(a,b),hi=max(a,b);
        float enter=max(0.,max(lo.x,max(lo.y,lo.z))),leave=min(hit,min(hi.x,min(hi.y,hi.z)));
        if(leave>enter){
          vec3 middle=eye+dir*.5*(enter+leave);
          vec2 delta=middle.xy-vec2(${Mu.x},${Mu.y});
          float wash=exp(-.62*delta.x*delta.x-.83*delta.y*delta.y);
          float fog=1.-exp(-.18*(leave-enter)*(.46+.54*wash));
          exteriorScatter=mix(exteriorScatter,vec3(.073,.240,.29)*(.68+.32*wash),fog);
          exteriorTransmittance*=1.-fog;
        }
      }
      if(hit>7. && dir.y>-.1){
        float steam=exhaust(eye,dir,hit,vec3(-.1,8.18,14.96),vapourTime)
                   +exhaust(eye,dir,hit,vec3(10.45,7.22,3.03),vapourTime);
        float plume=min(.70,steam*.80);
        exteriorScatter=mix(exteriorScatter,vec3(.38,.49,.51),plume);
        exteriorTransmittance*=1.-plume;
      }
      c=c*exteriorTransmittance+exteriorScatter;
      vec2 panePixel=fwidth(panePoint);
      float pixelMetres=max(length(dFdx(panePoint)),length(dFdy(panePoint)));
      if(wt>0. && wt<length(v.xyz) && all(greaterThan(panePoint,vec2(0.))) && all(lessThan(panePoint,vec2(${Zt.width},${Zt.height})))){
        vec3 drop=texture2D(glass,vec2(pane.z,pane.y)*1.19).rgb;
        vec2 paneUV=panePoint/vec2(${Zt.width},${Zt.height});
        vec4 moving=texture2D(rainField,paneUV);
        vec3 cap=windowBead(panePoint,paneUV,pixelMetres);
        vec4 exterior=vec4(exteriorScatter,exteriorTransmittance);
        float head=cap.b;
        float sweptFilm=max(0.,moving.a-.52*moving.b);
        float sweep=clamp(sweptFilm+.52*head,0.,1.);
        drop=mix(vec3(.5,.5,0.),drop,1.-.88*sweep);
        // Gravity elongates the water film vertically. Convert millimetres on
        // this particular window into screen offsets for the current viewpoint.
        vec2 down=projectPane(pane-vec3(0.,.011,0.))-uv0;
        vec2 side=projectPane(pane+vec3(0.,0.,.009))-uv0;
        float runoff=.5+.5*sin(pane.z*24.+.7*sin(pane.y*2.5)+sin(pane.z*6.3));
        float shelter=1.-smoothstep(1.97,2.53,pane.y);
        float coverage=.36+.64*shelter*(.36+.64*smoothstep(.13,.77,runoff));
        vec3 incident=texture2D(bloom,clamp(uv0-down*1.4,.002,.998)).rgb;
        // A film left by a runner bends the scene on either side of its channel.
        float film=clamp(sweep-.51*head,0.,1.);
        float wet=smoothstep(.10,.82,drop.b)*coverage;
        if(film+wet>.025){
          vec2 bend=(side*(drop.r-.5)-down*(drop.g-.5))*1.6;
          bend+=(side*moving.r-down*moving.g)*4.8;
          c=mix(c,throughGlass(uv0+bend,c,exterior),clamp(.31*wet+.81*film,0.,.88));
        }
        if(head>.035){
          // Enter the planar glass-water layer, then leave through the convex
          // cap. Follow the outgoing ray to the depth of the actual street.
          vec2 slope=cap.rg;
          vec3 normal=normalize(vec3(1.,slope.y*.92,slope.x*.92));
          vec3 waterRay=refract(dir,vec3(-1.,0.,0.),1./1.333);
          vec3 outgoing=refract(waterRay,-normal,1.333);
          vec3 transmitted=c;
          if(dot(outgoing,outgoing)>.5){
            float travel=clamp(length(v.xyz)-wt,.09,3.8);
            vec2 sampleUV=projectPane(pane+outgoing*travel);
            vec2 border=min(sampleUV,1.-sampleUV);
            float visible=smoothstep(.002,.052,min(border.x,border.y));
            vec2 q=mix(uv0,sampleUV,visible);
            // A curved meniscus maps one display pixel to a finite patch of
            // the street. Integrate that patch where magnification is highest.
            vec2 span=clamp(pixelMetres*max(.1,length(slope))*vec2(3.7,2.6),vec2(.0002),vec2(.005));
            transmitted=.4*throughGlass(q,c,exterior)+.2*(throughGlass(q+span,c,exterior)
              +throughGlass(q+vec2(-span.x,.28*span.y),c,exterior)+throughGlass(q+vec2(.16*span.x,-span.y),c,exterior));
          }
          float fresnel=.021+.979*pow(1.-clamp(dot(normal,waterRay),0.,1.),5.);
          if(dot(outgoing,outgoing)<.5)fresnel=.78;
          float upper=clamp(normal.y+.48,0.,1.);
          vec3 reflected=mix(vec3(.012,.026,.032),vec3(.46,.79,.98),upper)+incident*.85;
          c=mix(c,mix(transmitted,reflected,fresnel),min(.97,head));
          vec3 lightDir=normalize(vec3(-.32,.9,-.24));
          float sparkle=pow(max(0.,dot(reflect(waterRay,normal),lightDir)),13.);
          c+=head*sparkle*(vec3(.35,.58,.73)+incident*1.05);
        }
        float rim=smoothstep(.11,.34,.53-drop.g+.27*(drop.r-.5))*drop.b;
        c+=rim*(vec3(.052,.094,.113)+min(incident,vec3(2.4))*.46);
        // Smaller drops stay pinned between runs. Evaluate their silhouettes
        // in metres so the pane keeps the same droplets from all three marks.
        const float beadFrequency=76.;
        vec2 grid=panePoint*beadFrequency;
        grid+=vec2(.58*sin(pane.y*9.+.7*sin(pane.z*6.)),.45*sin(pane.z*12.));
        vec2 cell=floor(grid);
        vec3 seed=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
        seed+=dot(seed,seed.yxz+33.33);
        vec3 jitter=fract((seed.xxy+seed.yzz)*seed.zyx);
        vec2 centre=.16+.68*jitter.xy;
        vec2 local=(fract(grid)-centre)*vec2(1.,.84+.22*jitter.y);
        float distribution=.5+.25*sin(pane.z*14.3+1.7*sin(pane.y*12.1))
                      +.25*sin(pane.y*25.1+pane.z*3.8);
        float deposit=smoothstep(.15,.83,distribution);
        float r=(.048+.109*jitter.z*jitter.z)*(.66+.66*deposit);
        vec2 px=max(vec2(.001),panePixel*beadFrequency);
        // Preserve integrated brightness as a glint becomes smaller than a
        // pixel. At grazing angles the pixel spans more glass horizontally.
        vec2 radii=sqrt(vec2(r*r)+.18*px*px);
        vec2 unit=local/radii;
        float distanceToCentre=length(unit);
        float area=min(1.,r*r/(radii.x*radii.y));
        float edge=clamp(dot(abs(unit)/max(.05,distanceToCentre),px/radii)*.5,.08,.85);
        float fill=(1.-smoothstep(1.-edge,1.+edge,distanceToCentre))*area;
        float facing=smoothstep(.04,.78,runoff+jitter.x*.31);
        float site=fract(jitter.z*19.37+jitter.x*5.81);
        float exposed=(.48+.52*facing)*smoothstep(.31,.61,site+.42*deposit)*(1.-sweep)*(1.-head);
        // A bead images bright sky in a small silver crescent and the dark
        // underside of the sill on its opposite edge.
        vec2 glint=(unit-vec2(-.22,.34))*vec2(1.35,1.88);
        float crown=exp(-dot(glint,glint));
        float lip=smoothstep(.16,.86,-unit.y)*smoothstep(.30,.83,distanceToCentre);
        float backlight=smoothstep(.012,.17,dot(c,vec3(.2126,.7152,.0722)));
        float glintAngle=fract(jitter.y*13.7+jitter.z*3.1);
        vec3 skylight=vec3(.76,1.10,1.30)*(.48+.65*backlight)*(.53+.85*glintAngle);
        // The bead and its reflected glint lie on the pane; the transmitted
        // station lights retain the depth of the scenery behind it.
        float paneCoverage=max(head,max(fill*exposed,wet*.3));
        inverseDistance=mix(inverseDistance,1./max(.04,-v.z*wt/hit),paneCoverage);
        c+=fill*exposed*((skylight+incident*1.35)*crown-.45*c*lip);
        // Light from the carriage diffuses into the mist around each bay.
        // A draining channel and the nearby frames keep their dark edges.
        c+=lightHalo*(.11+.42*deposit)*(1.-sweep)*(1.-head);
        // The inner glass surface reflects the room in front of the wet outer
        // surface. Project to the room walls so the reflection tracks the sash
        // as the operator leans towards it.
        if(dir.x>0.){
          vec3 ray=vec3(-dir.x,dir.yz);
          vec3 wall=mix(vec3(-1.45,.0,-2.1),vec3(1.58,2.95,1.56),step(vec3(0.),ray));
          vec3 along=(wall-pane)/(ray+vec3(.000001));
          float distanceToWall=max(0.,min(min(along.x,along.y),along.z));
          vec3 fromProbe=pane+distanceToWall*ray-vec3(0.,1.34,-.35);
          vec3 roomLight=textureSize(roomRadiance,0).x>1 ? textureCubeUV(roomRadiance,fromProbe,.10).rgb : vec3(.04,.06,.08);
          float cosine=clamp(dir.x,0.,1.);
          float fresnel=.042+.958*pow(1.-cosine,5.);
          // Snell's law limits the path through the green-edged sheet even
          // at grazing incidence. The area outside the casing stays untreated.
          float thickness=inversesqrt(1.-(1.-cosine*cosine)/(1.52*1.52));
          vec3 transmission=exp(-thickness*vec3(.092,.017,.033));
          c=mix(c*transmission,roomLight,fresnel);
        }
      }
      if (torchPower > .002) {
        vec3 surface = eye + dir*hit;
        vec3 n = cross(dFdx(surface),dFdy(surface));
        float incidence = abs(dot(n,-torchAxis)) / max(length(n),.00000001);
        float spill = torchAt(surface) * (.35+.65*incidence);
        c += vec3(1.,.91,.78) * (.0035+.14*sqrt(clamp(c,0.,1.))) * spill;
      }
      vec4 local=transportAt(v.z);c=c*local.a+local.rgb+lightHalo*.15;
      float luma=dot(c,vec3(.2126,.7152,.0722));
      // Lower the interior by a third of a stop. Ease off at the bright
      // end so the window tubes and phosphor still light the night scene.
      float exposure=exp2(mix(-.33,-.08,smoothstep(.22,1.25,luma)));
      c*=exposure*mix(.80,1.,smoothstep(.01,.16,luma))*(1.-.09*dot(uv0-.5,uv0-.5));
      float coc=clamp((aperture.x-inverseDistance)*aperture.y,-aperture.z,aperture.z);
      gl_FragColor=vec4(c,aperture.y>0.?coc:1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #ifdef TONE_MAPPING
        gl_FragColor.rgb+=(hash(gl_FragCoord.xy)-.5)/255.;
      #endif
    }`);return{prime(){let t=e.getRenderTarget(),n=_.material;try{e.setRenderTarget(f);for(let t of[N,L,k])_.material=t,e.compile(y,v);e.setRenderTarget(E??null),_.material=U,e.compile(y,v),E&&(e.setRenderTarget(null),_.material=D,e.compile(y,v))}finally{_.material=n,e.setRenderTarget(t)}},resize(e,t,n=1){let r=Math.max(1,Math.round(e*n)),i=Math.max(1,Math.round(t*n));n<1?(E??=new ze(r,i,d),E.setSize(r,i),D.uniforms.image.value=E.texture):E&&=(E.dispose(),D.uniforms.image.value=null),z?.setSize(r,i),I.setSize(r,i),L.uniforms.pixel.value.set(1/r,1/i),f.setSize(r,i),A.setSize(Math.ceil(r/2.7),Math.ceil(i/2.7)),U.uniforms.transportSize.value.set(A.width,A.height),p.setSize(Math.ceil(r/4),Math.ceil(i/4)),m.setSize(p.width,p.height),h.setSize(p.width,p.height)},holdFrame(){let{width:t,height:n}=e.domElement;w&&w.image.width===t&&w.image.height===n||(w?.dispose(),w=new F(t,n),w.magFilter=w.minFilter=x,S.uniforms.image.value=w),e.copyFramebufferToTexture(w),T=!1},releaseFrame(){w?.dispose(),w=S.uniforms.image.value=null,T=!1},present(t){S.uniforms.focus.value=t,_.material=T?C:S,e.render(y,v),t===1&&!T&&(e.copyFramebufferToTexture(w),T=!0)},render(r,i,o){let s=e.autoClear;u.begin(So(r,i));try{o||a(r),o||l(n,f.width,f.height,r);let s=P(n,i);e.setRenderTarget(f),f.texture.generateMipmaps=s,e.render(t,n),e.autoClear=!1,N.uniforms.time.value=r,N.uniforms.tubeVoltage.value=Ol(r),N.uniforms.railLight.value=.94+.08*Math.cos(i*1.14),_.material=N,e.setRenderTarget(A),e.render(y,v),L.uniforms.trainZ.value=i,U.uniforms.fisheye.value=n.userData.fisheye??0,U.uniforms.roomRadiance.value=t.environment,s&&(_.material=L,e.setRenderTarget(I),e.render(y,v));let c=s?I.texture:f.texture;U.uniforms.source.value=c,_.material=k;let u=k.uniforms;u.source.value=c,u.threshold.value=1,u.axis.value.set(2/f.width,0),e.setRenderTarget(p),e.render(y,v),u.source.value=p.texture,u.threshold.value=0,u.axis.value.set(0,1.5/p.height),e.setRenderTarget(m),e.render(y,v),u.source.value=m.texture,u.axis.value.set(1.5/p.width,0),e.setRenderTarget(h),e.render(y,v);let g=Number(!!n.userData.reading),b=B===void 0?0:Math.max(0,r-B);B=r,ee=H.matches?g:X.damp(ee,g,12,b),Math.abs(ee-g)<.002&&(ee=g);let x=!!n.userData.depthOfField;Qf(U.uniforms.aperture.value,n.projectionMatrix.elements[5],f.height,n.userData.focus??3.8,ee,x);let S=x||ee>0;S&&!z?(z=new ze(f.width,f.height,{...d,minFilter:Be,generateMipmaps:!0}),R.uniforms.image.value=z.texture):!S&&z&&(z.dispose(),z=R.uniforms.image.value=null),_.material=U,U.uniforms.vapourTime.value=r,e.setRenderTarget(z??E??null),e.render(y,v),z&&(_.material=R,e.setRenderTarget(E??null),e.render(y,v)),E&&(e.setRenderTarget(null),_.material=D,e.render(y,v))}finally{f.texture.generateMipmaps=!0,e.autoClear=s,u.end()}}}}function ap(e,t,n,r){let i=f(967),a=[],o=[];for(let e=0;e<2800;e++)a.push(i()*2.91-1.39,.11+i()*2.69,i()*3.54-2.02),o.push(.33+1.55*i()**3.4);let s=new _t;s.setAttribute(`position`,new U(a,3)),s.setAttribute(`radius`,new U(o,1));let c=new Ot({uniforms:{...n,time:{value:0},suspendedLight:{value:t},stationBlades:{value:r}},transparent:!0,depthWrite:!1,blending:2,vertexShader:`
        ${Kf}
      ${Vo}
      attribute float radius;
      uniform float time;
      varying vec3 scatter;
      varying float phase,softness;
      void main(){
        phase=position.z*11.93+position.y*9.25+radius*3.17;
        vec3 p=position;
        p.x+=.045*sin(time*.21+phase)+.014*cos(time*.46+position.y*5.);
        p.z+=.046*cos(time*.14+phase);
        p.y=.12+mod(position.y+time*(.009+.004*radius)+.024*sin(time*.26+phase),2.67);
        vec2 beam=airLight(p);
          float border=smoothstep(.12,.24,p.y)*(1.-smoothstep(2.64,2.79,p.y));
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        softness=1.-smoothstep(.15,1.05,-v.z);
        gl_PointSize=clamp(radius*4.25/max(.39,-v.z)+softness*2.,1.35,8.5);
        float phaseWeight=windowScatter(normalize(p-cameraPosition));
        scatter=border*(vec3(.30,.27,.21)*torchAt(p)+vec3(.026,.025,.022)+vec3(1.16,1.62,1.95)*beam.x*phaseWeight+
          vec3(1.43,.85,.36)*beam.y)*(.35+.46*radius)*(.83+.17*sin(phase+time*.33));
      }`,fragmentShader:`
      varying vec3 scatter;varying float phase,softness;
      void main(){
        vec2 p=gl_PointCoord-.5;float a=phase;
        p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
        float r=length(p*vec2(1.09,.91));
        float coverage=(1.-smoothstep(.028,.50,r))*(1.-.48*softness);
        gl_FragColor=vec4(scatter,coverage);
      }`}),l=new j(s,c);return l.name=`Dust in the window and tube light`,e.add(l),e=>{c.uniforms.time.value=e}}var op={value:0};function sp(e,t,n,r,i){n=Math.min(2,n);let a=new ge,o=-e/2,s=-t/2;a.moveTo(o+n,s),a.lineTo(o+e-n,s),a.quadraticCurveTo(o+e,s,o+e,s+n),a.lineTo(o+e,s+t-n),a.quadraticCurveTo(o+e,s+t,o+e-n,s+t),a.lineTo(o+n,s+t),a.quadraticCurveTo(o,s+t,o,s+t-n),a.lineTo(o,s+n),a.quadraticCurveTo(o,s,o+n,s);let c=new Z(new N(a,12),new Re({color:r,transparent:!0,opacity:i,visible:i!==0,depthTest:!1,depthWrite:!1,toneMapped:!1}));if(i){c.material.opacity*=.7;let n=new Z(c.geometry,new Ot({uniforms:{hudTime:op,bounds:{value:new V(e/2,t/2)}},vertexShader:`varying vec2 pos;
        void main() { pos = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,fragmentShader:`varying vec2 pos; uniform vec2 bounds; uniform float hudTime;
        void main() {
          vec2 edge = bounds - abs(pos);
          float margin = min(edge.x, edge.y);
          float grain = fract(sin(dot(floor(gl_FragCoord.xy),vec2(23.37,79.13)))*12754.7);
          float row = floor(pos.y + bounds.y);
          float fault = step(.982,fract(hudTime*.133)) * step(.58,fract(row*.31));
          float raster = .5+.5*cos((pos.y+fault)*3.14159);
          float rim = 1.-smoothstep(.18,.8,margin);
          float corner = 1.-smoothstep(4.,9.,max(edge.x,edge.y));
          float score = (1.-smoothstep(.1,.47,abs(margin-2.1))) * corner;
          float sweep = exp(-fract(row/164. + hudTime*.125)*42.);
          float light = (.24+.46*corner)*rim + .24*score + .023*raster + .009*grain + sweep*.045;
          gl_FragColor = vec4(vec3(.56,.79,.67), light*(.68+.32*grain)*(1.-.6*fault));
        }`,blending:2,transparent:!0,toneMapped:!1,depthTest:!1,depthWrite:!1}));n.raycast=()=>{},c.add(n)}return c}function cp(e,t=10.5,n=`#c7d5c9`){let r=Math.ceil(t*(e.length+2)),i=t*2.1,a=c(Math.ceil(r*3),Math.ceil(i*3),(r,i,a)=>{r.font=`400 `+t*3+`px "JetBrains Mono",monospace`,r.textAlign=`center`,r.textBaseline=`middle`,r.fillStyle=n,r.fillText(e,i/2,a*.51)});return new Z(new _e(r,i),new Re({map:a,blending:2,transparent:!0,toneMapped:!1,depthTest:!1,depthWrite:!1}))}function lp(e,t,n){let r=new O,i=new Mt(0,1,1,0,.01,20);i.position.z=10,r.add(n.mesh);let a=new K,o=new K,s=new K;r.add(a,o,s);function l(e,t,n,r,i){t.position.set(n,r,i),t.renderOrder=i*100;for(let e of t.children)e.renderOrder=t.renderOrder+.5;return e.add(t),t}let u=[64,77,57,66,66],d=u.reduce((e,t)=>e+t,0);l(a,sp(d+5,27,2,726804,.92),0,0,.1);let f=[...document.querySelectorAll(`[data-view]`),document.querySelector(`#sound`),document.querySelector(`#help`)],p=[],m=[],h=[],g=-d/2;for(let[e,t]of u.entries()){let n=g+t/2;g+=t;let r=l(a,sp(t-2,21,1,5531224,.73),n,0,.2);if(e===3)for(let e of[`Sound off`,`Sound on`])h.push(l(a,cp(e,10.5),n,0,.3));else l(a,cp(f[e].textContent,10.5),n,0,.3);let i=l(a,sp(t,43,2,0,0),n,0,.4);i.userData.button=f[e],p.push(i),m.push(r)}let _=document.querySelector(`#instructions`),v;function y(){function t(e,t){e.userData.button=t,p.push(e),U(e)}l(o,sp(294,261,2,791827,.94),0,-25,.1),[`Room 07 · Kanda`,`Drag to look · WASD or arrows to walk`,`Hover chair to sit · click laptop to type`,`Scroll for lens · click the bed to sit`,`E sit / type · Esc back · 1–3 angles · L laptop`].forEach((e,t)=>l(o,cp(e,t?10:11.5,t?`#dedbd0`:`#fff0ce`),0,73-t*15,.2));let n=document.querySelector(`#circuit`),r=l(o,sp(145,24,12,4868413,1),62,-46,.2),i=[l(o,cp(`Switch on task light`,11),62,-46,.3),l(o,cp(`Switch off task light`,11),62,-46,.3)];t(r,n);let a=l(o,sp(105,24,12,4868413,1),-71,-46,.2);l(o,cp(`Inspect laptop`,11),-71,-46,.3),t(a,document.querySelector(`#inspect-station`));let s=document.querySelector(`#camera-focus`);t(l(o,sp(145,24,2,3490620,1),62,-15,.2),s);let c=[`Focus: sharp`,`Focus: cinema`].map(e=>l(o,cp(e,11),62,-15,.3));t(l(o,sp(105,24,2,3490620,1),-71,-15,.2),document.querySelector(`#blind-control`)),l(o,cp(`Blinds [B]`,11),-71,-15,.3);for(let[e,n,r,i]of[[`[~] Radio`,`#radio-control`,-71,105],[`[F] Use object`,`#interact-control`,62,145]]){let a=l(o,sp(i,21,1,2503981,.7),r,-73,.2);l(o,cp(e,10),r,-73,.3),t(a,document.querySelector(n))}for(let[e,n,r,i]of[[`Skill library`,`#inspect-library`,-71,105],[`Open field manual`,`#read-volume`,62,145]])t(l(o,sp(i,20,1,3490620,1),r,-94,.2),document.querySelector(n)),l(o,cp(e,10),r,-94,.3);let u=[],d=[];for(let[e,n]of[..._.querySelectorAll(`button[data-graphics]`)].entries()){let r=(e-2)*54,i=l(o,sp(51,24,2,3490620,1),r,-138,.2);t(i,n),u.push(i),l(o,cp(n.textContent,10),r,-138,.3)}for(let e of[`Ultra`,`High`,`Medium`,`Low`]){let t=l(o,cp(`Graphics · `+e,10,`#dedbd0`),0,-116,.3);d.push([e,t])}return function(){c.forEach((e,t)=>e.visible=t===Number(s.getAttribute(`aria-pressed`)===`true`));for(let[t,n]of d)n.visible=e.dataset.graphics===t;for(let e of u)e.material.color.setHex(e.userData.button.getAttribute(`aria-pressed`)===`true`?6717804:e.userData.button===B?4676944:3490620);let t=n.getAttribute(`aria-pressed`)===`true`;i[0].visible=!t,i[1].visible=t}}let b=document.querySelector(`#leave-object`),x=document.querySelector(`#object-status`),S=c(1044,108,()=>{}),C=l(s,sp(300,25,2,791827,.93),0,0,0),w=l(s,new Z(new _e(300,31),new Re({map:S,blending:2,transparent:!0,toneMapped:!1,depthTest:!1,depthWrite:!1})),0,0,.1),T=l(s,sp(88,42,2,0,0),104,0,.4);T.userData.button=b,p.push(T);let E=new K;r.add(E);function D(e,t,n){let r=l(E,sp(n,26,2,1121046,.86),0,0,.2);r.userData.button=t;let i=cp(e,11);i.renderOrder=30,r.add(i);let a=l(E,sp(n,42,2,0,0),0,0,.4);return a.userData.button=t,r.userData.hit=a,p.push(a),r}let k=D(`[E] Laptop`,document.querySelector(`#use-terminal`),91),A=D(`Stand up`,b,69),j=D(f[4].textContent,f[4],72),M,N=0;new MutationObserver(()=>{N=performance.now()+4200}).observe(x,{childList:!0,characterData:!0,subtree:!0});function P(){let t=b.hidden?``:b.textContent,n=x.textContent||(e.dataset.mode===`terminal`?`Kanda terminal · 接続中`:``);s.visible=a.visible&&!!(t||n&&performance.now()<N),T.visible=!!t;let r=n+` / `+t+(B===b);if(!s.visible||r===M)return;M=r;let i=S.image.getContext(`2d`);i.setTransform(3,0,0,3,0,0),i.clearRect(0,0,348,36),i.font=`400 12px "JetBrains Mono",monospace`;let o=i.measureText(n||`Room 07`).width;C.scale.x=t?1:Math.min(1,(o+16)/348),i.fillStyle=`#cbd9c9`,i.textAlign=t?`left`:`center`,i.fillText(n||`Room 07`,t?9:174,22,t?231:330),t&&(i.fillStyle=B===b?`#456a59`:`#223e30`,i.fillRect(246,6,97,24),i.textAlign=`center`,i.fillStyle=`#dedcc7`,i.fillText(t,294,22)),i.textAlign=`left`,w.material.map.needsUpdate=!0}let F=new dt,I=new V,L=1,R=1;function z(){L=e.clientWidth,R=e.clientHeight,i.right=L,i.top=R,i.updateProjectionMatrix();let t=Math.min(1,(L-14)/349);E.position.set(0,R-23*t,0),E.scale.setScalar(t),k.position.x=54,A.position.x=L/t-120,j.position.x=L/t-45;for(let e of[k,A,j])e.userData.hit.position.x=e.position.x;a.scale.setScalar(t);let r=Math.min(t,Math.max(0,R-52)/262);o.scale.setScalar(r),n.resize(L,R),s.scale.setScalar(t),s.position.set(L/2,R-24,0),a.position.set(L/2,26,0),o.position.set(L/2,48+155*r,0)}let ee=matchMedia(`(prefers-reduced-motion: reduce)`),B,H=[];function U(e){e.userData.rest=e.material.color.clone(),H.push(e)}for(let e of[k,A,j])U(e);function te(){let t=!n.open&&!document.body.classList.contains(`clean`);o.visible=t&&!_.hidden,E.visible=t&&!o.visible&&e.dataset.mode===`seat`,a.visible=t&&!E.visible,P(),o.visible&&(v??=y(),v());let r=f[3].getAttribute(`aria-pressed`)===`true`;h[0].visible=!r,h[1].visible=r,f.forEach((e,t)=>{m[t].visible=(t<4?e.getAttribute(`aria-pressed`):e.getAttribute(`aria-expanded`))===`true`||document.activeElement===e||B===e})}function ne(e){B=e;for(let t of H)t.material.color.copy(t.userData.rest),t.userData.button===e&&t.material.color.lerp(new J(10010019),.43)}function re(e){if(te(),r.updateMatrixWorld(),i.updateMatrixWorld(),!a.visible&&!E.visible)return null;I.set(e.offsetX/L*2-1,1-e.offsetY/R*2),F.setFromCamera(I,i);let t=F.intersectObjects(p.filter(e=>e.visible&&e.parent.visible),!1)[0];return t?t.object.userData.button:o.visible&&Math.abs(e.offsetX-o.position.x)<=147*o.scale.x&&Math.abs(R-e.offsetY-o.position.y+25*o.scale.y)<=131*o.scale.y}return e.overRoomControls=(t,r)=>{let i=e.getBoundingClientRect(),a=n.open||re({offsetX:t-i.left,offsetY:r-i.top});return B!==a&&ne(a),a},e.addEventListener(`pointerleave`,()=>ne(null)),{resize:z,render(){op.value=ee.matches?0:performance.now()/1e3,n.update(op.value),te(),t.autoClear=!1,t.render(r,i),t.autoClear=!0}}}function up(e,t,n,r,i,a,o){let{terminal:s,swivel:c,radio:l,door:u,lights:d}=r,f=Ql(e,t,n,r.water);function p(e,t){let n=f(e,t);return r.textures?.point(n),n}let m=document.querySelector(`#leave-object`),h=document.querySelector(`#object-status`),g=Ho(e,n,r.torch),{journal:_}=r.files;_.blindReleased&&r.finds.restoreWindowSlip(),r.keyring.visible=!_.keys;let v=r.finishes.sign.userData.decoded;v.value=0;let y=0,b=0,x=!1,S=new q(-.172,2.311,-1.9),C=new q,w=new q;function T(){let e=x?_.looks:_.observe();x=!0,v.value=Number(e===5),v.value&&(y=performance.now()+3200),h.textContent=e===5?`GREEN · DRAWER`:`Return pulse `+e+`/5`}function E(t){if(_.looks>=5||n.userData.reading||L===`terminal`)return;if(w.copy(S).sub(n.position).normalize(),n.getWorldDirection(C).dot(w)<.989){x=!1,b=0;return}if(x||(b+=t)<.38)return;b=0;let r=e.getBoundingClientRect();nu(p(r.left+r.width/2,r.top+r.height/2))===`signal`&&T()}let D=c.rotation.y,O=c.parent,k=O.position.clone(),A=k.clone(),j=k.clone(),M=D,N=D,P=1;function F(e,t){j.equals(e)&&N===t||(A.copy(O.position),j.copy(e),M=c.rotation.y,N=t,P=0)}let I=[],L=`walk`,R=Tl(s,{...l,lamp:a,keypress:r.sound?.keypress},V,r.files);function z(t){L=t,e.dataset.mode=t,m.hidden=t===`walk`,m.textContent={seat:`Stand up`,terminal:`Leave screen`,laptop:`Back`,fridge:`Close fridge`,bed:`Stand up`,inspect:`Back`}[t]??``,h.textContent={seat:`Seated · select the laptop`,bed:`Seated on the bed`,laptop:`Click the screen to type`}[t]??``}function ee(e,t,r,i=0){return{eye:e,quat:new se().setFromRotationMatrix(new nt().lookAt(e,t,n.up)),fov:r,fitAspect:i,focus:e.distanceTo(t)}}function B(e,t){if(L!==e){if(e===`seat`||e===`bed`)for(;I.length;)V();I.push({mode:L,pose:i.snapshot()}),i.to(t),z(e)}}function V(){let t=I.pop();if(!t)return!1;if(L===`terminal`&&R.close(),L===`fridge`&&r.fridge.open&&r.fridge.toggle(),L===`seat`&&F(k,D),L===`seat`||L===`bed`){let e=L===`seat`?new q(.13,1.48,.69):new q(-.26,1.48,-.4),t=s.lid.localToWorld(new q(0,.101,.01));i.to(ee(e,t,62)),z(`walk`)}else i.to(t.pose),z(t.mode);return e.focus({preventScroll:!0}),!0}function H(){R.close(),I.length=0,F(k,D),z(`walk`)}let U,te=0;async function ne(t){let i=++te;el.some(e=>e.id===t)&&Js(`book_select`,t);try{let{skillReader:a}=await Ut(async()=>{let{skillReader:e}=await import(`./skill-reader-DynfgqrY.js`);return{skillReader:e}},__vite__mapDeps([3,1,4,5,6]),import.meta.url);if(i!==te)return;U??=a(n,e,r.library),r.textures?.inspect(`binding`),U(t)}catch(e){console.error(`Could not open the field manual`,e)}}let re=document.querySelector(`#read-volume`);re&&(re.onclick=()=>ne(el[0].id));function ie(t,o,f){if(t?.startsWith(`game-`))return g.clear(),r.games.open(Number(t.slice(5)),n);if(t?.startsWith(`book-`))return ne(t.slice(5));if(L===`terminal`){R.open();return}let p=s.lid.localToWorld(new q(0,.101,.01));if(t===`terminal`&&L===`laptop`)z(`terminal`),R.open(),f?.automatic||Js(`terminal_open`);else if(t===`terminal`||t===`look-laptop`){let e=new q(0,0,1).transformDirection(s.lid.matrixWorld);B(t===`terminal`?`terminal`:`laptop`,ee(p.clone().addScaledVector(e,.405),p,33,1.5)),t===`terminal`&&(R.open(),f?.automatic||Js(`terminal_open`))}else if(t===`seat`){if(L===`seat`)return V();let e=new q(0,0,1).transformDirection(s.lid.matrixWorld).setY(0).normalize(),t=p.clone().addScaledVector(e,.63);t.y=k.y;let n=t.clone();n.y+=c.position.y+1.1,B(`seat`,ee(n,p,48,1.15));let r=Math.atan2(e.x,e.z)-O.rotation.y-D;F(t,D+Math.atan2(Math.sin(r),Math.cos(r)))}else if(t===`bed`){if(L===`bed`)return V();B(`bed`,ee(new q(-.39,1.39,-.84),new q(-.81,.78,-.39),62))}else if(t?.startsWith(`drink-`))h.textContent=r.fridge.take(t.slice(6));else if(t===`bed-note`)r.finds.reminderExposed&&r.files.bedNote();else if(t?.startsWith(`file-`)){if(t===`file-meter`&&!r.finds.windowExposed||t===`file-signal`&&!r.finds.canReadRunner(n.position)||t===`file-drawer`&&!(_.unlocked&&r.finds.receiptVisible)||t===`file-bunk`&&!r.finds.ticketExposed||t===`file-tea`&&!r.fridge.teaExposed)return;r.files.file(t.slice(5),o?.point)}else if(/^(overhead|bedside|berth|bench-drawer)-[0-3]$/.test(t))r.sound?.knock(),h.textContent=r.finds.move(t);else if(t===`inspect`||t===`pine`){let e=tu(o);e&&Js(e.startsWith(`nes`)||e.startsWith(`snes`)?`console_inspect`:`pentium_inspect`,e);let r=n.position.clone().sub(o.point),a=o.point.clone().addScaledVector(r,Math.min(1,Math.max(.52,r.length()*.64)/r.length()));L===`inspect`?i.to(ee(a,o.point,39)):B(`inspect`,ee(a,o.point,39)),h.textContent=t===`pine`?`Japanese black pine`:`Inspecting surface`}else switch(t){case`fridge`:{let e=r.fridge.toggle();e.startsWith(`Fridge open`)?B(`fridge`,ee(new q(.21,.68,.83),new q(1.23,.4,.78),45,1)):L===`fridge`&&V(),h.textContent=e;break}case`key-hook`:case`keys`:_.keys?(_.hangKeys(),h.textContent=`Keys hung beside the coat.`):(_.takeKeys(),h.textContent=`KD–07 · steel and brass keys taken`),r.keyring.visible=!_.keys,r.files.refreshPocket(o?.point);break;case`drawer-toggle`:_.unlocked?h.textContent=r.finds.toggle():_.keys?r.files.lock(()=>{h.textContent=r.finds.toggle()}):h.textContent=`Locked · find the entry keys`;break;case`signal`:Js(`sign_read`),T();break;case`blinds`:h.textContent=r.rail.blinds.cycle(),r.rail.blinds.raised&&_.releaseBlind()&&(r.finds.dropWindowSlip(),h.textContent=`A folded ticket falls onto the windowsill.`);break;case`lamp`:h.textContent=a();break;case`door`:h.textContent=u.toggle();break;case`rain`:r.water.release(o.bead),h.textContent=`Rain · bead released`;break;case`coffee`:d.tapCup(),h.textContent=`Coffee · tapped the cup`;break;case`desktop`:case`scope`:{if(n.userData.reading)break;n.userData.reading=!0,g.clear();let r=document.activeElement,i=()=>{n.userData.reading=!1,(r&&r!==document.body?r:e).focus({preventScroll:!0})};if(f?.automatic||Js(t===`desktop`?`pentium_select`:`video_select`),t===`desktop`){Ut(async()=>{let{openDesktop:e}=await import(`./pc-desktop-3vbfZZWJ.js`);return{openDesktop:e}},__vite__mapDeps([7,8,1,6,4,5,9]),import.meta.url).then(({openDesktop:e})=>{e(f,i)}).catch(e=>{i(),console.error(`Could not open Windows 95`,e),h.textContent=`Select the PC screen to retry.`});break}Ut(async()=>{let{openVideoReceiver:e}=await import(`./video-receiver-BekRiFMQ.js`);return{openVideoReceiver:e}},__vite__mapDeps([10,2,11]),import.meta.url).then(({openVideoReceiver:e})=>{e(f,l,i)}).catch(()=>{i(),h.textContent=`Video receiver unavailable. Select the oscilloscope to retry.`});break}case`meter`:h.textContent=l[t](),Js(`meter_toggle`);break;case`tune`:r.files.radio(f)}}function ae(e,t){let n=p(e,t);return s.isVisit?.(n)&&(n.project=s.project),n}function W(e,t){n.userData.reading||(s.isVisit?.(e)?s.visit(e.project):L===`terminal`?R.open():e&&ie(nu(e),e,t))}return m.onclick=V,document.querySelector(`#sit`).onclick=()=>ie(`seat`),document.querySelector(`#use-terminal`).onclick=()=>ie(`terminal`),r.files.onSubmitLetters(()=>{ie(`terminal`,null,{automatic:!0}),R.submitArrangement()}),H(),{get mode(){return L},back:V,reset:H,act:ie,openGuestbook(){ie(`terminal`,null,{automatic:!0}),R.openGuestbook()},pick:ae,useHit:W,actionForHit:nu,clearHover(){r.library?.hover(null),g.clear()},point(e,t,i){if(r.library?.hover(null),i===!0||n.userData.reading||document.body.classList.contains(`clean`))return g.clear();if(i?.tagName)return g.show(e,t,i.getAttribute(`aria-label`)||i.textContent.trim(),null,()=>i.id===`radio-control`?r.files.radio({x:e,y:t}):i.click());if(L===`terminal`)return g.show(e,t,`Type command`,null,()=>R.open());let a=p(e,t),o=nu(a);o?.startsWith(`book-`)&&r.library?.hover(o.slice(5));let c={seat:L===`seat`?`Stand up`:`Sit at laptop`,bed:L===`bed`?`Stand up`:`Sit on bed`,terminal:s.isVisit?.(a)?`Visit `+s.project.title:`Use terminal`,desktop:`Use Windows 95`,signal:`Read signal`,tune:`Tune radio`,keys:`Take keyring`,"key-hook":_.keys?`Hang up keyring`:`Take keyring`,pine:`Inspect black pine`,"bed-note":`Read bedside note`,inspect:`Inspect`,coffee:`Tap cup`,rain:`Release raindrop`,fridge:r.fridge.open?`Close fridge`:`Open fridge`,door:u.open?`Close door`:`Open door`,"drawer-toggle":_.unlocked?r.finds.open?`Close drawer`:`Open drawer`:`Try drawer lock`,scope:`Browse videos`,meter:l.meterHeld?`Release needle`:`Hold needle`,blinds:r.rail.blinds.nextAction,lamp:document.querySelector(`#circuit`).getAttribute(`aria-pressed`)===`true`?`Switch lamp off`:`Switch lamp on`}[o];o?.startsWith(`drink-`)&&(c=r.fridge.action(o.slice(6))),/^(overhead|bedside|berth|bench-drawer)-[0-3]$/.test(o)&&(c=(r.finds.isOpen(o)?`Close `:`Open `)+(o.startsWith(`overhead`)?`cabinet`:`drawer`)),o?.startsWith(`game-`)&&(c=`Inspect `+rc[Number(o.slice(5))]),o?.startsWith(`book-`)&&(c=`Read `+el.find(e=>e.id===o.slice(5))?.title),o?.startsWith(`file-`)&&(c=_.found(o.slice(5))?`Reread clue`:`Inspect document`),g.show(e,t,c||``,a,()=>W(a,{x:e,y:t}))},hover(e,t){if(L!==`walk`&&L!==`seat`)return;let n=nu(p(e,t));n===`seat`&&L===`walk`&&ie(`seat`),n===`terminal`&&ie(`look-laptop`)},click(e,t,n=!1){W(p(e,t),{x:e,y:t,automatic:n})},update(e){if(g.update(e),v.value&&performance.now()>=y&&(v.value=0,h.textContent===`GREEN · DRAWER`&&(h.textContent=``)),E(e),P<1){P=o?1:Math.min(1,P+e/.9);let t=X.smoothstep(P,0,1),n=O.position.x,r=O.position.z;O.position.lerpVectors(A,j,t),O.userData.rollCasters(O.position.x-n,O.position.z-r),c.rotation.y=X.lerp(M,N,t)}r.fridge?.update(e,o),r.finds?.update(e,o,n.position,_)}}}var dp=[{eye:[-.171,1.48,1.946],at:[-.053,1.23,-1.9],fov:56.3},{eye:[.24,1.46,1.22],at:[1.16,1,.07],fov:72},{eye:[.035,1.968,-1.96],at:[.01,1.624,-.96],fov:68.9}],fp={eye:[.347,1.601,1.39],at:[.711,1.06,.265],fov:36.89},pp={cable:{eye:[.425,1.585,-.945],at:[.646,1.505,-1.953],fov:58,focus:1.02},pads:{eye:[1.019,1.563,-1.22],at:[1.124,1.474,-1.785],fov:40,focus:.52},desktop:{eye:[.953,1.385,-1.21],at:[1.127,1.206,-1.735],fov:43,focus:.52},patch:{eye:[.48,1.31,.51],at:[1.11,.946,.618],fov:34},consoles:{eye:[.91,1.55,-.87],at:[1.115,1.335,-1.795],fov:47,focus:.87},games:{eye:[.723,1.42,.81],at:[1.02,1.368,1.42],fov:40},receiver:{eye:[.792,1.068,-.092],at:[1.096,1.015,-.515],fov:33},sign:{eye:[-.16,1.85,.12],at:[-.17,2.3,-1.89],fov:37},station:fp,library:{eye:[.979,1.479,.833],at:[1.356,1.223,1.328],fov:27},floor:{eye:[.045,1.57,-.73],at:[-.13,.18,.48],fov:68},coat:{eye:[-.61,1.38,.26],at:[-1.21,1.13,1.36],fov:44},chair:{eye:[-.16,1.32,.3],at:[.58,.75,.11],fov:48},seat:{eye:[.83,1.24,1.27],at:[.62,.73,.105],fov:46}};function mp(e,t=fp.fov,n=1.5){return X.radToDeg(2*Math.atan(Math.tan(X.degToRad(t)/2)*Math.max(1,n/e)))}function hp(e,t,n,r,i){let{door:a}=i,o=d(...dp[1].eye),s=d(...dp[1].at).sub(o).normalize(),c=i.radio.tube.getWorldPosition(d()).sub(o).dot(s),l={...pp,scope:{eye:[.36,1.35,1.34],at:i.radio.tube.getWorldPosition(d()).toArray(),fov:48}},u=new URLSearchParams(location.search),f=new Set,p=new Ze(0,0,0,`YXZ`),m=null,h=null,g=!1,_=!1,v=[...document.querySelectorAll(`[data-view]`)],y=document.querySelector(`#help`),b=document.querySelector(`#instructions`),x=e=>document.body.classList.toggle(`clean`,e);u.has(`clean`)&&x(!0);let S=matchMedia(`(prefers-reduced-motion: reduce)`).matches;function C(e){v.forEach((t,n)=>t.setAttribute(`aria-pressed`,e===n))}let w=-1,T,E,D=0,O=null,k=0,A=0,j=!1;function M(t,n){let r=e.overRoomControls?.(t,n);return{control:r,origin:{x:t,y:n},hit:r?null:T.pick(t,n)}}function N({control:e,hit:t,origin:n}){e?.id===`radio-control`?i.files.radio(n):e?e.click?.():T.useHit(t,n),k=performance.now()+1600,A=0}function P(){O=null,F()}let F=()=>{clearTimeout(E),cancelAnimationFrame(D),T?.clearHover()};function I(){e.dataset.ready===`true`&&i.textures?.explore()}function L(e,t=!1){F(),n.view?.enabled&&n.clearViewOffset(),n.userData.fisheye=e.fisheye??0;let{eye:r,quat:i,focus:a,fov:o,fitAspect:s=0,view:c=-1}=e;I(),w=c,C(c),Object.assign(n.userData,{focus:a,baseFov:o,fitAspect:s}),f.clear(),_=!1;let l=mp(n.aspect,o,s);t||S?(n.position.copy(r),n.quaternion.copy(i),n.fov=l,n.updateProjectionMatrix(),h=null):h={origin:n.position.clone(),oq:n.quaternion.clone(),of:n.fov,eye:r,quat:i,a:0}}function R(){return{eye:(h?.eye??n.position).clone(),quat:(h?.quat??n.quaternion).clone(),focus:n.userData.focus,fov:n.userData.baseFov,fitAspect:n.userData.fitAspect,view:w,fisheye:n.userData.fisheye}}function z(e,t=!1){let r=e===`library`,i=Object.hasOwn(l,e);i||(e=Number.isInteger(e)?Math.max(0,Math.min(2,e)):0);let a=i?l[e]:dp[e],o=d(...a.eye);T?.reset(),L({eye:o,quat:new se().setFromRotationMatrix(new nt().lookAt(o,d(...a.at),n.up)),fov:a.fov,fitAspect:i?1.5:0,focus:a.focus??(r||e===`games`?.65:e===`receiver`?.51:e===`sign`?2.05:i?1.41:[4.04,c,1.85][e]),view:e},t)}function ee(e,t){let r=n.position;I();function o(e,t){return!(t<-.54||t>3.32||e<-1.28||e>1.39||t<1.69&&t>-1.67&&e>.795||(e-i.swivel.parent.position.x)**2+(t-i.swivel.parent.position.z)**2<.27**2||Math.abs(t-Xt.z)<Xt.depth/2+.13&&Math.abs(e-Xt.x)<Xt.width/2+.13||t>1.38&&t<1.74&&(e<Math.max(-.39,a.edge()+.14)||e>.47))}r.z<-.54&&(r.z=-.53,r.x=X.clamp(r.x,-.64,.7)),r.x>.795&&r.z<1.69&&(r.x=.72,r.z=Math.min(r.z,1.28)),o(r.x+e,r.z)&&(r.x+=e),o(r.x,r.z+t)&&(r.z+=t),r.y=X.lerp(r.y,1.48,.1)}document.querySelector(`[data-graphics="Ultra"]`)?.addEventListener(`click`,()=>I()),v.forEach((e,t)=>e.onclick=()=>z(t)),y.onclick=()=>{b.hidden=!b.hidden,y.setAttribute(`aria-expanded`,!b.hidden)};function B(){b.hidden=!0,y.setAttribute(`aria-expanded`,!1),z(`station`)}document.querySelector(`#inspect-station`).onclick=B;let V=document.querySelector(`#inspect-library`);V&&(V.onclick=()=>{b.hidden=!0,y.setAttribute(`aria-expanded`,!1),z(`library`)});let H=document.querySelector(`#circuit`);function U(e=!g){return g=e,r(g),H.setAttribute(`aria-pressed`,g),H.textContent=g?`Switch off task light`:`Switch on task light`,g?`Task lamp · on`:`Task lamp · off`}H.onclick=()=>U();let te=document.querySelector(`#camera-focus`);try{n.userData.depthOfField=localStorage.getItem(`kanda.cinema`)===`on`}catch{}te.setAttribute(`aria-pressed`,String(!!n.userData.depthOfField)),te.onclick=()=>{let e=!n.userData.depthOfField;n.userData.depthOfField=e,te.setAttribute(`aria-pressed`,String(e));try{localStorage.setItem(`kanda.cinema`,e?`on`:`off`)}catch{}},document.querySelector(`#blind-control`).onclick=()=>T.act(`blinds`),e.addEventListener(`wheel`,t=>{if(t.ctrlKey||t.metaKey||n.userData.reading)return;t.preventDefault(),F(),I();let r=t.deltaY*(t.deltaMode===1?16:t.deltaMode===2?e.clientHeight:1),i=Math.exp(X.clamp(r*.0015,-.32,.32));if(T.mode===`terminal`||T.mode===`laptop`){let r=e.getBoundingClientRect(),a=n.view,o=a?.enabled?a.width/a.fullWidth:1,s=X.clamp(o*i,.18,1);if(s===1)n.clearViewOffset();else{let e=a?.enabled?a.offsetX/a.fullWidth:0,i=a?.enabled?a.offsetY/a.fullHeight:0,c=X.clamp(e+(o-s)*(t.clientX-r.left)/r.width,0,1-s),l=X.clamp(i+(o-s)*(t.clientY-r.top)/r.height,0,1-s);n.setViewOffset(r.width,r.height,c*r.width,l*r.height,s*r.width,s*r.height)}return}h=null;let a=X.clamp(n.fov*i,23,123);n.userData.baseFov=n.fov=a,n.userData.fitAspect=0,n.userData.fisheye=.48*X.smoothstep(a,82,123),n.updateProjectionMatrix()},{passive:!1}),e.addEventListener(`pointerleave`,e=>{e.relatedTarget?.closest?.(`#room-aim`)?clearTimeout(E):P()}),document.addEventListener(`pointerdown`,()=>clearTimeout(E),!0),T=up(e,t,n,i,{to:L,snapshot:R},U,S);function ne(t=!1){let n=e.getBoundingClientRect();T.click(n.left+n.width/2,n.top+n.height/2,t)}document.querySelector(`#radio-control`).onclick=()=>i.files.radio(),document.querySelector(`#interact-control`).onclick=()=>ne(),addEventListener(`keydown`,t=>{e.dataset.ready===`true`&&(P(),n.userData.reading||t.defaultPrevented||t.metaKey||t.ctrlKey||t.altKey||t.target?.matches?.(`input, textarea, [contenteditable=true]`)||(t.key===`Escape`&&T.back()?t.preventDefault():T.mode!==`terminal`&&(!t.repeat&&(t.key===`?`||t.code===`Backquote`)?(t.preventDefault(),t.key===`?`?y.click():i.files.radio()):t.code===`KeyF`&&!t.repeat?ne():t.code===`KeyE`&&!t.repeat?(t.preventDefault(),T.act([`seat`,`laptop`].includes(T.mode)?`terminal`:`seat`)):([`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`,` `].includes(t.key)&&t.target.tagName!==`BUTTON`&&t.preventDefault(),t.code===`KeyH`&&!t.repeat&&x(!document.body.classList.contains(`clean`)),t.key===`Escape`&&(b.hidden=!0,y.setAttribute(`aria-expanded`,!1),x(!1)),t.code===`KeyB`&&!t.repeat&&T.act(`blinds`),t.code===`KeyL`&&!t.repeat&&B(),`123`.includes(t.key)&&t.key.length===1&&z(Number(t.key)-1),f.add(t.code)))))}),addEventListener(`keyup`,e=>f.delete(e.code)),addEventListener(`blur`,()=>{P(),f.clear(),m=null,_=!1}),e.onpointerdown=t=>{if(m||t.button!==0)return;t.preventDefault(),cancelAnimationFrame(D),j=!1;let n=M(t.clientX,t.clientY);e.setPointerCapture(t.pointerId),m={id:t.pointerId,target:n,x:t.clientX,y:t.clientY,sx:t.clientX,sy:t.clientY,t:performance.now(),touch:t.pointerType===`touch`,moved:!1},e.focus({preventScroll:!0})},e.onpointermove=t=>{if(t.pointerType===`mouse`&&(O={x:t.clientX,y:t.clientY}),clearTimeout(E),!m&&!h&&!f.size&&!t.buttons&&t.pointerType===`mouse`&&!n.userData.reading){let{clientX:r,clientY:i}=t;O={x:r,y:i},cancelAnimationFrame(D),D=requestAnimationFrame(()=>T.point(r,i,e.overRoomControls?.(r,i))),E=setTimeout(()=>{h||m||n.userData.reading||e.overRoomControls?.(r,i)||T.hover(r,i)},570)}if(!m||m.id!==t.pointerId)return;let r=t.clientX-m.x,i=t.clientY-m.y;m.x=t.clientX,m.y=t.clientY,Math.hypot(t.clientX-m.sx,t.clientY-m.sy)>(m.touch?12:7)&&(m.moved=!0),!m.moved||m.target.control||[`terminal`,`seat`,`laptop`].includes(T.mode)||(n.userData.baseFov=n.fov,n.userData.fitAspect=0,w=-1,h=null,_=!1,p.setFromQuaternion(n.quaternion,`YXZ`),I(),p.y-=r*.003,p.x=X.clamp(p.x-i*.003,-1.31,1.31),n.quaternion.setFromEuler(p),C(-1))},e.onpointerup=e.onpointercancel=e.onlostpointercapture=e=>{if(m?.id!==e.pointerId)return;let{target:t,moved:n,touch:r,sx:i,sy:a}=m,o=!n&&!_&&Math.hypot(e.clientX-i,e.clientY-a)<=(r?12:7);m=null,_=!1,j=!0,e.type===`pointerup`&&o&&N(t)},e.onclick=e=>{j&&e.detail!==0?j=!1:(j=!1,n.userData.reading||N(M(e.clientX,e.clientY)))},z(Object.hasOwn(l,u.get(`view`))?u.get(`view`):Number(u.get(`view`)||1)-1,!0),u.has(`view`)&&i.textures?.explore();let re=u.get(`panel`)===`radio`,ie=u.get(`panel`)===`guestbook`,ae=u.get(`view`)===`scope`&&u.get(`panel`)===`videos`;return t=>{if(T.update(t),(re||ie)&&e.dataset.ready===`true`&&(re?i.files.radio(void 0,!0):T.openGuestbook(),re=ie=!1),ae&&e.dataset.ready===`true`&&(ae=!1,ne(!0)),n.userData.reading)return;if(h){let e=h;e.a=Math.min(1,e.a+t/.9);let r=e.a*e.a*(3-2*e.a);n.position.lerpVectors(e.origin,e.eye,r),n.quaternion.slerpQuaternions(e.oq,e.quat,r),n.fov=X.lerp(e.of,mp(n.aspect,n.userData.baseFov,n.userData.fitAspect),r),n.updateProjectionMatrix(),e.a===1&&(h=null)}let r=performance.now();if(O&&!m&&r<k&&r>=A){let{x:t,y:n}=O;T.point(t,n,e.overRoomControls?.(t,n)),A=r+120}if(T.mode!==`walk`)return;m?.touch&&!m.moved&&!m.target.control&&(!m.target.hit||T.actionForHit(m.target.hit)===`inspect`)&&performance.now()-m.t>320&&m.sy>innerHeight*.48&&(_=!0);let a=Number(f.has(`KeyW`)||f.has(`ArrowUp`)||_)-Number(f.has(`KeyS`)||f.has(`ArrowDown`)),o=Number(f.has(`KeyD`)||f.has(`ArrowRight`))-Number(f.has(`KeyA`)||f.has(`ArrowLeft`));if(a||o){n.userData.baseFov=n.fov,n.userData.fitAspect=0,w=-1,h=null,C(-1);let e=n.getWorldDirection(d(0,0,0));e.y=0,e.normalize();let r=d(-e.z,0,e.x);e.multiplyScalar(a).addScaledVector(r,o).normalize().multiplyScalar(t*1.31),ee(e.x,e.z)}}}var gp=sn({startRoom:()=>_p});function _p(e,t,n,r,i){let a=new da({canvas:e,antialias:!0,depth:!0,alpha:!1,powerPreference:`high-performance`});a.shadowMap.enabled=!0,a.shadowMap.autoUpdate=!1,a.shadowMap.needsUpdate=!0,a.shadowMap.type=2,a.toneMapping=4,a.toneMappingExposure=.89;let o=new O;o.background=new J(`#34627a`),o.fog=new ce(`#314b56`,.023);let s=new k(60,1,.026,65),c=s.clone(),l=new Ye,u=[];l.onError=e=>u.push(e);let{field:d,airField:f}=Jf(l),p=Uf(o,a,l,d,!!i),{worktop:m,door:h,radio:g,rail:_,lights:v,file:y,scans:b}=p,x=Rf(o,a);Ws(o,c,p.finishes);let S=es(o,a,_.train);o.userData.reflectionTrain=S;let C=As(document.querySelector(`#sound`),n),w=$s(e,s,C),{texture:T,update:E}=Nf(l),D=Zo(a),A=new URLSearchParams(location.search).get(`view`)===`2`?18.9:Xa;_.update(A),D.update(A),o.traverse(e=>{e.material?.userData.rainField&&(e.material.userData.rainField.value=D.texture)});let j,M,N,P=ps(o,c,a,m),F=Bo(),I=ap(o,f,F,_.blinds.stationBlades),L=ip(a,o,c,f,y(`objects`,`wet-glass`,!1),e=>{D.update(e),S.update(),P()},D,F,_.blinds.stationBlades,(e,t,n,r)=>j?.update(e,t,n,r,p.textures.lightingRevision)),R=hp(e,o,s,e=>{v.setTask(e),g.setLamp(e)},{...p,files:w,sound:C,torch:F,water:D.water});s.layers.enable(1),Ms(o,c,b.concrete_floor_worn_001.roughnessMap);let z=Ns(o,c,b.concrete_floor_worn_001.roughnessMap),ee=js(o,b.concrete_floor_worn_001,c),B=lp(e,a,w),V=A,H=0,U=0,te=0,ne=null,re=new nt,ie=Pa(e,ae);function ae(){L.resize(e.width,e.height,Aa[ie.level].scale),ne&&L.releaseFrame(),ne=null}let W,oe;function se(){let t=e.clientWidth,n=e.clientHeight;t&&n&&(t!==W||n!==oe)&&(W=t,oe=n,a.setDrawingBufferSize(t,n,2),ae(),ie.reset(performance.now()),s.aspect=t/n,s.fov=mp(s.aspect,s.userData.baseFov,s.userData.fitAspect),s.updateProjectionMatrix(),B.resize())}new ResizeObserver(se).observe(e),se(),i&&L.prime();let G=matchMedia(`(prefers-reduced-motion: reduce)`);function le(t,n){p.textures.applyReady(),R(n),s.updateMatrixWorld(),p.library.update(n,s,G.matches),p.games.update(n,s,G.matches);let r=p.games.inHand?p.games:p.library,i=r.inHand,l=i&&r.focus===1;if(l&&ne===i&&re.equals(r.readingCamera.matrixWorld)){L.present(r.focus),r.render(a);return}ne=l?i:null,c.copy(r.readingCamera??s,!1),c.userData.reflectionRate=Aa[ie.level].reflectionRate,c.layers.enable(4),c.updateMatrixWorld(),V+=n,h.update(s.position,n);let u=_.update(V);ee(V),z(V),I(V),_.blinds.update(n),E(_.blinds.skyFraction),v.update(V,u),C.update(V,u),V>=H&&(g.drawScope(V,e.dataset.ready===`true`&&!s.userData.reading?s:null),H=V+1/20),o.updateMatrixWorld(),j&&!i&&p.textures.update(s,Math.round(e.height*Aa[ie.level].scale),t),o.matrixWorldAutoUpdate=!1;try{(!M||te>0)&&V>=U&&(x(),U=V+Aa[ie.level].shadowInterval),M?M.draw(()=>L.render(V,u,!0)):L.render(V,u)}finally{o.matrixWorldAutoUpdate=!0}i?(L.holdFrame(),L.present(r.focus),l&&re.copy(c.matrixWorld),r.render(a)):(L.releaseFrame(),(!s.userData.reading||w.mesh.visible)&&B.render())}function ue(){let e=new ze(1,1,{type:Ft}),t=a.getRenderTarget();try{a.setRenderTarget(e),a.compile(o,c)}finally{a.setRenderTarget(t),e.dispose()}}let K;i||(v.prepareStudioEnvironment(),K=Bf(o,a,ue));function de(e){j=Hf(o,a,d,v,T,K,e),p.textures.index(o,j.tagged),zo(a,o,c,p.solidWalls)}function fe(){return new Promise(e=>{N=e})}async function pe(){let[t]=await Promise.all([i(),p.refineBedding().catch(e=>console.warn(`Keeping arrival linen`,e))]);await fe(),de(ka(t)),await M.warm(c,fe),await fe(),M.dispose(),M=void 0,ie.reset(performance.now()),e.dataset.lighting=`full`}t.phase(3),l.onProgress=(e,n,r)=>t.phase(3,n/r),l.onLoad=()=>{if(l.onProgress=l.onLoad=void 0,u.length){v.releaseStudioEnvironment(),K?.dispose(),t.fail(`A room asset could not be received.`);return}t.phase(4);let r=Kt(a.getContext()),c=!0;function f(n,r){if(c){To(o),E(_.blinds.skyFraction),i?(M=ma(o,a,d),e.dataset.lighting=`arrival`,M.draw(ue),a.shadowMap.needsUpdate=!1):(de(void 0),ue(),e.dataset.lighting=`full`),c=!1,t.phase(5);return}te===1&&(t.ready(),p.games.refineCover(),Ca(),C.enableInput(),M&&(a.shadowMap.needsUpdate=!0,pe().catch(t=>{console.warn(`Keeping arrival lighting`,t),e.dataset.lighting=`fallback`})));let l=!p.library.inHand&&!p.games.inHand;N&&l&&(N(),N=void 0),M&&e.dataset.lighting!==`fallback`||ie.frame(n,l),le(n,r),te++,te%12==1&&(e.dataset.camera=s.position.toArray().map(e=>e.toFixed(3)).join(`,`),e.dataset.frames=String(te))}Ht((n,r)=>{if(e.dataset.ready===`true`)return f(n,r);try{f(n,r)}catch(e){throw t.fail(`The first frame could not be drawn.`),e}},{ready:()=>r.ready(te===1?0:2),submitted:r.submitted},n)}}export{el as n,Js as r,_p as startRoom,gp as t};