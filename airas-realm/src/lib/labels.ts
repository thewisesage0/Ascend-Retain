import type { RelationKind, VaultKind } from './types';
export const RELATION_LABEL: Record<RelationKind, string> = { parent: 'Parent of', partner: 'Partner', sibling: 'Sibling', friend: 'Friend', ally: 'Ally', rival: 'Rival', enemy: 'Enemy', mentor: 'Mentor of', other: 'Connected to' };
/** The same tie read from the other side. */
export const RELATION_BACK: Record<RelationKind, string> = { parent: 'Child of', partner: 'Partner', sibling: 'Sibling', friend: 'Friend', ally: 'Ally', rival: 'Rival', enemy: 'Enemy', mentor: 'Student of', other: 'Connected to' };
export const VAULT_LABEL: Record<VaultKind, string> = { bonus_chapter: 'Bonus chapter', deleted_scene: 'Deleted scene', short_story: 'Short story', early_release: 'Early release' };
export const LORE_LABEL: Record<string, string> = { history: 'History', magic: 'Magic', places: 'Places', culture: 'Culture', politics: 'Politics', timeline: 'Timeline', other: 'Other' };
export const PIN_LABEL: Record<string, string> = { place: 'Place', event: 'Event', character: 'Character', battle: 'Battle', secret: 'Secret' };
