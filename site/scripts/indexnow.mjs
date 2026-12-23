// Ping IndexNow (Bing, Yandex, others) with every URL in the live sitemap.
// Run after a production deploy: node scripts/indexnow.mjs
const HOST = 'morrowcache.vercel.app'
const KEY = 'ae24e04207b20fc4a942a67cc57cd6da'
const xml = await (await fetch(`https://${HOST}/sitemap.xml`)).text()
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
})
console.log(`IndexNow ${res.status} for ${urlList.length} URLs`)
