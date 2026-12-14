// Engine for the vertical TikTok-style video. Everything comes from the props (video.json + voice timings):
// each scene has its audio, its on-screen elements and word-by-word captions.
// To add an element type: a component here, a case in <Element> and an entry in reference/elements.md.
import React, {useContext, useMemo} from 'react';
import {
	AbsoluteFill,
	Audio,
	Img,
	Sequence,
	Series,
	interpolate,
	spring,
	staticFile,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';
import {useAudioData, visualizeAudio} from '@remotion/media-utils';
import {Clock, Fx, FxLayer, Pulse, SceneCtx, SceneInfo, fxMotion, heartSounds} from './fx';

// ---------------------------------------------------------------------------
// Types and timing (PAD and TAIL are copied in scripts/make.py: change both)
// ---------------------------------------------------------------------------
export const FPS = 30;
const PAD = 0.35; // breathing room at the end of each scene, in seconds
const TAIL = 2.0; // the last scene stays on screen a bit longer

export type Word = {text: string; start: number; end: number; pause?: boolean};
export type Item = {type: string; at?: string | number; [key: string]: any};
export type Scene = {
	say: string;
	items?: Item[];
	palette?: string[];
	transition?: 'whip' | 'none';
	duration?: number;
	words?: Word[];
	audioRev?: number; // changes when the scene's voice file is regenerated (make.py)
	avatar?: boolean; // false hides the avatar in this scene
	fx?: Fx[]; // full-frame effects: shaders, darkness, flash, heartbeat, hop (see fx.tsx)
};
export type VideoProps = {
	brand?: string;
	brandFlag?: Flag;
	display?: Record<string, string>;
	palettes?: string[][];
	captions?: boolean;
	motion?: boolean;
	sfx?: boolean;
	musicTrack?: MusicTrack | null; // filled by make.py from video.json's `music`
	cover?: {items?: Item[]; palette?: string[]}; // custom thumbnail; default: scene 1 fully built
	avatar?: boolean | {color?: string}; // narrator avatar, only when the user asks for it
	live?: boolean; // set by `make.py studio`: re-generated voice files get a new URL, so the browser doesn't play a cached one
	scenes: Scene[];
};
// gains are linear volumes computed by make.py from the measured loudness of the track and the voice
type MusicTrack = {src: string; frames: number; duck: number; gap: number};
type Flag = {stripes: string[]; weights?: number[]; vertical?: boolean; size?: number};

export const sceneFrames = (duration: number, last: boolean) => Math.ceil((duration + (last ? TAIL : PAD)) * FPS);

export const totalFrames = (p: VideoProps) =>
	p.scenes.reduce((acc, s, i) => acc + sceneFrames(s.duration ?? 3, i === p.scenes.length - 1), 0);

export const norm = (s: string) =>
	s
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]/g, '');

// `at`: number = seconds; "word" = when the voice says it; "word#2" = the second time.
const resolveAt = (at: Item['at'], words: Word[]): number => {
	if (at === undefined || at === null || at === '') return 0;
	if (typeof at === 'number') return Math.round(at * FPS);
	const [key, nth] = String(at).split('#');
	let seen = 0;
	for (const w of words) {
		if (norm(w.text) === norm(key) && ++seen === Number(nth || 1)) return Math.round(w.start * FPS);
	}
	console.warn(`at not found: ${at}`);
	return 0;
};

// Elements of the first scene that appear at 0 are already on screen in frame 0 (no entrance animation),
// so the first frame works as the preview WhatsApp shows and as the default cover on platforms.
// If none does, the first element is put there anyway: frame 0 is never an empty background.
const SETTLED = -1000;
const flat = (items: Item[]): Item[] => items.flatMap((it) => (it.type === 'row' ? it.items ?? [] : [it]));
const forcedFirst = (scene: Scene): Item | undefined => {
	const items = flat(scene.items ?? []);
	return items.some((it) => resolveAt(it.at, scene.words ?? []) === 0) ? undefined : items[0];
};
const cueFrame = (it: Item, scene: Scene, first: boolean): number => {
	const f = resolveAt(it.at, scene.words ?? []);
	return first && (f === 0 || it === forcedFirst(scene)) ? SETTLED : f;
};

