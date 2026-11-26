import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

export const colors = {
  bg: '#0E1513', surface: '#141D1A', raised: '#1A2420',
  line: 'rgba(237,230,214,0.09)', lineStrong: 'rgba(237,230,214,0.18)',
  ivory: '#EDE6D6', muted: '#8E988F', faint: '#5E6A64',
  brass: '#C9A961', brassDeep: '#8F7642',
  felt: '#163328', feltEdge: '#24493B',
  face: '#FBF7EE', red: '#AE2F2A', black: '#1E1C1A', danger: '#D27A6E',
};
export const serif = Platform.select({ web: 'Georgia, "Times New Roman", serif', ios: 'Georgia', default: 'serif' });
// Card indices need lining figures; Georgia's old-style digits look wrong on a card face.
export const cardFont = Platform.select({ web: '"Times New Roman", Times, serif', ios: 'Times New Roman', default: 'serif' });
export const symbols = { Hearts: '♥', Diamonds: '♦', Clubs: '♣', Spades: '♠' };
export const suitInk = suit => (suit === 'Hearts' || suit === 'Diamonds' ? colors.red : colors.black);

export function Button({ label, onPress, variant = 'primary', disabled, small, style }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled}
    onPress={onPress} style={({ pressed }) => [s.button, small && s.buttonSmall, s['btn_' + variant],
      { opacity: disabled ? 0.35 : pressed ? 0.8 : 1 }, style]}>
    <Text style={[s.buttonText, small && { fontSize: 14 }, s['btnText_' + variant]]}>{label}</Text>
  </Pressable>;
}

export function Segmented({ options, value, onChange }) {
  return <View style={s.segment}>
    {options.map(([key, label]) => {
      const on = key === value;
      return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(key)}
        style={[s.segmentItem, on && s.segmentOn]}>
        <Text style={[s.segmentText, on && { color: colors.ivory }]}>{label}</Text>
      </Pressable>;
    })}
  </View>;
}

// Standard pip positions inside the card's centre panel: [x, y] from 0 to 1.
const PIPS = {
  2: [[.5, 0], [.5, 1]],
  3: [[.5, 0], [.5, .5], [.5, 1]],
  4: [[0, 0], [1, 0], [0, 1], [1, 1]],
  5: [[0, 0], [1, 0], [.5, .5], [0, 1], [1, 1]],
  6: [[0, 0], [1, 0], [0, .5], [1, .5], [0, 1], [1, 1]],
  7: [[0, 0], [1, 0], [.5, .25], [0, .5], [1, .5], [0, 1], [1, 1]],
  8: [[0, 0], [1, 0], [.5, .25], [0, .5], [1, .5], [.5, .75], [0, 1], [1, 1]],
  9: [[0, 0], [1, 0], [0, 1 / 3], [1, 1 / 3], [.5, .5], [0, 2 / 3], [1, 2 / 3], [0, 1], [1, 1]],
  10: [[0, 0], [1, 0], [.5, 1 / 6], [0, 1 / 3], [1, 1 / 3], [0, 2 / 3], [1, 2 / 3], [.5, 5 / 6], [0, 1], [1, 1]],
};
const SIZES = { sm: [28, 40], md: [58, 84], lg: [88, 126] };

function Glyph({ children, size, color, style }) {
  return <Text allowFontScaling={false} style={[{ fontSize: size, lineHeight: size * 1.15, height: size * 1.15, width: size * 1.2,
    textAlign: 'center', color, includeFontPadding: false }, style]}>{children}</Text>;
}

