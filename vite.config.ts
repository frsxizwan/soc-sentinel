import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type HtmlTagDescriptor } from 'vite';

/** Set these when the build goes on a website, so a shared link gets a title and a picture. */
const { VITE_PAGE_URL: page, VITE_SHARE_IMAGE: image } = process.env;
const og = (property: string, content: string): HtmlTagDescriptor => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' });
const share: HtmlTagDescriptor[] = page
  ? [
      { tag: 'link', attrs: { rel: 'canonical', href: page }, injectTo: 'head' },
      og('og:url', page),
      og('og:type', 'website'),
      og('og:title', 'SOC Sentinel: somebody broke in today. Can you see who?'),
      og('og:description', 'A log analyzer by Faris Izwan, on one made-up day. Find the break-in, change a rule or add your own attack.'),
      ...(image ? [og('og:image', image), { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' }, injectTo: 'head' as const }] : []),
    ]
  : [];

export default defineConfig({
  plugins: [react(), tailwindcss(), { name: 'share-tags', transformIndexHtml: () => share }],
  resolve: { alias: { '@': path.resolve(__dirname, '.') } },
});
