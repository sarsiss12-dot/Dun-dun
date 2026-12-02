// Party reward experiment summary (Alpha.11 §8): per arm and party size, gold and XP per player per run,
// zero-income share, totals, AFK member share and root (role) split.
//   node tests/alpha11-rewards.mjs label=file.json ...  > markdown; JSON to ABYSS_TEST_OUTPUT
import { readFile, writeFile } from 'node:fs/promises'

const q = (values, p) => { if (!values.length) return null; const s = values.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + .5))] }
const rows = []
for (const arg of process.argv.slice(2)) {
  const [label, file] = arg.split('=')
  const data = JSON.parse(await readFile(file, 'utf8'))
  const afk = data.parameters.afk
  for (const size of [2, 3, 4]) {
    const runs = data.outcomes.filter(run => run.size === size && !run.result.startsWith('bot-'))
    if (!runs.length) continue
    // XP gained per run: difference of the cumulative XP along each chain member.
    const chain = new Map(), xpGain = new Map()
    for (const run of data.outcomes.filter(run => run.size === size)) for (const [i, p] of run.players.entries()) {
      const key = run.seed + ':' + i
      const before = chain.get(key) ?? 0
      chain.set(key, p.xp)
      if (!run.result.startsWith('bot-')) xpGain.set(run, [...(xpGain.get(run) ?? []), p.xp - before])
    }
    const gold = runs.flatMap(run => run.players.map(p => p.earned))
    const xp = runs.flatMap(run => xpGain.get(run) ?? [])
    const afkGold = afk ? runs.map(run => { const t = run.players.reduce((n, p) => n + p.earned, 0); return t ? run.players.at(-1).earned / t : 0 }) : []
    const afkXp = afk ? runs.map(run => { const g = xpGain.get(run) ?? []; const t = g.reduce((a, b) => a + b, 0); return t ? g.at(-1) / t : 0 }) : []
    const root = r => ({ gold: q(runs.flatMap(run => run.players.filter(p => p.root === r).map(p => p.earned)), .5),
      xp: q(runs.flatMap(run => run.players.flatMap((p, i) => p.root === r ? [(xpGain.get(run) ?? [])[i]] : []).filter(x => x !== undefined)), .5) })
    rows.push({ arm: label, rules: data.parameters.goldRule + '/' + (data.parameters.xpRule ?? 'last-hit'), afk: Boolean(afk), size, runs: runs.length,
      success: runs.filter(r => r.result === 'success').length,
      gold: { p10: q(gold, .1), median: q(gold, .5), p90: q(gold, .9), zero: +(gold.filter(x => x === 0).length / gold.length).toFixed(3), perRun: q(runs.map(r => r.players.reduce((n, p) => n + p.earned, 0)), .5) },
      xp: { p10: q(xp, .1), median: q(xp, .5), p90: q(xp, .9), zero: +(xp.filter(x => x === 0).length / Math.max(1, xp.length)).toFixed(3), perRun: q(runs.map(r => (xpGain.get(r) ?? []).reduce((a, b) => a + b, 0)), .5) },
      afkGoldShare: afk ? +(afkGold.reduce((a, b) => a + b, 0) / afkGold.length).toFixed(3) : null,
      afkXpShare: afk ? +(afkXp.reduce((a, b) => a + b, 0) / afkXp.length).toFixed(3) : null,
      roots: { farmer: root('farmer'), drifter: root('drifter'), student: root('student') } })
  }
}
const pct = x => x === null ? '–' : Math.round(x * 100) + '%'
console.log('| Kol | Kural altın/XP | Grup | Sefer | Başarı | Altın p10/med/p90 | Sıfır altın | Sefer altın | XP p10/med/p90 | Sıfır XP | Sefer XP | AFK altın/XP payı | Medyan altın/XP Çiftçi · Serseri · Öğrenci |')
console.log('| --- | --- | ---: | ---: | ---: | --- | ---: | ---: | --- | ---: | ---: | --- | --- |')
for (const r of rows) console.log('| ' + [r.arm, r.rules, r.size, r.runs, r.success, [r.gold.p10, r.gold.median, r.gold.p90].join(' / '), pct(r.gold.zero), r.gold.perRun,
  [r.xp.p10, r.xp.median, r.xp.p90].join(' / '), pct(r.xp.zero), r.xp.perRun, r.afk ? pct(r.afkGoldShare) + ' / ' + pct(r.afkXpShare) : '–',
  ['farmer', 'drifter', 'student'].map(k => (r.roots[k].gold ?? '–') + '/' + (r.roots[k].xp ?? '–')).join(' · ')].join(' | ') + ' |')
if (process.env.ABYSS_TEST_OUTPUT) await writeFile(process.env.ABYSS_TEST_OUTPUT, JSON.stringify(rows, null, 2) + '\n')
