// Pocket Guard visual language: a printed safety slip. Warm paper, black ink,
// three verdict inks. No gradients, no glow.
export const colors = {
  paper: '#F4F1EA',
  card: '#FFFDF8',
  ink: '#1B1B18',
  inkSoft: '#5C5A52',
  rule: '#D9D3C4',
  safe: '#1F7A4D',
  safeBg: '#E3F1E8',
  caution: '#A15C07',
  cautionBg: '#FBEFD9',
  danger: '#B42318',
  dangerBg: '#FBE4E1',
  unknown: '#6B6A63',
  unknownBg: '#ECEAE3',
}

export const mono = 'monospace'

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 }

export type Level = 'safe' | 'caution' | 'danger' | 'unknown'

export function levelInk(level: Level) {
  return { safe: colors.safe, caution: colors.caution, danger: colors.danger, unknown: colors.unknown }[level]
}

export function levelBg(level: Level) {
  return { safe: colors.safeBg, caution: colors.cautionBg, danger: colors.dangerBg, unknown: colors.unknownBg }[level]
}
