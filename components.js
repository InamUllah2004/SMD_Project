import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

export const colors = { ink: '#2C1931', paper: '#FAF4E8', plum: '#492940', gold: '#F9CA69',
  white: '#FFFCF5', red: '#AC303C', line: '#D9CCBF', muted: '#695966' };
export const symbols = { Hearts: '♥', Diamonds: '♦', Clubs: '♣', Spades: '♠' };

export function Button({ label, onPress, secondary, selected, disabled }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled, selected: !!selected }}
    disabled={disabled} onPress={onPress} style={({ pressed }) => [s.button,
      secondary && s.secondary, selected && s.selected, { opacity: disabled ? 0.45 : pressed ? 0.75 : 1 }]}>
    <Text style={[s.buttonText, secondary && !selected && { color: colors.ink }]}>{label}</Text>
  </Pressable>;
}

export function Card({ card, onPress, disabled, large }) {
  const ink = ['Hearts', 'Diamonds'].includes(card.suit) ? colors.red : colors.ink;
  const body = <>
    <Text style={[s.rank, { color: ink }]}>{card.rank}</Text>
    <Text style={[s.pip, { color: ink, fontSize: large ? 51 : 30 }]}>{symbols[card.suit]}</Text>
  </>;
  const frame = [s.card, large && s.large, disabled && s.disabled];
  if (!onPress) return <View accessible accessibilityLabel={card.rank + ' of ' + card.suit} style={frame}>{body}</View>;
  return <Pressable accessibilityRole="button" accessibilityLabel={card.rank + ' of ' + card.suit}
    accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [...frame, pressed && { opacity: 0.6 }]}>{body}</Pressable>;
}

// A fresh key on the discard remounts just this view, replaying the card animation.
export function TableCard({ card }) {
  return <Animated.View entering={FadeInDown.duration(240)}><Card card={card} large /></Animated.View>;
}

export const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  page: { flexGrow: 1, padding: 20, gap: 16, width: '100%', maxWidth: 710, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 },
  title: { fontSize: 42, fontWeight: '900', letterSpacing: -2, color: colors.ink },
  heading: { fontSize: 23, fontWeight: '800', color: colors.ink },
  body: { fontSize: 16, lineHeight: 23, color: colors.ink },
  label: { fontSize: 12, fontWeight: '800', letterSpacing: 1.1, color: colors.muted },
  felt: { padding: 23, borderRadius: 22, backgroundColor: colors.plum, gap: 14 },
  light: { color: colors.white }, gold: { color: colors.gold },
  panel: { padding: 16, borderWidth: 1, borderColor: colors.line, borderRadius: 14, gap: 12, backgroundColor: colors.white },
  button: { backgroundColor: colors.plum, borderWidth: 1, borderColor: colors.plum, borderRadius: 10,
    minHeight: 45, minWidth: 44, paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
  secondary: { backgroundColor: colors.white, borderColor: colors.line }, selected: { backgroundColor: colors.plum, borderColor: colors.plum },
  buttonText: { fontSize: 15, fontWeight: '700', color: colors.white },
  card: { width: 62, minHeight: 84, borderWidth: 1.5, borderColor: colors.plum, backgroundColor: colors.white,
    borderRadius: 9, paddingHorizontal: 7, paddingVertical: 4, justifyContent: 'space-between' },
  large: { width: 84, minHeight: 120, borderColor: colors.gold },
  disabled: { opacity: 0.44, borderColor: colors.line },
  rank: { fontWeight: '800', fontSize: 21 }, pip: { textAlign: 'right' },
  scoreLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingVertical: 7 },
});

