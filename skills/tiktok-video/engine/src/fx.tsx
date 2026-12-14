// Scene effects ("fx" in video.json): full-frame visuals that set a mood instead of carrying text.
//   - GLSL shaders drawn with WebGL on a canvas (GPU through ANGLE): kluver, dissolve, panic, snow.
//   - CSS overlays: dark (darkness closing in), flash (a light switching on), heartbeat (red pulse + thump + sound).
//   - Content motion: hop (small jumps and sway).
// Plus two elements that live in the scene body: pulse (a heart monitor) and clock (time stretching).
// Every effect is a pure function of the frame, so any frame renders the same in any order.
import React, {createContext, useContext, useEffect, useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';

const FPS = 30;

// ---------------------------------------------------------------------------
// Types and timing
// ---------------------------------------------------------------------------
export type Fx = {
	type: string;
	at?: string | number;
	until?: string | number;
	fade?: number; // seconds to fade in (default 1; 0 = cut in)
	fadeOut?: number; // seconds to fade out after `until` (default 0.6; 0 = cut)
	intensity?: number; // 0..1 (default 1)
	layer?: 'back' | 'front';
	[key: string]: any;
};

// The scene being drawn, for effects and elements that need its words, length or other effects.
export type SceneInfo = {
	fx: Fx[];
	resolve: (at: Fx['at']) => number; // cue -> frame in the scene
	frames: number; // scene length in frames
	offset: number; // frame where the scene starts in the video (for continuous time)
	first: boolean;
};
export const SceneCtx = createContext<SceneInfo | null>(null);

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// Envelope 0..1 of an effect at `frame`: fades in from its cue, out after `until`.
// An effect without `at` in the first scene is already on at frame 0 (the WhatsApp preview and the cover).
export const fxEnvelope = (fx: Fx, info: SceneInfo, frame: number) => {
	const a = info.resolve(fx.at);
	const noCue = fx.at === undefined || fx.at === null || fx.at === '';
	if (frame < a) return 0;
	const fin = (noCue && fx.fade === undefined ? 0 : fx.fade ?? 1) * FPS;
	let e = fin > 0 ? clamp((frame - a) / fin) : 1;
	if (fx.until !== undefined && fx.until !== null && fx.until !== '') {
		const u = info.resolve(fx.until);
		const fout = (fx.fadeOut ?? 0.6) * FPS;
		if (frame >= u) e *= fout > 0 ? clamp(1 - (frame - u) / fout) : 0;
	}
	return e * (fx.intensity ?? 1);
};

// Progress 0..1 from the effect's cue to its `until` (or the end of the scene).
const fxProgress = (fx: Fx, info: SceneInfo, frame: number) => {
	const a = info.resolve(fx.at);
	const u = fx.until !== undefined && fx.until !== '' ? info.resolve(fx.until) : info.frames;
	return clamp((frame - a) / Math.max(1, u - a));
};

// ---------------------------------------------------------------------------
// Heartbeat: a deterministic beat schedule shared by the heartbeat effect, its sound and the pulse monitor
// ---------------------------------------------------------------------------
// bpm: a number or [from, to] (it ramps over the effect); skips: beat numbers that come early (an extrasystole):
// a weak premature beat at 55 % of the interval, then a compensatory pause and a stronger beat.
export type Beat = {t: number; kind: 'normal' | 'early' | 'strong'};

export const beats = (bpm: number | number[] | undefined, skips: number[] | undefined, seconds: number): Beat[] => {
	const [b0, b1] = Array.isArray(bpm) ? [bpm[0], bpm[bpm.length - 1]] : [bpm ?? 75, bpm ?? 75];
	const rate = (t: number) => b0 + (b1 - b0) * clamp(t / Math.max(0.1, seconds));
	const out: Beat[] = [{t: 0.1, kind: 'normal'}];
	let last = 0.1;
	let n = 1;
	while (last < seconds + 2) {
		const rr = 60 / rate(last);
		if ((skips ?? []).includes(n)) {
			out.push({t: last + 0.55 * rr, kind: 'early'});
			last += 2 * rr;
			out.push({t: last, kind: 'strong'});
		} else {
			last += rr;
			out.push({t: last, kind: 'normal'});
		}
		n++;
	}
	return out;
};

const STRENGTH = {normal: 1, early: 0.45, strong: 1.6};

// The heartbeat effect of a scene (if any) and its beats in scene seconds.
export const sceneBeats = (info: SceneInfo, own?: {bpm?: number | number[]; skips?: number[]; at?: Fx['at']; until?: Fx['until']}) => {
	const fx = own?.bpm !== undefined ? own : info.fx.find((f) => f.type === 'heartbeat');
	if (!fx) return {list: [] as Beat[], start: 0, end: 0};
	const start = info.resolve(fx.at) / FPS;
	const end = fx.until !== undefined && fx.until !== '' ? info.resolve(fx.until) / FPS : info.frames / FPS;
	return {list: beats(fx.bpm, fx.skips, end - start).map((b) => ({...b, t: b.t + start})).filter((b) => b.t < end), start, end};
};

// 0..1+ envelope of the beats at time t (sharp attack, quick decay).
export const beatEnvelope = (list: Beat[], t: number) => {
	let v = 0;
	for (const b of list) {
		const d = t - b.t;
		if (d >= -0.03 && d < 0.6) v += STRENGTH[b.kind] * (d < 0 ? 1 + d / 0.03 : Math.exp(-d / 0.13));
	}
	return v;
};

// ---------------------------------------------------------------------------
// GLSL
// ---------------------------------------------------------------------------
const HEAD = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;  // seconds since the start of the video: patterns flow on across scenes
uniform float u_amt;   // envelope 0..1
uniform float u_beat;  // heartbeat envelope
uniform float u_prog;  // progress of the effect 0..1
uniform vec4 u_p;      // per-effect parameters
#define PI 3.14159265
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return v; }
// 2-px grain that changes 15 times a second: reads as film grain but costs far less bitrate than per-pixel, per-frame noise.
float grain(vec2 fc, float t){ return hash(floor(fc * .5) + mod(floor(t * 15.), 97.) * vec2(113.1, 71.7)); }
vec2 uvc(){ vec2 p = (gl_FragCoord.xy - .5 * u_res) / u_res.y; p.y -= .04; return p; }
// hexagonal cells: xy = position in the cell, zw = cell id
vec4 hexCell(vec2 p){
  const vec2 s = vec2(1., 1.7320508);
  vec4 hC = floor(vec4(p, p - vec2(.5, 1.)) / s.xyxy) + .5;
  vec4 h = vec4(p - hC.xy * s, p - (hC.zw + .5) * s);
  return dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, hC.xy) : vec4(h.zw, hC.zw + .5);
}
float hexEdge(vec2 h){ vec2 a = abs(h); return .5 - max(dot(a, vec2(.5, .8660254)), a.x); }
// Closed-eye geometry (Kluver's form constants): log-spiral arms, tunnel rings and a polygon lattice
// laid out in log-polar space, the way the retina maps onto the visual cortex. Dim and patchy:
// it is there and not there. form: 0 = spirals, 1 = crawling polygon chains.
vec3 phosphenes(vec2 p, float t, float form){
  vec2 w = vec2(fbm(p * 2.5 + t * .05), fbm(p * 2.5 - t * .04 + 7.)) - .5;
  vec2 q = p + w * .07;
  float r = length(q) + 1e-4, a = atan(q.y, q.x), lr = log(r);
  float s = .5 + .5 * sin(5. * a + 14. * lr - t * 1.1);
  float spiral = pow(s, 12.) + .22 * pow(s, 3.);
  float rings = (pow(.5 + .5 * sin(22. * lr + t * 1.6), 16.)) * .35;
  vec2 lp = vec2(lr * 3.2 - t * .22, a / (2. * PI) * 7. * 1.7320508 + lr * 1.1);
  vec4 h = hexCell(lp);
  float e = hexEdge(h.xy);
  float line = exp(-e * e * 700.) + .25 * exp(-e * e * 60.);
  float worm = smoothstep(.52, .74, noise(h.zw * .35 + vec2(t * .35, -t * .22)));
  float shape = mix(spiral * .8 + rings, line * worm * 1.25 + spiral * .2, form);
  float vis = smoothstep(.22, .66, fbm(p * 1.6 + vec2(t * .07, -t * .05)));
  vis *= .55 + .45 * sin(t * .9 + fbm(p * 3.) * 6.);
  float rad = smoothstep(.0, .07, r) * (1. - smoothstep(.55, 1., r));
  float hs = .5 + .5 * sin(a * 2. + lr * 3. + t * .3);
  vec3 col = mix(vec3(.55, .32, 1.), vec3(.15, .85, .8), hs);
  col = mix(col, vec3(.55, .95, .35), .2 + .2 * sin(t * .2 + lr));
  return col * shape * vis * rad;
}
vec3 darkField(vec2 fc, vec2 p, float t){
  return vec3(.035, .032, .05) + (fbm(p * 3. + t * .05) - .5) * .025 + (grain(fc, t) - .5) * .04;
}
`;

const FRAG: Record<string, string> = {
	// Closed-eye visuals in a dark room. u_p.x = form (0 spirals .. 1 polygon chains), u_p.y = brightness
	kluver: `void main(){
  vec2 p = uvc();
  vec3 o = darkField(gl_FragCoord.xy, p, u_time) + phosphenes(p, u_time, u_p.x) * (1.25 * u_p.y);
  gl_FragColor = vec4(o * u_amt, u_amt);
}`,
	// Ego dissolution: a figure made of the same light as the room; its edge frays into particles
	// that drift outward until body and room are one field. u_prog drives it.
	dissolve: `float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float figure(vec2 p){
  // the universal "person" silhouette: a head over a dome of shoulders
  float head = (length((p - vec2(0., .03)) / vec2(.86, 1.)) - .07) * .9;
  float neck = box(p - vec2(0., -.06), vec2(.028, .04), .01);
  vec2 c = vec2(0., -.26);
  float dome = p.y > c.y ? (length((p - c) / vec2(.19, .17)) - 1.) * .16 : abs(p.x) - .19;  // shoulders, then the chest down out of frame
  return smin(smin(head, neck, .012), dome, .03);
}
void main(){
  vec2 fc = gl_FragCoord.xy, p = uvc();
  float t = u_time, k = u_prog, k2 = k * k;
  float n = fbm(p * 9. + t * .25);
  float d = figure(p) + (n - .5) * .18 * k2 + k2 * .03;
  float inside = 1. - smoothstep(0., .006, d);
  float edge = exp(-d * d * 6000.) * (1. - k * .8);
  vec3 field = phosphenes(p, t, .35 + .3 * k);
  vec3 self = vec3(.2, .15, .2);
  vec3 body = mix(self + field * .4, field * 1.1, k);
  vec2 dir = normalize(p - vec2(0., -.05) + 1e-4);
  vec2 pp = p - dir * t * .025;
  vec2 cell = floor(pp * 90.);
  float spark = step(.985, hash(cell)) * smoothstep(.2 * k + .02, 0., abs(d)) * smoothstep(.05, .4, k);
  vec3 o = darkField(fc, p, t) + field * (.35 + .6 * k) * (1. - inside) + body * inside
         + vec3(.95, .85, 1.) * edge * .8 + vec3(.8, .75, 1.) * spark * .9;
  o = mix(o, vec3(.06, .05, .09) + field * .5, smoothstep(.85, 1., k) * .6);
  gl_FragColor = vec4(o * u_amt, u_amt);
}`,
	// Panic: falling into a red tunnel, the frame swelling with each heartbeat. u_p.x = speed
	panic: `void main(){
  vec2 fc = gl_FragCoord.xy, p = uvc();
  float t = u_time;
  float r = length(p) + 1e-4, a = atan(p.y, p.x), lr = log(r);
  float sp = 2.5 + 2. * u_p.x;
  float rings = smoothstep(.72, 1., sin(18. * lr + t * sp * 3.));
  float streak = pow(noise(vec2(a * 12., lr * 2. + t * sp)), 3.);
  float tunnel = (rings * .6 + streak * .5) * smoothstep(.02, .25, r);
  vec3 o = vec3(.9, .08, .12) * tunnel * .5;
  o += phosphenes(p * (1. + .04 * u_beat), t, .8) * vec3(1., .35, .4) * .5;
  float vig = smoothstep(.2, .9, r);
  o += vec3(.6, 0., .05) * vig * (.3 + .7 * u_beat);
  o *= .7 + .45 * u_beat;
  o += vec3(.045, .0, .012) + (grain(fc, t) - .5) * .05;
  gl_FragColor = vec4(o * u_amt, u_amt);
}`,
	// Total darkness: the dark grey the eyes see with no light (eigengrau) and its grain.
	snow: `void main(){
  vec2 p = uvc();
  vec3 o = vec3(.06, .06, .075) + (fbm(p * 3. + u_time * .05) - .5) * .035 + (grain(gl_FragCoord.xy, u_time) - .5) * .07;
  gl_FragColor = vec4(o * u_amt, u_amt);
}`,
};
export const SHADERS = new Set(Object.keys(FRAG));

const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

type GL = {ctx: WebGLRenderingContext; prog: WebGLProgram; loc: Record<string, WebGLUniformLocation | null>};

const compile = (ctx: WebGLRenderingContext, name: string): GL => {
	const sh = (type: number, src: string) => {
		const s = ctx.createShader(type)!;
		ctx.shaderSource(s, src);
		ctx.compileShader(s);
		if (!ctx.getShaderParameter(s, ctx.COMPILE_STATUS)) throw new Error(`shader ${name}: ${ctx.getShaderInfoLog(s)}`);
		return s;
	};
	const prog = ctx.createProgram()!;
	ctx.attachShader(prog, sh(ctx.VERTEX_SHADER, VERT));
	ctx.attachShader(prog, sh(ctx.FRAGMENT_SHADER, HEAD + FRAG[name]));
	ctx.linkProgram(prog);
	ctx.useProgram(prog);
	const buf = ctx.createBuffer();
	ctx.bindBuffer(ctx.ARRAY_BUFFER, buf);
	ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), ctx.STATIC_DRAW);
	const a = ctx.getAttribLocation(prog, 'a');
	ctx.enableVertexAttribArray(a);
	ctx.vertexAttribPointer(a, 2, ctx.FLOAT, false, 0, 0);
	const loc: GL['loc'] = {};
	for (const u of ['u_res', 'u_time', 'u_amt', 'u_beat', 'u_prog', 'u_p']) loc[u] = ctx.getUniformLocation(prog, u);
	return {ctx, prog, loc};
};

const Shader: React.FC<{name: string; time: number; amt: number; beat: number; prog: number; p: number[]}> = ({name, time, amt, beat, prog, p}) => {
	const ref = useRef<HTMLCanvasElement>(null);
	const gl = useRef<GL | null>(null);
	useLayoutEffect(() => {
		const c = ref.current;
		if (!c) return;
		if (!gl.current) {
			const ctx = c.getContext('webgl', {preserveDrawingBuffer: true, premultipliedAlpha: true, antialias: false, alpha: true});
			if (!ctx) throw new Error('WebGL is not available: render with --gl angle (or swangle)');
			gl.current = compile(ctx, name);
		}
		const {ctx, loc} = gl.current;
		ctx.viewport(0, 0, c.width, c.height);
		ctx.clearColor(0, 0, 0, 0);
		ctx.clear(ctx.COLOR_BUFFER_BIT);
		ctx.uniform2f(loc.u_res, c.width, c.height);
		ctx.uniform1f(loc.u_time, time);
		ctx.uniform1f(loc.u_amt, amt);
		ctx.uniform1f(loc.u_beat, beat);
		ctx.uniform1f(loc.u_prog, prog);
		ctx.uniform4f(loc.u_p, p[0] ?? 0, p[1] ?? 1, p[2] ?? 0, p[3] ?? 0);
		ctx.drawArrays(ctx.TRIANGLES, 0, 3);
		ctx.finish();
	});
	useEffect(
		() => () => {
			gl.current?.ctx.getExtension('WEBGL_lose_context')?.loseContext();
			gl.current = null;
		},
		[],
	);
	return <canvas ref={ref} width={1080} height={1920} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />;
};

// ---------------------------------------------------------------------------
// The effect layers of a scene
// ---------------------------------------------------------------------------
const layerOf = (fx: Fx) => fx.layer ?? (SHADERS.has(fx.type) ? 'back' : 'front');

export const FxLayer: React.FC<{layer: 'back' | 'front'; cover?: boolean}> = ({layer, cover}) => {
	const info = useContext(SceneCtx);
	const frame = useCurrentFrame() + (cover ? Math.round(3 * FPS) : 0);
	if (!info || !info.fx.length) return null;
	const time = (info.offset + frame) / FPS;
	const hb = sceneBeats(info);
	const beat = beatEnvelope(hb.list, frame / FPS);
	return (
		<div style={{position: 'absolute', inset: layer === 'front' ? -60 : 0, pointerEvents: 'none'}}>
			{info.fx
				.filter((fx) => layerOf(fx) === layer)
				.map((fx, i) => {
					const amt = cover ? fx.intensity ?? 1 : fxEnvelope(fx, info, frame);
					if (amt <= 0.001 && fx.type !== 'dark') return null;
					if (SHADERS.has(fx.type)) {
						const prog = cover ? 0.4 : fxProgress(fx, info, frame);
						const p = fx.type === 'kluver' ? [fx.form ?? 0, fx.brightness ?? 1] : fx.type === 'panic' ? [fx.speed ?? 0.5, 1] : [0, 1];
						return <Shader key={i} name={fx.type} time={time} amt={amt} beat={Math.min(1.5, beat)} prog={prog} p={p} />;
					}
					if (fx.type === 'dark') {
						// darkness closing in from the edges toward a small circle, then over everything
						const k = cover ? 0.5 : fxProgress(fx, info, frame) * (amt > 0 ? 1 : 0);
						if (amt <= 0.001) return null;
						const outer = 150 - 125 * k;
						const inner = Math.max(0, outer - 45);
						const a = (fx.amount ?? 0.96) * amt;
						return <AbsoluteFill key={i} style={{background: `radial-gradient(circle at 50% 42%, rgba(0,0,0,${a * 0.15 * k}) ${inner}%, rgba(0,0,0,${a}) ${outer}%)`}} />;
					}
					if (fx.type === 'flash') {
						const d = frame - info.resolve(fx.at);
						if (cover || d < 0) return null;
						const o = Math.exp(-d / (fx.decay ?? 9)) * (fx.intensity ?? 1);
						return <AbsoluteFill key={i} style={{background: fx.color ?? '#fffbe8', opacity: o}} />;
					}
					if (fx.type === 'heartbeat' && fx.vignette !== false) {
						const v = Math.min(1, beat) * amt;
						return <AbsoluteFill key={i} style={{background: `radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 45%, rgba(190,0,25,${0.55 * v}) 100%)`}} />;
					}
					return null;
				})}
		</div>
	);
};

// Extra motion of the scene content: the heartbeat thump and small hops.
export const fxMotion = (info: SceneInfo | null, frame: number) => {
	let scale = 0;
	let dx = 0;
	let dy = 0;
	let rot = 0;
	if (!info) return {scale, dx, dy, rot};
	const hbFx = info.fx.find((f) => f.type === 'heartbeat');
	if (hbFx && hbFx.thump !== false) {
		const amt = fxEnvelope(hbFx, info, frame);
		scale += 0.018 * Math.min(1.6, beatEnvelope(sceneBeats(info).list, frame / FPS)) * amt;
	}
	for (const fx of info.fx.filter((f) => f.type === 'hop')) {
		const amt = fxEnvelope(fx, info, frame);
		const t = frame / FPS;
		dy -= Math.abs(Math.sin(t * Math.PI * (fx.rate ?? 1.8))) * 22 * amt;
		rot += Math.sin(t * 1.3) * 2.2 * amt;
		dx += Math.sin(t * 0.65) * 18 * amt;
	}
	return {scale, dx, dy, rot};
};

// Heart sounds for the sound-effect track: one per beat, louder for the beat after a pause.
export const heartSounds = (info: SceneInfo): {frame: number; gain: number}[] => {
	const fx = info.fx.find((f) => f.type === 'heartbeat');
	if (!fx || fx.sound === false) return [];
	return sceneBeats(info).list.map((b) => ({frame: Math.round(b.t * FPS), gain: STRENGTH[b.kind] * (fx.volume ?? 1)}));
};

// ---------------------------------------------------------------------------
// Elements: pulse (heart monitor) and clock (time stretching)
// ---------------------------------------------------------------------------
// ECG of one beat at time d seconds after it (P, QRS, T); an early beat has no P wave, a wide QRS and an inverted T.
const g = (x: number, mu: number, w: number) => Math.exp(-((x - mu) * (x - mu)) / (2 * w * w));
const ecg = (b: Beat, d: number) => {
	if (b.kind === 'early') return 0.95 * g(d, 0.0, 0.03) - 0.55 * g(d, 0.07, 0.03) - 0.3 * g(d, 0.32, 0.07);
	const k = b.kind === 'strong' ? 1.15 : 1;
	return 0.12 * g(d, -0.16, 0.025) - 0.1 * g(d, -0.025, 0.008) + k * g(d, 0, 0.011) - 0.25 * g(d, 0.025, 0.01) + 0.25 * g(d, 0.22, 0.05);
};

export const Pulse: React.FC<{item: any; at: number}> = ({item}) => {
	const info = useContext(SceneCtx);
	const frame = useCurrentFrame();
	if (!info) return null;
	const own = item.bpm !== undefined ? {bpm: item.bpm, skips: item.skips, at: undefined, until: undefined} : undefined;
	const {list, start} = sceneBeats(info, own);
	const t = frame / FPS;
	const W = item.width ?? 900;
	const H = item.height ?? 300;
	const span = item.window ?? 3; // seconds on screen
	const pts: string[] = [];
	for (let i = 0; i <= 240; i++) {
		const x = t - span + (span * i) / 240;
		let v = 0;
		for (const b of list) if (Math.abs(x - b.t) < 0.6) v += ecg(b, x - b.t);
		if (x < start) v = 0;
		pts.push(`${((W * i) / 240).toFixed(1)},${(H * 0.62 - v * H * 0.48).toFixed(1)}`);
	}
	// shown rate: average of the last four intervals, like a real monitor
	const past = list.filter((b) => b.t <= t);
	const iv = past.slice(-5).map((b, i, a) => (i ? b.t - a[i - 1].t : 0)).slice(1);
	const bpm = iv.length ? Math.round(60 / (iv.reduce((a, b) => a + b, 0) / iv.length)) : null;
	const env = Math.min(1, beatEnvelope(list, t));
	const color = bpm && bpm > 100 ? '#ff5c6c' : '#6bff9e';
	return (
		<div style={{width: W, background: 'rgba(0,0,0,0.55)', border: '3px solid rgba(255,255,255,0.18)', borderRadius: 30, padding: '22px 26px', boxShadow: '0 12px 40px rgba(0,0,0,0.45)'}}>
			<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', color, fontWeight: 900}}>
				<span style={{fontSize: 40, letterSpacing: 2}}>{item.label ?? 'ECG'}</span>
				<span style={{display: 'flex', alignItems: 'center', gap: 14}}>
					<span style={{fontSize: 52, transform: `scale(${1 + 0.25 * env})`, display: 'inline-block'}}>❤️</span>
					<span style={{fontSize: 96, fontVariantNumeric: 'tabular-nums'}}>{bpm ?? '--'}</span>
					<span style={{fontSize: 34, opacity: 0.8}}>{item.unit ?? 'BPM'}</span>
				</span>
			</div>
			<svg width={W - 52} height={H} viewBox={`0 0 ${W} ${H}`} style={{display: 'block', marginTop: 8}}>
				{[0.25, 0.5, 0.75].map((y) => (
					<line key={y} x1={0} x2={W} y1={H * y} y2={H * y} stroke="rgba(255,255,255,0.08)" strokeWidth={2} />
				))}
				<polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={6} strokeLinejoin="round" style={{filter: `drop-shadow(0 0 8px ${color})`}} />
			</svg>
		</div>
	);
};

// A clock whose second hand slows down: time stretching. slow = final speed (0.2 = five times slower).
export const Clock: React.FC<{item: any; at: number}> = ({item, at}) => {
	const frame = useCurrentFrame();
	const size = item.size ?? 300;
	const T = (item.over ?? 6) * FPS;
	const slow = item.slow ?? 0.15;
	const f = Math.max(0, frame - at);
	const run = f < T ? f - ((1 - slow) * f * f) / (2 * T) : T - ((1 - slow) * T) / 2 + (f - T) * slow;
	const deg = (run / FPS) * 6 * (item.speedup ?? 8); // a lively start, so the slowdown reads
	return (
		<svg width={size} height={size} viewBox="0 0 200 200">
			<circle cx={100} cy={100} r={92} fill="rgba(0,0,0,0.45)" stroke="white" strokeWidth={6} />
			{Array.from({length: 12}, (_, i) => (
				<line key={i} x1={100} y1={16} x2={100} y2={30} stroke="white" strokeWidth={i % 3 ? 3 : 6} transform={`rotate(${i * 30} 100 100)`} />
			))}
			<line x1={100} y1={100} x2={100} y2={52} stroke="white" strokeWidth={8} strokeLinecap="round" transform={`rotate(${deg / 60} 100 100)`} />
			<line x1={100} y1={112} x2={100} y2={26} stroke="#FFE14D" strokeWidth={4} strokeLinecap="round" transform={`rotate(${deg} 100 100)`} />
			<circle cx={100} cy={100} r={7} fill="#FFE14D" />
		</svg>
	);
};
