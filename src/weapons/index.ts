import { axe } from './axe';
import { bow } from './bow';
import { shield } from './shield';
import { spear } from './spear';
import { torches } from './torches';
import type { Weapon } from './mesh';

export const weapons: Weapon[] = [spear, axe, torches, shield, bow];
const storageKey = 'last-weapon';

/** Picks a random weapon, never the one from the previous visit. `?weapon=axe` asks for one by name. */
export function chooseWeapon(): Weapon {
  const requested = new URLSearchParams(location.search).get('weapon');
  let previous: string | null = null;
  try { previous = localStorage.getItem(storageKey); } catch { /* Storage can be blocked. */ }
  const others = weapons.filter(weapon => weapon.id !== previous);
  const chosen = weapons.find(weapon => weapon.id === requested) ?? others[Math.floor(Math.random() * others.length)];
  try { localStorage.setItem(storageKey, chosen.id); } catch { /* The next pick may then repeat. */ }
  return chosen;
}
