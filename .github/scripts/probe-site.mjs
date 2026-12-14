// กล้องที่ใกล้สะพานพระราม 7 ที่สุด: จากรายชื่อกล้องของแอปบนเว็บจริง และรายชื่อกล้องสาธารณะที่แอปยังไม่ได้ใช้
const R7 = { lat: 13.8113, lng: 100.5128 };
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
const km = (a, b) => {
  const r = (x) => (x * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};
const get = async (url, init = {}) => {
  const r = await fetch(url, { ...init, headers: { 'user-agent': UA, ...(init.headers ?? {}) }, signal: AbortSignal.timeout(60000) });
  return { status: r.status, text: await r.text() };
};
const show = (label, rows) => {
  console.log(`\n== ${label} (${rows.length})`);
  for (const r of rows.sort((a, b) => a.d - b.d).slice(0, 15)) console.log(`${r.d.toFixed(2).padStart(6)} km  ${r.id}  ${r.name}  ${r.extra ?? ''}`);
};

const app = JSON.parse((await get('https://dataanalytic.precare.workers.dev/api/cameras')).text).data;
show('app cameras', app.map((c) => ({ id: c.id, name: c.name, d: km(R7, c.location), extra: [c.hlsUrl || c.hlsSessionUrl ? 'video' : c.imageUrl ? 'image' : c.embedUrl ? 'page' : 'no-media', c.owner].join(' · ') })));

const longdo = JSON.parse((await get('https://traffic.longdo.com/camera.json')).text).item ?? [];
show('longdo (all provinces)', longdo.map((c) => ({ id: c.camid, name: c.title, d: km(R7, { lat: Number(c.latitude), lng: Number(c.longitude) }) })).filter((r) => Number.isFinite(r.d)));

for (const u of ['http://www.bmatraffic.com/', 'https://www.bmatraffic.com/', 'https://cpudapp.bangkok.go.th/bmatraffic/']) {
  try {
    const r = await get(u);
    console.log('\n', u, '->', r.status, r.text.length, /challenge|cf-chl|turnstile/i.test(r.text) ? 'CLOUDFLARE CHALLENGE' : '', (r.text.match(/<title>[^<]*<\/title>/i) ?? [''])[0]);
    const locs = r.text.match(/1[34]\.\d{4,}\s*,\s*100\.\d{4,}/g) ?? [];
    if (locs.length) {
      const pts = locs.map((s) => s.split(',').map(Number)).map(([lat, lng]) => ({ lat, lng }));
      const near = pts.map((p, i) => ({ id: i, name: `${p.lat},${p.lng}`, d: km(R7, p) }));
      show(`coords in ${u}`, near);
      const i = r.text.indexOf(locs[pts.findIndex((p) => km(R7, p) === Math.min(...pts.map((q) => km(R7, q))))]);
      console.log('AROUND NEAREST', r.text.slice(Math.max(0, i - 300), i + 300).replace(/\s+/g, ' '));
    }
  } catch (e) {
    console.log('\n', u, '-> ERROR', String(e?.cause?.code ?? e?.name ?? e));
  }
}
