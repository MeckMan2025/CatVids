const MECKMAN_STYLES = `
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    background: #000000;
    color: #FFFFFF;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
    line-height: 1.7;
    padding: 80px 20px;
  }
  .container {
    max-width: 680px;
    margin: 0 auto;
  }
  .panel {
    background: #2A2A2A;
    border: 1px solid rgba(255, 242, 204, 0.2);
    border-radius: 12px;
    padding: 48px 40px;
  }
  h1 {
    font-size: 1.8rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    margin-bottom: 8px;
  }
  h1 .accent-line {
    display: block;
    width: 40px;
    height: 2px;
    background: #CC0000;
    margin: 12px 0 0 0;
  }
  .subtitle {
    color: #CCCCCC;
    font-size: 0.9rem;
    margin-bottom: 40px;
  }
  h2 {
    font-size: 1.05rem;
    font-weight: 600;
    color: #FFF2CC;
    margin-top: 32px;
    margin-bottom: 12px;
  }
  p {
    color: #CCCCCC;
    font-size: 0.95rem;
    margin-bottom: 16px;
  }
  a {
    color: #FFF2CC;
    text-decoration: none;
    transition: color 0.2s;
  }
  a:hover { color: #CC0000; }
  .divider {
    text-align: center;
    margin: 32px 0;
    color: rgba(255, 242, 204, 0.2);
    font-size: 0.6rem;
    letter-spacing: 8px;
  }
  .nav {
    margin-top: 40px;
    padding-top: 24px;
    border-top: 1px solid rgba(255, 242, 204, 0.1);
    display: flex;
    gap: 24px;
  }
  .nav a {
    font-size: 0.85rem;
    color: #CCCCCC;
  }
  .nav a:hover { color: #CC0000; }
  .gallery {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
    margin-top: 32px;
  }
  .video-card {
    background: #000000;
    border: 1px solid rgba(255, 242, 204, 0.15);
    border-radius: 12px;
    overflow: hidden;
    width: 100%;
    max-width: 360px;
  }
  .video-card video {
    width: 100%;
    display: block;
    cursor: pointer;
  }
  .video-card .caption {
    padding: 12px 16px;
    font-size: 0.85rem;
    color: #CCCCCC;
  }
  .video-card .caption strong {
    color: #FFFFFF;
    display: block;
    margin-bottom: 2px;
  }
  .empty-state {
    text-align: center;
    padding: 48px 0;
    color: #666666;
    font-size: 0.95rem;
  }
  @media (max-width: 560px) {
    body { padding: 40px 12px; }
    .panel { padding: 32px 20px; }
    .video-card { max-width: 100%; }
  }
</style>`;

function pageNav(current) {
	const links = [
		{ href: '/', label: 'Home' },
		{ href: '/privacy', label: 'Privacy' },
		{ href: '/terms', label: 'Terms' },
	];
	return '<div class="nav">' + links
		.filter(l => l.href !== current)
		.map(l => `<a href="${l.href}">${l.label}</a>`)
		.join('') + '</div>';
}

function htmlPage(title, body, currentPath) {
	return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><link rel="manifest" href="/manifest.json"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="icon" type="image/png" href="/apple-touch-icon.png"><meta name="theme-color" content="#000000"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black">${MECKMAN_STYLES}</head><body><div class="container"><div class="panel">${body}${pageNav(currentPath)}</div></div></body></html>`;
}

function slugToTitle(slug) {
	return slug
		.replace(/-/g, ' ')
		.replace(/\b\w/g, c => c.toUpperCase());
}

function parseRange(rangeHeader, totalSize) {
	const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
	if (!match) return null;
	const start = match[1] ? parseInt(match[1], 10) : 0;
	const end = match[2] ? parseInt(match[2], 10) : totalSize - 1;
	return { start, end: Math.min(end, totalSize - 1) };
}