function Face({ card, w, h }) {
  const ink = suitInk(card.suit);
  const pip = symbols[card.suit];
  const rankSize = w * 0.22;
  const index = <View style={{ alignItems: 'center', width: w * 0.2 }}>
    <Text allowFontScaling={false} style={{ fontFamily: cardFont, fontWeight: '700', color: ink, fontSize: rankSize,
      lineHeight: rankSize * 1.05, includeFontPadding: false, letterSpacing: card.rank === '10' ? -1 : 0 }}>{card.rank}</Text>
    <Glyph size={rankSize * 0.78} color={ink}>{pip}</Glyph>
  </View>;
  const area = { left: w * 0.26, top: h * 0.13, width: w * 0.48, height: h * 0.74 };
  let centre;
  if (PIPS[card.rank]) {
    const size = w * 0.2;
    centre = PIPS[card.rank].map(([x, y], k) => <Glyph key={k} size={size} color={ink} style={{ position: 'absolute',
      left: area.left + x * (area.width - size * 1.2), top: area.top + y * (area.height - size * 1.15),
      transform: y > 0.5 ? [{ rotate: '180deg' }] : undefined }}>{pip}</Glyph>);
  } else if (card.rank === 'A') {
    const size = w * (card.suit === 'Spades' ? 0.56 : 0.42);
    centre = <View style={[StyleSheet.absoluteFill, s.centre]}><Glyph size={size} color={ink}>{pip}</Glyph></View>;
  } else {
    centre = <View style={[s.centre, { position: 'absolute', left: w * 0.24, top: h * 0.17, width: w * 0.52, height: h * 0.66,
      borderWidth: StyleSheet.hairlineWidth * 2, borderColor: ink, opacity: 0.9, borderRadius: 3 }]}>
      <Text allowFontScaling={false} style={{ fontFamily: cardFont, fontSize: w * 0.36, color: ink, includeFontPadding: false }}>{card.rank}</Text>
      <Glyph size={w * 0.18} color={ink}>{pip}</Glyph>
    </View>;
  }
  return <>
    {centre}
    <View style={{ position: 'absolute', left: w * 0.03, top: h * 0.04 }}>{index}</View>
    <View style={{ position: 'absolute', right: w * 0.03, bottom: h * 0.04, transform: [{ rotate: '180deg' }] }}>{index}</View>
  </>;
}

export function Card({ card, size = 'md', onPress, disabled, playable, scale = 1 }) {
  const [bw, bh] = SIZES[size];
  const w = bw * scale, h = bh * scale;
  const name = card.rank + ' of ' + card.suit;
  const body = size === 'sm'
    ? <View style={s.centre}>
        <Text allowFontScaling={false} style={{ fontFamily: cardFont, fontWeight: '700', fontSize: 12, lineHeight: 13, color: suitInk(card.suit) }}>{card.rank}</Text>
        <Glyph size={11} color={suitInk(card.suit)}>{symbols[card.suit]}</Glyph>
      </View>
    : <Face card={card} w={w} h={h} />;
  const frame = [s.card, { width: w, height: h, borderRadius: Math.max(4, w * 0.09) },
    size === 'sm' && s.centre, playable && s.playable, disabled && s.unavailable];
  if (!onPress) return <View accessible accessibilityLabel={name} style={frame}>{body}</View>;
  return <Pressable accessibilityRole="button" accessibilityLabel={name + (disabled ? ', unavailable' : '')}
    accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [...frame, pressed && { transform: [{ translateY: -14 }] }]}>{body}</Pressable>;
}

export function CardBack({ size = 'md', count = 1, onPress, disabled }) {
  const [w, h] = SIZES[size];
  const one = <View style={[s.back, { width: w, height: h, borderRadius: w * 0.09 }]}>
    <View style={[s.backInner, { borderRadius: w * 0.06 }]}>
      <View style={{ width: w * 0.3, height: w * 0.3, borderWidth: 1, borderColor: colors.brass, transform: [{ rotate: '45deg' }],
        alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: w * 0.12, height: w * 0.12, backgroundColor: colors.brass, opacity: 0.8 }} />
      </View>
    </View>
  </View>;
  const stack = <View style={{ width: w + 4, height: h + 4 }}>
    {count > 1 && <View style={{ position: 'absolute', left: 4, top: 4, opacity: 0.6 }}>{one}</View>}
    {count > 10 && <View style={{ position: 'absolute', left: 2, top: 2, opacity: 0.8 }}>{one}</View>}
    {count > 0 ? one : <View style={[s.emptySlot, { width: w, height: h, borderRadius: w * 0.09 }]} />}
  </View>;
  if (!onPress) return stack;
  return <Pressable accessibilityRole="button" accessibilityLabel={'Draw pile, ' + count + ' cards'} disabled={disabled}
    onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>{stack}</Pressable>;
}

