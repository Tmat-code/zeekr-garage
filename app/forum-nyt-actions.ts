'use server';

import { hentUlaest } from '@/lib/forum-ulaest-server';

// 8-12 (Torben): er der noget ulæst i forummet for den indloggede? Bruges til
// prikken på "Forum" i bund- og topmenuen. Samme regler som P102 (egne opslag
// og fjernet indhold tæller ikke). Logget ud / fejl = false.
export async function harForumNyt(): Promise<boolean> {
  const l = await hentUlaest();
  return !!l && l.length > 0;
}
