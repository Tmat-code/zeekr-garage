'use client';

// P101: indlæser lib/hjem-boks-lager.ts på ALLE sider (fra layoutet), så
// Chromes beforeinstallprompt fanges, uanset hvor man lander. Tegner intet.
import '@/lib/hjem-boks-lager';

export default function InstallerLytter() {
  return null;
}