// A fresh key on the discard remounts just this view, replaying the card animation.
export function TableCard({ card }) {
  return <Animated.View entering={FadeInDown.duration(260)}><Card card={card} size="lg" /></Animated.View>;
}

export function Monogram({ name, active, size = 30 }) {
  const text = name === 'You' ? 'Y' : /^Bot \d$/.test(name) ? name.slice(-1) : name.trim().charAt(0).toUpperCase();
  return <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1,
    borderColor: active ? colors.brass : colors.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
    <Text style={{ fontFamily: serif, fontSize: size * 0.45, color: active ? colors.brass : colors.ivory }}>{text}</Text>
  </View>;
}

export function Tag({ label, tone = 'brass' }) {
  return <Text style={[s.tag, { color: tone === 'danger' ? colors.danger : tone === 'muted' ? colors.muted : colors.brass }]}>{label}</Text>;
}

export function ScoreBar({ score, limit }) {
  const pct = Math.min(1, score / limit);
  return <View style={s.barTrack}>
    <View style={[s.barFill, { width: pct * 100 + '%', backgroundColor: pct >= 1 ? colors.danger : colors.brass }]} />
  </View>;
}

export function Appear({ children, delay = 0, style }) {
  return <Animated.View entering={FadeIn.duration(320).delay(delay)} style={style}>{children}</Animated.View>;
}

export const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  page: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 36, gap: 18, width: '100%', maxWidth: 640, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  centre: { alignItems: 'center', justifyContent: 'center' },
  display: { fontFamily: serif, fontSize: 40, lineHeight: 46, color: colors.ivory, letterSpacing: -0.5 },
  title: { fontFamily: serif, fontSize: 26, lineHeight: 32, color: colors.ivory },
  name: { fontFamily: serif, fontSize: 17, color: colors.ivory },
  body: { fontSize: 15, lineHeight: 23, color: colors.ivory },
  muted: { fontSize: 14, lineHeight: 21, color: colors.muted },
  caps: { fontSize: 11, fontWeight: '600', letterSpacing: 2.2, color: colors.muted, textTransform: 'uppercase' },
  num: { fontWeight: '500', fontVariant: ['tabular-nums'], color: colors.ivory, letterSpacing: -0.3 },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.lineStrong },
  section: { gap: 12 },
  surface: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 18, gap: 14 },
  felt: { backgroundColor: colors.felt, borderRadius: 22, padding: 20, gap: 16, borderWidth: 1, borderColor: colors.feltEdge },
  button: { minHeight: 52, borderRadius: 12, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  buttonSmall: { minHeight: 36, paddingHorizontal: 12, borderRadius: 9 },
  buttonText: { fontSize: 15, fontWeight: '600', letterSpacing: 0.3 },
  btn_primary: { backgroundColor: colors.brass, borderColor: colors.brass }, btnText_primary: { color: '#17130B' },
  btn_secondary: { backgroundColor: 'transparent', borderColor: colors.lineStrong }, btnText_secondary: { color: colors.ivory },
  btn_ghost: { backgroundColor: 'transparent', borderColor: 'transparent' }, btnText_ghost: { color: colors.muted },
  segment: { flexDirection: 'row', borderWidth: 1, borderColor: colors.lineStrong, borderRadius: 12, padding: 3 },
  segmentItem: { flex: 1, minHeight: 42, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segmentOn: { backgroundColor: 'rgba(237,230,214,0.1)' },
  segmentText: { fontSize: 15, fontWeight: '500', color: colors.muted },
  card: { backgroundColor: colors.face, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.25)',
    shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  playable: { transform: [{ translateY: -8 }], borderWidth: 1.5, borderColor: colors.brass },
  unavailable: { opacity: 0.6 },
  back: { backgroundColor: '#5A1F24', padding: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 5, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  backInner: { flex: 1, borderWidth: 1, borderColor: 'rgba(201,169,97,0.55)', alignItems: 'center', justifyContent: 'center' },
  emptySlot: { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.lineStrong },
  tag: { fontSize: 10, fontWeight: '700', letterSpacing: 1.8, textTransform: 'uppercase' },
  barTrack: { height: 2, backgroundColor: colors.line, borderRadius: 1, overflow: 'hidden' },
  barFill: { height: 2 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.lineStrong },
});
