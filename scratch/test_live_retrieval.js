async function testWiki() {
  const query = 'National Education Policy 2020';
  const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&utf8=&format=json`;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'ELARIS-Bot/2.0' } });
    const data = await res.json();
    console.log('Search results count:', data.query?.search?.length);
    if (data.query?.search?.length > 0) {
      console.log('Top result title:', data.query.search[0].title);
      console.log('Snippet:', data.query.search[0].snippet.replace(/<[^>]+>/g, ''));
    }
  } catch (e) {
    console.error('Wiki error:', e.message);
  }
}

testWiki();
