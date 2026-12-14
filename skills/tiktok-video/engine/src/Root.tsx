import React from 'react';
import {Composition, Still} from 'remotion';
import {Cover, FPS, Video, VideoProps, totalFrames} from './Video';

// The duration comes from the props: the sum of each scene's narration (see tts.py).
export const Root: React.FC = () => (
	<>
		<Composition
			id="TikTok"
			component={Video as React.FC<any>}
			fps={FPS}
			width={1080}
			height={1920}
			durationInFrames={FPS}
			defaultProps={{scenes: []} as VideoProps}
			calculateMetadata={({props}) => ({durationInFrames: Math.max(FPS, totalFrames(props as VideoProps))})}
		/>
		<Still id="Cover" component={Cover as React.FC<any>} width={1080} height={1920} defaultProps={{scenes: []} as VideoProps} />
	</>
);
