// Run in storytelling-nature with Node.js before npx wrangler deploy.
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const html = readFileSync('index.html', 'utf8');
const files = ['favicon.png','logo.webp','pesisir-type.css',...new Set(html.match(/foto\/[a-zA-Z0-9_-]+\.webp/g))];
if (!html.includes('pesisir-type.css') || files.length < 14) throw Error('Check Kimonik assets');
mkdirSync('dist/foto', {recursive:true});
for (const file of files) copyFileSync(file,'dist/'+file);
writeFileSync('dist/index.html',html.replace('<meta name="robots" content="noindex,nofollow">','<link rel="canonical" href="https://kimonik.id/">'));
writeFileSync('dist/robots.txt','User-agent: *\nAllow: /\nSitemap: https://kimonik.id/sitemap.xml\n');
writeFileSync('dist/sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://kimonik.id/</loc></url></urlset>');
const allowed = new Set([...files,'index.html','robots.txt','sitemap.xml','foto']);
for (const f of readdirSync('dist',{recursive:true})) if(!allowed.has(f)) throw Error('Unexpected publish file: '+f);
writeFileSync('wrangler.jsonc',JSON.stringify({name:'kimonik-id',compatibility_date:'2026-01-01',assets:{directory:'./dist'}},null,2));
