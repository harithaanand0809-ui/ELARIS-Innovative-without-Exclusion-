const {
  getCurrentDateContext,
  retrieveAuthoritativeContext,
  searchLiveKnowledge,
  buildPortalSystemInstruction,
  getCachedResponse,
  setCachedResponse
} = require('../backend/utils/currentInfoRetrieval');

async function testRAGSynthesis(query, portal = 'returning_learner') {
  const temporal = getCurrentDateContext();
  const authContext = retrieveAuthoritativeContext(query);
  const live = await searchLiveKnowledge(query);

  let combinedFacts = [];
  if (authContext.contextText) {
    combinedFacts.push(authContext.contextText);
  }
  if (live) {
    combinedFacts.push(`[LIVE ENCYCLOPEDIC REFERENCE]\nTitle: ${live.title}\nSource: ${live.sourceUrl}\nSnippet: ${live.snippet}`);
  }

  const sysInstruction = buildPortalSystemInstruction(portal, { name: 'Anand Sundar' }, combinedFacts.join('\n\n'), temporal);
  console.log('System Instruction Length:', sysInstruction.length);
  console.log('Retrieved Citations Count:', authContext.citations.length);
  return { sysInstruction, authContext, temporal };
}

testRAGSynthesis('What are the latest 2026 guidelines for adult returning learners under UGC and NEP?').then(res => {
  console.log('Test completed successfully.');
});
