async function testDDGHtml() {
  const query = 'UGC 2026 guidelines education India';
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: `q=${encodeURIComponent(query)}`
    });
    console.log('Status:', res.status);
    if (res.ok) {
      const html = await res.text();
      console.log('HTML length:', html.length);
      // Extract links & snippets
      const results = [];
      const regex = /<a class="result__snippet[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gs;
      const titleRegex = /<a class="result__url"[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gs;
      // Also look for result__snippet divs
      const snippetMatches = [...html.matchAll(/<a class="result__snippet"[^>]*>(.*?)<\/a>/g)];
      console.log('Snippet matches:', snippetMatches.length);
      if (snippetMatches.length > 0) {
        console.log('Sample snippet:', snippetMatches[0][1].replace(/<[^>]+>/g, '').trim());
      }
    }
  } catch (e) {
    console.error('DDG error:', e.message);
  }
}

testDDGHtml();
