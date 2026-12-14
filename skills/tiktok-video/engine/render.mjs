// Renders review stills and/or the full video from a single bundle (faster than calling `remotion still`
// once per frame). Called by scripts/make.py; no need to run it by hand.
//   node render.mjs --props props.json --public <proyecto>/public --outdir <dir> --stills 10,200
//   node render.mjs --props props.json --public <proyecto>/public --video out.mp4 --concurrency 2 --crf 20
//   node render.mjs --props props.json --public <proyecto>/public --audio mix.wav     (audio only, to check the mix)
//   --cover cover.png can be added to any of them: the thumbnail (the Cover still)
//   --scale 0.5 renders the video at half size (draft)
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];

const inputProps = JSON.parse(fs.readFileSync(args.props, 'utf8'));
// WebGL for the shader effects: the GPU through ANGLE by default; --gl swangle forces software rendering
// (slower, for machines without a usable GPU).
const chromiumOptions = {gl: args.gl ?? process.env.TIKTOK_VIDEO_GL ?? 'angle'};
const serveUrl = await bundle({entryPoint: path.join(here, 'src', 'index.ts'), publicDir: args.public});
const composition = await selectComposition({serveUrl, id: 'TikTok', inputProps, chromiumOptions});
console.log(`composition: ${composition.durationInFrames} frames (${(composition.durationInFrames / composition.fps).toFixed(1)} s)`);

if (args.stills) {
	fs.mkdirSync(args.outdir, {recursive: true});
	const names = (args.names ?? '').split(',');
	const frames = args.stills.split(',').map(Number);
	for (const [i, frame] of frames.entries()) {
		const output = path.join(args.outdir, `${names[i] || 'f' + frame}.png`);
		await renderStill({serveUrl, composition, frame, output, inputProps, chromiumOptions});
		console.log(`still ${output}`);
	}
}

if (args.cover) {
	const cover = await selectComposition({serveUrl, id: 'Cover', inputProps, chromiumOptions});
	await renderStill({serveUrl, composition: cover, frame: 0, output: args.cover, inputProps, chromiumOptions});
	console.log(`cover ${args.cover}`);
}

if (args.audio) {
	await renderMedia({serveUrl, composition, codec: 'wav', outputLocation: args.audio, inputProps, concurrency: 2, chromiumOptions});
	console.log(`audio ${args.audio}`);
}

if (args.video) {
	let last = -1;
	await renderMedia({
		serveUrl,
		composition,
		codec: 'h264',
		outputLocation: args.video,
		inputProps,
		chromiumOptions,
		concurrency: Number(args.concurrency ?? 2),
		crf: Number(args.crf ?? 20),
		scale: Number(args.scale ?? 1), // 0.5 = draft at 540x960
		onProgress: ({progress}) => {
			const step = Math.floor(progress * 10);
			if (step !== last) {
				last = step;
				console.log(`render ${step * 10}%`);
			}
		},
	});
	console.log(`video ${args.video}`);
}