export default {
	async fetch(request, env) {
		const url = new URL(request.url);

		// Serve videos from R2 with Range support
		if (url.pathname.startsWith('/video/')) {
			const key = url.pathname.replace('/video/', '');
			const rangeHeader = request.headers.get('Range');

			// HEAD request or need size first
			const head = await env.BUCKET.head(key);
			if (!head) {
				return new Response('Not found', { status: 404 });
			}

			const totalSize = head.size;
			const headers = {
				'Content-Type': 'video/mp4',
				'Accept-Ranges': 'bytes',
				'Cache-Control': 'public, max-age=31536000, immutable',
			};

			if (rangeHeader) {
				const range = parseRange(rangeHeader, totalSize);
				if (!range) {
					return new Response('Invalid range', { status: 416 });
				}

				const object = await env.BUCKET.get(key, {
					range: { offset: range.start, length: range.end - range.start + 1 },
				});

				headers['Content-Range'] = `bytes ${range.start}-${range.end}/${totalSize}`;
				headers['Content-Length'] = String(range.end - range.start + 1);

				return new Response(object.body, { status: 206, headers });
			}

			// Full request
			const object = await env.BUCKET.get(key);
			headers['Content-Length'] = String(totalSize);
			return new Response(object.body, { headers });
		}

		if (url.pathname === '/privacy') {
			return new Response(
				htmlPage('CatVids — Privacy Policy', `
<h1>Privacy Policy<span class="accent-line"></span></h1>
<p class="subtitle">Last updated: April 5, 2026</p>
<h2>What We Collect</h2>
<p>CatVids does not collect any personal information. The site displays AI-generated cat comedy videos and does not require user accounts or data submission.</p>
<div class="divider">---</div>
<h2>Data Storage</h2>
<p>Generated videos are stored in Cloudflare R2 and served via this website.</p>
<div class="divider">---</div>
<h2>Contact</h2>
<p>For questions about this policy, contact the project owner directly.</p>
`, '/privacy'),
				{ headers: { 'Content-Type': 'text/html' } }
			);
		}

		if (url.pathname === '/terms') {
			return new Response(
				htmlPage('CatVids — Terms of Service', `
<h1>Terms of Service<span class="accent-line"></span></h1>
<p class="subtitle">Last updated: April 5, 2026</p>
<h2>About</h2>
<p><strong style="color:#FFFFFF">CatVids</strong> — a daily AI-generated funny cat comedy video gallery.</p>
<div class="divider">---</div>
<h2>Description</h2>
<p>CatVids generates one new AI-created funny cat comedy video per day. All videos are displayed in the gallery on this website.</p>
<div class="divider">---</div>
<h2>Liability</h2>
<p>CatVids is provided as-is. All videos are AI-generated and intended for entertainment purposes.</p>
<div class="divider">---</div>
<h2>Privacy</h2>
<p>See our <a href="/privacy">Privacy Policy</a> for details.</p>
`, '/terms'),
				{ headers: { 'Content-Type': 'text/html' } }
			);
		}

		// Home page — video gallery
		const listed = await env.BUCKET.list({ prefix: 'videos/' });
		const videos = listed.objects.sort((a, b) => b.key.localeCompare(a.key));

		let galleryHtml = '';
		if (videos.length === 0) {
			galleryHtml = '<div class="empty-state">No cat videos yet. The first one arrives tomorrow at 7:00 AM EST!</div>';
		} else {
			galleryHtml = '<div class="gallery">';
			for (const obj of videos) {
				const dateMatch = obj.key.match(/videos\/(\d{4}-\d{2}-\d{2})-(.+)\.mp4/);
				const dateLabel = dateMatch ? dateMatch[1] : '';
				const titleSlug = dateMatch ? dateMatch[2] : '';
				const title = slugToTitle(titleSlug);
				galleryHtml += `<div class="video-card"><video src="/video/${obj.key}" playsinline muted loop preload="metadata" onclick="if(this.paused){this.play()}else{if(this.muted){this.muted=false}else{this.pause()}}"></video><div class="caption"><strong>${title}</strong>${dateLabel}</div></div>`;
			}
			galleryHtml += '</div>';
		}

		return new Response(
			htmlPage('CatVids', `
<h1>CatVids<span class="accent-line"></span></h1>
<p class="subtitle">A new AI-generated funny cat comedy video, every day.</p>
${galleryHtml}
`, '/'),
			{ headers: { 'Content-Type': 'text/html' } }
		);
	},
};
