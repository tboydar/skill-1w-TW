// skill-1w-TW static site builder (Bun).
// Reads index/roots.json and skills/*/SKILL.md, emits dist/index.html and
// dist/search-index.json. Vectors are a deterministic hashed character
// n-gram embedding (256-dim, int8 quantized): no model download, fully
// reproducible from the repo. Swap embed() for a real embedding model
// later; the index format (items + int8 vectors) stays the same.
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const DIM = 256;

export function embed(text: string): number[] {
  const v = new Float64Array(DIM);
  const t = text.toLowerCase().replace(/\s+/g, " ");
  const grams: string[] = [];
  for (let n = 2; n <= 3; n++)
    for (let i = 0; i + n <= t.length; i++) grams.push(t.slice(i, i + n));
  for (const w of t.split(/[^a-z0-9\u4e00-\u9fff]+/)) if (w) grams.push(w);
  for (const g of grams) {
    let h = 2166136261;
    for (let i = 0; i < g.length; i++) { h ^= g.charCodeAt(i); h = Math.imul(h, 16777619); }
    v[(h >>> 0) % DIM] += (h & 0x100) ? 1 : -1;
  }
  const norm = Math.hypot(...v) || 1;
  return Array.from(v, (x) => Math.round((x / norm) * 127));
}

type Item = { id: string; kind: string; title: string; desc: string; license: string; url: string; tags: string[] };

const items: Item[] = [];
for (const dir of readdirSync(join(root, "skills")).sort()) {
  const md = readFileSync(join(root, "skills", dir, "SKILL.md"), "utf8");
  const name = md.match(/^name:\s*(.+)$/m)?.[1] ?? dir;
  const desc = md.match(/^description:\s*(.+)$/m)?.[1] ?? "";
  items.push({ id: `skill:${dir}`, kind: "精選技能", title: name, desc, license: "MIT", url: `https://github.com/tboydar/skill-1w-TW/tree/main/skills/${dir}`, tags: ["zh-TW", "台灣"] });
}
const index = JSON.parse(readFileSync(join(root, "index", "roots.json"), "utf8"));
for (const r of index.roots)
  items.push({ id: `root:${r.repo}`, kind: "授權根基", title: r.repo, desc: r.role ?? "", license: r.license, url: `https://github.com/${r.repo}`, tags: [r.use ?? ""] });
for (const r of index.index_only_no_license)
  items.push({ id: `index-only:${r.repo}`, kind: "僅索引", title: r.repo, desc: r.note ?? "", license: "未宣告", url: `https://github.com/${r.repo}`, tags: ["index-only"] });

const payload = { generated_at: new Date().toISOString(), dim: DIM, embedding: "hashed-char-ngram-int8", items, vectors: items.map((i) => embed(`${i.title} ${i.desc} ${i.tags.join(" ")}`)) };
const html = `<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>skill-1w-TW 台灣 Agent Skills 索引</title>
<style>
body{font-family:system-ui,"Noto Sans TC",sans-serif;margin:0;background:#faf7f0;color:#222}
main{max-width:860px;margin:0 auto;padding:32px 20px}
h1{font-size:28px;margin:0 0 8px}.sub{color:#555;margin-bottom:20px}
input{width:100%;padding:14px;font-size:17px;border:2px solid #222;border-radius:10px;box-sizing:border-box}
.card{background:#fff;border:1px solid #ddd;border-radius:10px;padding:16px;margin:12px 0}
.kind{font-size:12px;background:#222;color:#fff;border-radius:4px;padding:2px 8px}
.lic{font-size:12px;color:#666;margin-left:8px}.score{float:right;color:#888;font-size:13px}
a{color:#0b5cad;text-decoration:none;font-weight:600} p{margin:8px 0 0;color:#444}
</style></head><body><main>
<h1>skill-1w-TW</h1>
<div class="sub">台灣在地化 Agent Skills：索引一萬筆有授權依據的指標，精選百級可信任、可驗收的技能。語意搜尋在瀏覽器端跑靜態向量，零伺服器。</div>
<input id="q" type="search" placeholder="搜尋技能，例如：深度學習筆記、購物查證、授權根基" aria-label="搜尋技能" autocomplete="off" autofocus>
<div id="list" aria-live="polite"></div>
<script>
const DIM=${DIM};
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function safeUrl(u){try{const p=new URL(u);return p.protocol==="https:"||p.protocol==="http:"?p.href:"#";}catch{return "#";}}
function embed(text){const v=new Float64Array(DIM);const t=text.toLowerCase().replace(/\\s+/g," ");const grams=[];
for(let n=2;n<=3;n++)for(let i=0;i+n<=t.length;i++)grams.push(t.slice(i,i+n));
for(const w of t.split(/[^a-z0-9\\u4e00-\\u9fff]+/))if(w)grams.push(w);
for(const g of grams){let h=2166136261;for(let i=0;i<g.length;i++){h^=g.charCodeAt(i);h=Math.imul(h,16777619);}
v[(h>>>0)%DIM]+=(h&0x100)?1:-1;}
const norm=Math.hypot(...v)||1;return Array.from(v,x=>x/norm);}
let data=null;
fetch("search-index.json").then(r=>r.json()).then(d=>{data=d;render("");});
function render(q){
  let rows=data.items.map((it,i)=>({it,score:0}));
  if(q.trim()){const qv=embed(q);rows=data.items.map((it,i)=>({it,score:data.vectors[i].reduce((s,x,j)=>s+(x/127)*qv[j],0)}))
    .sort((a,b)=>b.score-a.score);}
  document.getElementById("list").innerHTML=rows.map(({it,score})=>
    '<div class="card"><span class="kind">'+esc(it.kind)+'</span><span class="lic">'+esc(it.license)+'</span>'+
    (q.trim()?'<span class="score">'+esc(score.toFixed(3))+'</span>':'')+
    '<div style="margin-top:8px"><a href="'+esc(safeUrl(it.url))+'">'+esc(it.title)+'</a></div><p>'+esc(it.desc)+'</p></div>').join("");
}
document.getElementById("q").addEventListener("input",e=>data&&render(e.target.value));
</script></main></body></html>`;
mkdirSync(join(import.meta.dir, "dist"), { recursive: true });
writeFileSync(join(import.meta.dir, "dist", "search-index.json"), JSON.stringify(payload));
writeFileSync(join(import.meta.dir, "dist", "index.html"), html);
console.log(`built ${items.length} items, dim ${DIM}`);

