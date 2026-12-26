import type { Alert } from './alerts'
import { temp, crateName, duration, pct } from './format'
import type { CrateKpis } from './kpi'
import type { CrateId, LogEvent, Settings } from './types'

export interface Advice { id: string; crate: CrateId; priority: 1 | 2 | 3 | 4; action: string; why: string; data: string }

/** Règles simples et lisibles : chaque conseil cite la donnée qui l'a déclenché. */
export function advise(crate: CrateId, k: CrateKpis, alerts: Alert[], events: LogEvent[], now: number, s: Settings): Advice[] {
  const out: Advice[] = []
  const add = (priority: Advice['priority'], id: string, action: string, why: string, data: string) => out.push({ id: `${crate}-${id}`, crate, priority, action, why, data })
  if (k.current === null) return out
  const cold = crate === 'A' ? 'l’état des plaques eutectiques' : 'la quantité de glace'
  const active = (t: Alert['type']) => alerts.some((a) => a.crate === crate && a.type === t && a.end === null)

  if (!k.online) add(1, 'offline', 'Examiner la connexion et l’alimentation du boîtier', 'Aucune mesure récente : l’état actuel de la caisse est inconnu.', `Dernière mesure il y a ${duration((k.ageS ?? 0) * 1000)}`)
  else if (k.state === 'critical') add(1, 'critical', 'Contrôler le lot en priorité', 'La température dépasse le seuil critique.', `${temp(k.current)} pour un seuil de ${temp(s.critical)}`)
  if (k.online && (k.state === 'watch' || k.state === 'critical')) add(k.state === 'critical' ? 1 : 2, 'cold', `Vérifier ${cold}`, 'La caisse est au-dessus de la plage cible.', `${temp(k.current)} pour un maximum de ${temp(s.max)}`)
  if (k.online && k.state === 'low') add(2, 'low', 'Contrôler la position de la sonde', 'Une valeur sous zéro peut venir d’un contact avec la source de froid.', temp(k.current))
  const opening = events.filter((e) => e.type === 'opening' && e.crates.includes(crate) && now - e.t < 45 * 60_000).at(-1)
  if (opening && k.online && k.state !== 'ok') add(2, 'opening', 'Vérifier que la caisse est bien refermée', 'Une ouverture a été notée récemment. Elle n’est pas forcément la cause de la hausse.', `Ouverture il y a ${duration(now - opening.t)}`)
  if (k.online && k.state === 'ok' && k.rate !== null && k.rate > 0.4) add(3, 'rate', `Surveiller et vérifier ${cold}`, 'La caisse est dans la plage mais se réchauffe.', `${temp(k.rate, true)} par heure`)
  if (active('prolonged')) add(1, 'prolonged', 'Isoler le lot et examiner les conditions de transport', 'La caisse est hors plage depuis longtemps.', `Hors plage pendant ${duration(k.outMs)}`)
  if (k.online && (k.availability ?? 100) < 95) add(3, 'gaps', 'Examiner les interruptions de connexion', 'Une partie du trajet n’a pas été mesurée.', `Données reçues : ${pct(k.availability)}`)
  if (!out.length) add(4, 'keep', 'Maintenir les conditions actuelles', `La ${crateName(crate).toLowerCase()} est dans la plage cible.`, temp(k.current))
  return out.sort((a, b) => a.priority - b.priority)
}