// ---------------------------------------------------------------------------
// Style
// ---------------------------------------------------------------------------
const FONT = '"Segoe UI", "Noto Sans", Arial, "Segoe UI Emoji", "Noto Color Emoji", "Apple Color Emoji", sans-serif';
const YELLOW = '#FFE14D';
const PINK = '#FF5C93';
const PALETTES = [
	['#2b0a3d', '#7a1f5c'],
	['#0f1b4d', '#5b2a86'],
	['#0b3b3a', '#1f6f8b'],
	['#3d0b0b', '#8a2b1f'],
	['#14213d', '#2f6690'],
	['#1d0b3d', '#3a2a86'],
	['#3d1b0b', '#7a4a1f'],
	['#0b2e3d', '#1f7a6a'],
	['#3d0b2b', '#86205b'],
];
// Short names for solid colors (text, borders, bars) and for translucent card backgrounds.
const SOLID: Record<string, string> = {
	yellow: YELLOW,
	pink: PINK,
	red: '#ff6b6b',
	green: '#6bff9e',
	blue: '#9ad0ff',
	white: '#ffffff',
};
const TINT: Record<string, string> = {
	yellow: 'rgba(255,225,77,0.35)',
	pink: 'rgba(255,92,147,0.55)',
	red: 'rgba(255,107,107,0.45)',
	green: 'rgba(107,255,158,0.35)',
	blue: 'rgba(77,210,255,0.35)',
};
const solid = (c: string | undefined, fallback: string) => (c ? SOLID[c] ?? c : fallback);
const tint = (c: string | undefined) => (c ? TINT[c] ?? c : 'rgba(255,255,255,0.12)');

