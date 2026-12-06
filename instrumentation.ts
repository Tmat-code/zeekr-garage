// P93c: køres én gang, når Next-serveren starter. Starter push-afsenderen
// (klokke -> push) - kun i Node-delen af serveren og aldrig under build.
// NB: importen skal stå INDE i if'en med NEXT_RUNTIME, så den ikke kommer med
// i edge-delen (middleware), hvor web-push ikke kan køre.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    if (process.env.NEXT_PHASE !== 'phase-production-build') {
      const { startPushKoe } = await import('./lib/push-koe');
      startPushKoe();
    }
  }
}
