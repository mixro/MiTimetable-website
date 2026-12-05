import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Social previews need absolute links. Set VITE_SITE_URL (for example in .env)
// to the address the site is served from; without it the links stay relative.
function siteUrl(url: string): Plugin {
  const base = url ? url.replace(/\/?$/, '/') : './'
  return { name: 'site-url', transformIndexHtml: (html) => html.replaceAll('%SITE%', base) }
}

// Relative base so the build works on any static host (GitHub Pages, Netlify, a sub-folder).
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), siteUrl(loadEnv(mode, '.', '').VITE_SITE_URL ?? '')],
}))