// ---------------------------------------------------------------------------
// Entrance animation
// ---------------------------------------------------------------------------
const Pop: React.FC<{at: number; style?: React.CSSProperties; children: React.ReactNode}> = ({at, style, children}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const s = spring({frame: frame - at, fps, config: {damping: 14, stiffness: 160}});
	const opacity = interpolate(frame - at, [0, 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const base = style?.transform ? ` ${style.transform}` : '';
	return (
		<div style={{...style, opacity, transform: `translateY(${(1 - s) * 60}px) scale(${0.85 + 0.15 * s})${base}`}}>
			{children}
		</div>
	);
};

// ---------------------------------------------------------------------------
// Elements
// ---------------------------------------------------------------------------
const FlagView: React.FC<{flag: Flag; w?: number}> = ({flag, w}) => {
	const width = w ?? flag.size ?? 220;
	const weights = flag.weights ?? flag.stripes.map(() => 1);
	const sum = weights.reduce((a, b) => a + b, 0);
	return (
		<div
			style={{
				width,
				height: width * 0.66,
				borderRadius: Math.max(6, width / 22),
				overflow: 'hidden',
				display: 'flex',
				flexDirection: flag.vertical ? 'row' : 'column',
				boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
			}}
		>
			{flag.stripes.map((c, i) => (
				<div key={i} style={{flex: weights[i] / sum, background: c}} />
			))}
		</div>
	);
};

const CENTERED = new Set(['title', 'chip', 'stamp', 'big', 'note', 'flag', 'emoji', 'booklet', 'image', 'pulse', 'clock']);

const Element: React.FC<{item: Item; at: number; last: boolean; inRow?: boolean}> = ({item, at, last, inRow}) => {
	const frame = useCurrentFrame();
	const center: React.CSSProperties = CENTERED.has(item.type) && !inRow ? {alignSelf: 'center', textAlign: 'center'} : {};
	switch (item.type) {
		case 'heading':
			return (
				<Pop at={at} style={{color: solid(item.color, YELLOW), fontSize: item.size ?? 70, fontWeight: 900, marginBottom: 26, lineHeight: 1.1, textShadow: '0 6px 20px rgba(0,0,0,0.5)'}}>
					{item.text}
				</Pop>
			);
		case 'title':
			return (
				<Pop at={at} style={{...center, color: solid(item.color, 'white'), fontSize: item.size ?? 104, fontWeight: 900, lineHeight: 1.05, margin: '20px 0'}}>
					{item.text}
				</Pop>
			);
		case 'card': {
			const big = Boolean(item.big);
			return (
				<Pop
					at={at}
					style={{
						transformOrigin: 'left center',
						display: 'flex',
						alignItems: 'center',
						gap: 26,
						background: tint(item.accent),
						border: '3px solid rgba(255,255,255,0.25)',
						borderRadius: 34,
						padding: big ? '34px 40px' : '24px 34px',
						margin: '14px 0',
						color: 'white',
						fontSize: item.size ?? (big ? 58 : 46),
						fontWeight: 800,
						lineHeight: 1.15,
						boxShadow: '0 12px 40px rgba(0,0,0,0.35)',
					}}
				>
					{item.emoji ? <span style={{fontSize: big ? 76 : 60}}>{item.emoji}</span> : null}
					<span>{item.text}</span>
				</Pop>
			);
		}
		case 'chip':
			return (
				<Pop at={at} style={{...center, margin: '16px 0', background: solid(item.color, PINK), color: item.textColor ?? 'white', fontSize: item.size ?? 50, fontWeight: 900, borderRadius: 30, padding: '16px 36px', transform: `rotate(${item.tilt ?? -3}deg)`}}>
					{item.text}
				</Pop>
			);
		case 'stamp': {
			const c = solid(item.color, PINK);
			return (
				<Pop at={at} style={{...center, margin: '22px 0', border: `6px solid ${c}`, color: c, fontSize: item.size ?? 52, fontWeight: 900, borderRadius: 18, padding: '10px 30px', transform: `rotate(${item.tilt ?? -4}deg)`, background: 'rgba(0,0,0,0.35)'}}>
					{item.text}
				</Pop>
			);
		}
		case 'big':
			return (
				<Pop at={at} style={{...center, color: solid(item.color, YELLOW), fontSize: item.size ?? 140, fontWeight: 900, margin: '10px 0', lineHeight: 1.05, textShadow: '0 10px 30px rgba(0,0,0,0.5)'}}>
					{item.text}
				</Pop>
			);
		case 'bar': {
			const grow = interpolate(frame - at, [0, 20], [0, item.pct ?? 50], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
			return (
				<Pop at={at} style={{margin: '16px 0'}}>
					<div style={{color: 'white', fontSize: 40, fontWeight: 800, marginBottom: 10}}>{item.label}</div>
					<div style={{background: 'rgba(255,255,255,0.15)', borderRadius: 20, height: 74, overflow: 'hidden'}}>
						<div style={{width: `${grow}%`, height: '100%', background: solid(item.color, YELLOW), borderRadius: 20, display: 'flex', alignItems: 'center', paddingLeft: 24, color: '#111', fontSize: 40, fontWeight: 900, whiteSpace: 'nowrap'}}>
							{item.value}
						</div>
					</div>
				</Pop>
			);
		}
		case 'progress': {
			const fill = interpolate(frame - at, [0, 30], [0, item.pct ?? 50], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
			return (
				<Pop at={at} style={{margin: '14px 0'}}>
					<div style={{color: 'white', fontSize: 42, fontWeight: 800, marginBottom: 12}}>{item.label}</div>
					<div style={{background: 'rgba(255,255,255,0.15)', borderRadius: 24, height: 70, overflow: 'hidden', border: '3px solid rgba(255,255,255,0.3)'}}>
						<div style={{width: `${fill}%`, height: '100%', background: `linear-gradient(90deg, ${SOLID.green}, ${YELLOW})`}} />
					</div>
				</Pop>
			);
		}
		case 'step':
			return (
				<Pop at={at} style={{display: 'flex', gap: 30, alignItems: 'stretch', transformOrigin: 'left center'}}>
					<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', width: 60}}>
						<div style={{width: 50, height: 50, borderRadius: '50%', background: item.gold ? YELLOW : 'white', border: '8px solid rgba(0,0,0,0.25)'}} />
						{last ? null : <div style={{flex: 1, width: 8, background: 'rgba(255,255,255,0.5)', minHeight: 90}} />}
					</div>
					<div style={{paddingBottom: 30}}>
						<div style={{color: YELLOW, fontSize: 50, fontWeight: 900}}>{item.year}</div>
						<div style={{color: 'white', fontSize: 44, fontWeight: 800, lineHeight: 1.15}}>{item.text}</div>
					</div>
				</Pop>
			);
		case 'flag':
			return (
				<Pop at={at} style={{...center, margin: '20px 0'}}>
					<FlagView flag={item as unknown as Flag} />
				</Pop>
			);
		case 'emoji':
			return (
				<Pop at={at} style={{...center, fontSize: item.size ?? 200, lineHeight: 1.1}}>
					{item.char}
				</Pop>
			);
		case 'booklet':
			return (
				<Pop at={at} style={{...center, margin: '10px 0'}}>
					<div style={{width: 400, height: 560, background: `linear-gradient(160deg, ${item.color ?? '#7a1424'}, #00000088)`, backgroundColor: item.color ?? '#7a1424', borderRadius: 28, boxShadow: '0 20px 60px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: '50px 0', color: item.ink ?? '#f3d27a', fontWeight: 800, textAlign: 'center'}}>
						<div style={{fontSize: 30, letterSpacing: 3}}>{item.top ?? ''}</div>
						<div style={{fontSize: 120}}>{item.emoji ?? ''}</div>
						<div>
							<div style={{fontSize: 44, letterSpacing: 4}}>{item.name ?? ''}</div>
							<div style={{fontSize: 30, letterSpacing: 3, marginTop: 8}}>{item.sub ?? ''}</div>
						</div>
					</div>
				</Pop>
			);
		case 'image':
			return (
				<Pop at={at} style={{...center, margin: '14px 0'}}>
					<Img src={staticFile(item.src)} style={{width: item.width ?? 800, borderRadius: item.radius ?? 28, boxShadow: '0 16px 48px rgba(0,0,0,0.45)'}} />
				</Pop>
			);
		case 'note':
			return (
				<Pop at={at} style={{...center, marginTop: 16, color: 'rgba(255,255,255,0.8)', fontSize: item.size ?? 34, fontWeight: 600}}>
					{item.text}
				</Pop>
			);
		case 'pulse':
			return (
				<Pop at={at} style={{...center, margin: '16px 0'}}>
					<Pulse item={item} at={at} />
				</Pop>
			);
		case 'clock':
			return (
				<Pop at={at} style={{...center, margin: '14px 0'}}>
					<Clock item={item} at={at} />
				</Pop>
			);
		case 'spacer':
			return <div style={{height: item.h ?? 40}} />;
		default:
			return (
				<div style={{color: 'red', fontSize: 40}}>
					Unknown element type: {item.type}
				</div>
			);
	}
};

// ---------------------------------------------------------------------------
// Background, header, progress bar and captions
// ---------------------------------------------------------------------------
// `from` = the previous scene's colors: the new background fades in over them during the transition.
const Background: React.FC<{colors: string[]; from?: string[]; frames: number}> = ({colors, from, frames}) => {
	const frame = useCurrentFrame();
	const x = Math.sin(frame / 50) * 120;
	const y = Math.cos(frame / 65) * 160;
	const zoom = frames > 0 ? interpolate(frame, [0, frames], [1, 1.06], {extrapolateRight: 'clamp'}) : 1;
	const fade = from ? interpolate(frame, [0, 8], [0, 1], {extrapolateRight: 'clamp'}) : 1;
	return (
		<AbsoluteFill>
			{from && fade < 1 ? <AbsoluteFill style={{background: `linear-gradient(160deg, ${from[0]}, ${from[1]})`}} /> : null}
			<AbsoluteFill style={{opacity: fade, transform: `scale(${zoom})`, background: `linear-gradient(160deg, ${colors[0]}, ${colors[1]})`}}>
			<div style={{position: 'absolute', left: 620 + x, top: 260 + y, width: 520, height: 520, borderRadius: '50%', background: PINK, opacity: 0.22, filter: 'blur(90px)'}} />
			<div style={{position: 'absolute', left: 60 - x, top: 1150 - y, width: 600, height: 600, borderRadius: '50%', background: '#4dd2ff', opacity: 0.18, filter: 'blur(100px)'}} />
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

const Header: React.FC<{brand?: string; flag?: Flag; index: number; total: number}> = ({brand, flag, index, total}) => (
	<div style={{position: 'absolute', top: 90, left: 70, right: 70, display: 'flex', justifyContent: brand ? 'space-between' : 'flex-end', alignItems: 'center', fontFamily: FONT}}>
		{brand ? (
			<div style={{display: 'flex', alignItems: 'center', gap: 18, background: 'rgba(0,0,0,0.35)', borderRadius: 40, padding: '14px 28px'}}>
				{flag ? <FlagView flag={flag} w={56} /> : null}
				<span style={{color: 'white', fontSize: 38, fontWeight: 800}}>{brand}</span>
			</div>
		) : null}
		{total > 0 ? (
			<span style={{color: 'rgba(255,255,255,0.8)', fontSize: 36, fontWeight: 700}}>
				{index + 1}/{total}
			</span>
		) : null}
	</div>
);

const ProgressBar: React.FC<{total: number}> = ({total}) => {
	const frame = useCurrentFrame();
	return <div style={{position: 'absolute', top: 0, left: 0, height: 14, width: `${(frame / total) * 100}%`, background: YELLOW}} />;
};

const chunk = (words: Word[]) => {
	const out: Word[][] = [];
	let cur: Word[] = [];
	for (const w of words) {
		cur.push(w);
		if (w.pause || cur.length >= 4) {
			out.push(cur);
			cur = [];
		}
	}
	if (cur.length) out.push(cur);
	return out;
};

const Captions: React.FC<{words: Word[]; display: Record<string, string>}> = ({words, display}) => {
	const frame = useCurrentFrame();
	const t = frame / FPS;
	const chunks = chunk(words);
	if (!chunks.length || t < chunks[0][0].start) return null;
	let active = chunks.findIndex((c, i) => t >= c[0].start && (i === chunks.length - 1 || t < chunks[i + 1][0].start));
	if (active < 0) active = chunks.length - 1;
	const c = chunks[active];
	return (
		<div style={{position: 'absolute', left: 60, right: 60, top: 1450, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 30, rowGap: 6}}>
			{c.map((w, i) => {
				const on = t >= w.start && t < (c[i + 1]?.start ?? w.end + 0.6);
				return (
					<span
						key={i}
						style={{
							display: 'inline-block',
							padding: '0 8px',
							fontFamily: FONT,
							fontSize: 88,
							fontWeight: 900,
							color: on ? YELLOW : 'white',
							transform: on ? 'scale(1.06)' : 'scale(1)',
							WebkitTextStroke: '14px black',
							paintOrder: 'stroke fill',
							textShadow: '0 8px 24px rgba(0,0,0,0.6)',
							lineHeight: 1.25,
						}}
					>
						{display[norm(w.text)] ?? w.text}
					</span>
				);
			})}
		</div>
	);
};

// ---------------------------------------------------------------------------
// Motion: whip transition between scenes, slow push-in, punch on impact elements
// ---------------------------------------------------------------------------
// The whip happens inside each scene's own frames (the last EXIT frames of one scene and the first
// ENTER frames of the next), so scene lengths and cue timing are the same with or without motion.
const ENTER = 7;
const EXIT = 6;
const WHIP_PX = 170;
const WHIP_BLUR = 18;
type Impact = {frame: number; shake: boolean};

const impacts = (scene: Scene, first: boolean): Impact[] =>
	(scene.items ?? [])
		.filter((it) => it.type === 'big' || it.type === 'stamp')
		.map((it) => ({frame: cueFrame(it, scene, first), shake: it.type === 'stamp'}))
		.filter((h) => h.frame >= 0);

const SceneMotion: React.FC<{
	frames: number;
	enter: boolean;
	exit: boolean;
	hits: Impact[];
	on: boolean;
	children: React.ReactNode;
}> = ({frames, enter, exit, hits, on, children}) => {
	const frame = useCurrentFrame();
	const extra = fxMotion(useContext(SceneCtx), frame);
	const fxT = `translate(${extra.dx}px, ${extra.dy}px) rotate(${extra.rot}deg) scale(${1 + extra.scale})`;
	if (!on) return <AbsoluteFill style={{transform: fxT}}>{children}</AbsoluteFill>;
	let x = 0;
	let y = 0;
	let blur = 0;
	if (enter && frame < ENTER) {
		const e = 1 - Math.pow(1 - frame / ENTER, 3); // ease-out
		x = (1 - e) * WHIP_PX;
		blur = (1 - e) * WHIP_BLUR;
	}
	if (exit && frame >= frames - EXIT) {
		const e = Math.pow((frame - (frames - EXIT) + 1) / EXIT, 3); // ease-in
		x = -e * WHIP_PX;
		blur = e * WHIP_BLUR;
	}
	// Slow push-in over the whole scene, plus a short punch when a big number or a stamp lands.
	let scale = interpolate(frame, [0, frames], [1, 1.025], {extrapolateRight: 'clamp'});
	for (const h of hits) {
		const d = frame - h.frame;
		if (d >= 0 && d < 10) scale += 0.03 * (1 - d / 10);
		if (h.shake && d >= 0 && d < 7) {
			x += Math.sin(d * 2.6) * 7 * (1 - d / 7);
			y += Math.cos(d * 3.3) * 5 * (1 - d / 7);
		}
	}
	return (
		<AbsoluteFill style={{transform: `translate(${x}px, ${y}px) scale(${scale}) ${fxT}`, filter: blur > 0.2 ? `blur(${blur}px)` : undefined}}>
			{children}
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------
// Sound effects: synthesized by scripts/sfx.py, copied to <project>/public/sfx by make.py
// ---------------------------------------------------------------------------
// One soft sound per visual beat, mixed well below the voice. An item can override its sound with
// "sfx": "pop" | "tick" | "thud" | "whoosh" | "none".
const SFX_FOR: Record<string, string> = {
	card: 'pop',
	chip: 'pop',
	step: 'pop',
	bar: 'pop',
	progress: 'pop',
	flag: 'pop',
	emoji: 'pop',
	booklet: 'pop',
	image: 'pop',
	big: 'tick',
	stamp: 'thud',
};
const SFX_GAIN: Record<string, number> = {pop: 0.2, tick: 0.16, thud: 0.3, whoosh: 0.2, heart: 0.5};
const SFX_GAP = 4; // frames (~130 ms): never two effects closer than this
const WHOOSH_GAP = 10; // nothing else right around a scene change
type Sfx = {frame: number; name: string; gain?: number};

const sfxEvents = (scenes: Scene[], motion: boolean): Sfx[] => {
	const events: Sfx[] = [];
	let start = 0;
	scenes.forEach((s, i) => {
		if (motion && i > 0 && s.transition !== 'none') events.push({frame: Math.max(0, start - EXIT - 2), name: 'whoosh'});
		for (const it of flat(s.items ?? [])) {
			const name = it.sfx ?? SFX_FOR[it.type];
			const at = cueFrame(it, s, i === 0);
			if (name && name !== 'none' && at >= 0) events.push({frame: start + at, name});
		}
		start += sceneFrames(s.duration ?? 3, i === scenes.length - 1);
	});
	// Whooshes win, then earlier sounds; anything too close to a kept sound is dropped.
	const kept: Sfx[] = [];
	const rank = (e: Sfx) => (e.name === 'whoosh' ? 0 : 1);
	for (const e of [...events].sort((a, b) => rank(a) - rank(b) || a.frame - b.frame)) {
		const gap = (k: Sfx) => (k.name === 'whoosh' || e.name === 'whoosh' ? WHOOSH_GAP : SFX_GAP);
		if (!kept.some((k) => Math.abs(k.frame - e.frame) < gap(k))) kept.push(e);
	}
	let pops = 0;
	const out = kept.sort((a, b) => a.frame - b.frame).map((e) => (e.name === 'pop' ? {...e, name: `pop${(pops++ % 3) + 1}`} : e)); // vary the pop
	// Heartbeats keep their rhythm: they are never dropped for being close to another sound.
	start = 0;
	scenes.forEach((s, i) => {
		const frames = sceneFrames(s.duration ?? 3, i === scenes.length - 1);
		const info: SceneInfo = {fx: s.fx ?? [], resolve: (at) => resolveAt(at, s.words ?? []), frames, offset: start, first: i === 0};
		for (const h of heartSounds(info)) if (h.frame < frames) out.push({frame: start + h.frame, name: 'heart', gain: h.gain});
		start += frames;
	});
	return out;
};

const SoundEffects: React.FC<{events: Sfx[]}> = ({events}) => (
	<>
		{events.map((e, k) => (
			<Sequence key={k} from={e.frame} durationInFrames={20}>
				<Audio src={staticFile(`sfx/${e.name}.wav`)} volume={(SFX_GAIN[e.name.replace(/\d$/, '')] ?? 0.2) * (e.gain ?? 1)} />
			</Sequence>
		))}
	</>
);

// ---------------------------------------------------------------------------
// Background music with ducking: quiet under the voice, a bit louder in long pauses and at the end
// ---------------------------------------------------------------------------
const MUSIC_FADE_IN = 15; // frames
const MUSIC_FADE_OUT = 45;
const MUSIC_XFADE = 30; // crossfade when a short track has to loop
const VOICE_HOLD = Math.round(0.6 * FPS); // pauses shorter than this keep the music ducked
const DUCK_LEAD = 3; // start ducking a little before the first word

const musicEnvelope = (scenes: Scene[], total: number, track: MusicTrack): number[] => {
	const voiced = new Array<boolean>(total).fill(false);
	let start = 0;
	scenes.forEach((s, i) => {
		const ws = s.words ?? [];
		let k = 0;
		while (k < ws.length) {
			// merge words separated by short pauses into one voiced stretch
			let end = ws[k].end;
			let j = k + 1;
			while (j < ws.length && (ws[j].start - end) * FPS < VOICE_HOLD) end = Math.max(end, ws[j++].end);
			const a = Math.max(0, start + Math.floor(ws[k].start * FPS) - DUCK_LEAD);
			const b = Math.min(total, start + Math.ceil(end * FPS) + 2);
			for (let f = a; f < b; f++) voiced[f] = true;
			k = j;
		}
		start += sceneFrames(s.duration ?? 3, i === scenes.length - 1);
	});
	// one-pole smoothing: duck fast (about 3 frames), come back up slowly (about 12 frames)
	const env: number[] = [];
	let g = voiced[0] ? track.duck : track.gap;
	for (let f = 0; f < total; f++) {
		const target = voiced[f] ? track.duck : track.gap;
		g += (target - g) * (target < g ? 0.35 : 0.08);
		const fade = Math.min(1, f / MUSIC_FADE_IN, (total - 1 - f) / MUSIC_FADE_OUT);
		env.push(Math.max(0, Math.min(1, g * fade)));
	}
	return env;
};

const Music: React.FC<{scenes: Scene[]; total: number; track: MusicTrack}> = ({scenes, total, track}) => {
	const env = useMemo(() => musicEnvelope(scenes, total, track), [scenes, total, track]);
	const xf = track.frames > 3 * MUSIC_XFADE ? MUSIC_XFADE : 0;
	const step = track.frames - xf;
	const reps = Math.max(1, Math.ceil((total - xf) / step));
	return (
		<>
			{Array.from({length: reps}, (_, k) => (
				<Sequence key={k} from={k * step} durationInFrames={track.frames}>
					<Audio
						src={staticFile(track.src)}
						volume={(f) => {
							const at = k * step + f;
							if (at >= total) return 0;
							const inX = k > 0 && xf ? Math.min(1, f / xf) : 1;
							const outX = k < reps - 1 && xf ? Math.min(1, (track.frames - 1 - f) / xf) : 1;
							return env[at] * inX * outX;
						}}
					/>
				</Sequence>
			))}
		</>
	);
};

// ---------------------------------------------------------------------------
// Narrator avatar (opt-in): a small screen-faced robot under the captions whose mouth follows the voice
// ---------------------------------------------------------------------------
const AVATAR = 210; // px
const syllables = (w: string) => Math.max(1, (norm(w).match(/[aeiouy]+/g) ?? []).length);

// Fallback while the audio isn't decoded yet (Studio): open and close once per syllable of the current word.
const mouthFromWords = (words: Word[], t: number) => {
	const w = words.find((x) => t >= x.start && t < x.end);
	if (!w) return 0;
	const p = (t - w.start) / Math.max(0.05, w.end - w.start);
	return Math.abs(Math.sin(Math.PI * p * syllables(w.text)));
};

const speechLevel = (bins: number[]) => bins.slice(1, 12).reduce((a, b) => a + b, 0) / 11;

const Avatar: React.FC<{src: string; words: Word[]; color: string; offset: number}> = ({src, words, color, offset}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const audio = useAudioData(src);
	// Self-calibrating: the loudness reference is the 90th percentile of this scene's speech, sampled once.
	const ref = useMemo(() => {
		if (!audio) return 1;
		const n = Math.floor(audio.durationInSeconds * fps);
		const levels: number[] = [];
		for (let f = 0; f < n; f += Math.max(1, Math.floor(n / 60))) {
			levels.push(speechLevel(visualizeAudio({fps, frame: f, audioData: audio, numberOfSamples: 32})));
		}
		levels.sort((a, b) => a - b);
		return Math.max(1e-4, levels[Math.floor(levels.length * 0.9)] ?? 1);
	}, [audio, fps]);
	const open = audio
		? // quiet stretches close the mouth, the loudest 10 % open it fully
		  Math.min(1, Math.max(0, (speechLevel(visualizeAudio({fps, frame, audioData: audio, numberOfSamples: 32, smoothing: true})) / ref - 0.3) / 0.8))
		: mouthFromWords(words, frame / fps);

	const g = frame + offset; // global frame: idle motion and blinks continue across scene cuts
	const bob = Math.sin(g / 14) * 4 - open * 3;
	const blink = g % 107 < 4 || (g + 41) % 263 < 3 ? 0.12 : 1;
	const mouthH = 6 + open * 30;
	return (
		<div style={{position: 'absolute', left: (1080 - AVATAR) / 2, top: 1690, width: AVATAR, height: AVATAR, transform: `translateY(${bob}px) rotate(${Math.sin(g / 23) * 2}deg)`}}>
			<div style={{position: 'absolute', inset: 20, borderRadius: '50%', background: color, opacity: 0.18 + open * 0.25, filter: 'blur(28px)'}} />
			<svg viewBox="0 0 200 200" width={AVATAR} height={AVATAR} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				<defs>
					<linearGradient id="av-head" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stopColor="#f6f8fc" />
						<stop offset="1" stopColor="#c9d1e3" />
					</linearGradient>
				</defs>
				<line x1="100" y1="34" x2="100" y2="14" stroke="#c9d1e3" strokeWidth="6" strokeLinecap="round" />
				<circle cx="100" cy="12" r={8 + open * 2} fill={color} />
				<rect x="14" y="78" width="16" height="44" rx="8" fill={color} />
				<rect x="170" y="78" width="16" height="44" rx="8" fill={color} />
				<rect x="24" y="32" width="152" height="140" rx="42" fill="url(#av-head)" />
				<rect x="40" y="50" width="120" height="102" rx="30" fill="#151a33" />
				<g fill="#6ff3ff">
					<rect x="62" y={86 - 13 * blink} width="20" height={26 * blink} rx="10" />
					<rect x="118" y={86 - 13 * blink} width="20" height={26 * blink} rx="10" />
					<rect x={100 - 20 + open * 3} y={128 - mouthH / 2} width={40 - open * 6} height={mouthH} rx={Math.min(mouthH / 2, 12)} />
				</g>
			</svg>
		</div>
	);
};

// ---------------------------------------------------------------------------
// Scene and video
// ---------------------------------------------------------------------------
// `bottom` leaves room for the captions; the cover has none, so it centers the content (profile grids crop to 3:4).
const SceneBody: React.FC<{scene: Scene; first?: boolean; bottom?: number}> = ({scene, first = false, bottom = 520}) => {
	const items = scene.items ?? [];
	return (
		<div style={{position: 'absolute', top: 230, left: 70, right: 70, bottom, display: 'flex', flexDirection: 'column', justifyContent: 'center', fontFamily: FONT}}>
			{items.map((item, i) =>
				item.type === 'row' ? (
					<div key={i} style={{display: 'flex', flexWrap: 'wrap', gap: 18, justifyContent: item.center ? 'center' : 'flex-start'}}>
						{(item.items ?? []).map((sub: Item, j: number) => (
							<Element key={j} item={sub} at={cueFrame(sub, scene, first)} last inRow />
						))}
					</div>
				) : (
					<Element key={i} item={item} at={cueFrame(item, scene, first)} last={item.type === 'step' && items[i + 1]?.type !== 'step'} />
				),
			)}
		</div>
	);
};

export const Video: React.FC<VideoProps> = (props) => {
	const scenes = props.scenes ?? [];
	const palettes = props.palettes?.length ? props.palettes : PALETTES;
	const display: Record<string, string> = {};
	for (const [k, v] of Object.entries(props.display ?? {})) display[norm(k)] = v;
	const total = totalFrames(props);
	const avatarColor = typeof props.avatar === 'object' ? solid(props.avatar.color, YELLOW) : YELLOW;
	const starts = scenes.map((_, i) => scenes.slice(0, i).reduce((acc, s, k) => acc + sceneFrames(s.duration ?? 3, k === scenes.length - 1), 0));
	return (
		<AbsoluteFill style={{fontFamily: FONT, background: '#000'}}>
			<Series>
				{scenes.map((s, i) => {
					const frames = sceneFrames(s.duration ?? 3, i === scenes.length - 1);
					const motion = props.motion !== false;
					const whip = (k: number) => motion && k > 0 && k < scenes.length && scenes[k].transition !== 'none';
					const colors = (k: number) => scenes[k].palette ?? palettes[k % palettes.length];
					const voiceSrc = (k: number) => staticFile(`audio/s${k + 1}.mp3`) + (props.live && scenes[k].audioRev ? `?v=${scenes[k].audioRev}` : '');
					const info: SceneInfo = {fx: s.fx ?? [], resolve: (at) => resolveAt(at, s.words ?? []), frames, offset: starts[i], first: i === 0};
					return (
						<Series.Sequence key={i} durationInFrames={frames}>
							<SceneCtx.Provider value={info}>
								<Background colors={colors(i)} from={whip(i) ? colors(i - 1) : undefined} frames={motion ? frames : 0} />
								<FxLayer layer="back" />
								<Header brand={props.brand} flag={props.brandFlag} index={i} total={scenes.length} />
								<SceneMotion frames={frames} enter={whip(i)} exit={whip(i + 1)} hits={impacts(s, i === 0)} on={motion}>
									<SceneBody scene={s} first={i === 0} />
									<FxLayer layer="front" />
									{props.captions === false ? null : <Captions words={s.words ?? []} display={display} />}
								</SceneMotion>
							</SceneCtx.Provider>
							{s.duration ? <Audio src={voiceSrc(i)} /> : null}
							{props.avatar && s.avatar !== false && s.duration ? <Avatar src={voiceSrc(i)} words={s.words ?? []} color={avatarColor} offset={starts[i]} /> : null}
						</Series.Sequence>
					);
				})}
			</Series>
			{props.musicTrack ? <Music scenes={scenes} total={total} track={props.musicTrack} /> : null}
			{props.sfx === false ? null : <SoundEffects events={sfxEvents(scenes, props.motion !== false)} />}
			<ProgressBar total={total} />
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------
// Cover (thumbnail): the first scene with every element in place, without captions or progress bar;
// or the `cover` items of video.json. Its items lose their `at`, so `first` shows them all in place.
// Rendered as a still by render.mjs --cover.
// ---------------------------------------------------------------------------
const unCued = (items: Item[]): Item[] => items.map((it) => ({...it, at: undefined, items: it.items ? unCued(it.items) : undefined}));

export const Cover: React.FC<VideoProps> = (props) => {
	const first: Scene = props.scenes?.[0] ?? {say: '', items: []};
	const scene: Scene = {...first, words: [], items: unCued(props.cover?.items ?? first.items ?? [])};
	const palettes = props.palettes?.length ? props.palettes : PALETTES;
	// the cover keeps scene 1's lasting effects (shaders, darkness), without the timed ones
	const fx = (first.fx ?? []).filter((f) => ['kluver', 'dissolve', 'panic', 'snow', 'dark'].includes(f.type));
	const info: SceneInfo = {fx, resolve: () => 0, frames: 300, offset: 0, first: true};
	return (
		<AbsoluteFill style={{fontFamily: FONT, background: '#000'}}>
			<SceneCtx.Provider value={info}>
				<Background colors={props.cover?.palette ?? first.palette ?? palettes[0]} frames={0} />
				<FxLayer layer="back" cover />
				<Header brand={props.brand} flag={props.brandFlag} index={0} total={0} />
				<SceneBody scene={scene} first bottom={230} />
			</SceneCtx.Provider>
		</AbsoluteFill>
	);
};
