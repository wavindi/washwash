import React, { ReactNode, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { breakpoint, colors, font, shadow } from './theme';
import { PortalRole } from './types';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => { if (mounted) setReduced(value); });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { mounted = false; subscription.remove(); };
  }, []);
  return reduced;
}

export type NavItem<T extends string> = {
  key: T;
  label: string;
  icon: IconName;
};

export function AppText({ children, style, numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  return <Text numberOfLines={numberOfLines} style={[styles.text, style]}>{children}</Text>;
}

export function Heading({ children, size = 28, style, accessibilityRole }: { children: ReactNode; size?: number; style?: StyleProp<TextStyle>; accessibilityRole?: 'header' | 'text' }) {
  return <Text accessibilityRole={accessibilityRole} style={[styles.heading, { fontSize: size, lineHeight: size * 1.18 }, style]}>{children}</Text>;
}

export function Entrance({ children, delay = 0, distance = 14, style }: { children: ReactNode; delay?: number; distance?: number; style?: StyleProp<ViewStyle> }) {
  const reducedMotion = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: reducedMotion ? 0 : 420, delay: reducedMotion ? 0 : delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [delay, progress, reducedMotion]);
  return <Animated.View style={[style, { opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }] }]}>{children}</Animated.View>;
}

export function MotionPressable({ children, onPress, style, disabled, accessibilityLabel }: { children: ReactNode; onPress: () => void; style?: StyleProp<ViewStyle>; disabled?: boolean; accessibilityLabel?: string }) {
  const scale = useRef(new Animated.Value(1)).current;
  const spring = (toValue: number) => Animated.spring(scale, { toValue, damping: 18, stiffness: 280, mass: 0.55, useNativeDriver: true }).start();
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} disabled={disabled} onPress={onPress} onPressIn={() => spring(0.975)} onPressOut={() => spring(1)} onHoverIn={() => spring(1.012)} onHoverOut={() => spring(1)}><Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View></Pressable>;
}

export function AnimatedProgress({ value, color, delay = 120 }: { value: number; color: string; delay?: number }) {
  const reducedMotion = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(progress, { toValue: Math.max(0, Math.min(100, value)), duration: reducedMotion ? 0 : 850, delay: reducedMotion ? 0 : delay, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [delay, progress, reducedMotion, value]);
  return <View style={styles.animatedTrack}><Animated.View style={[styles.animatedFill, { backgroundColor: color, width: progress.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }]} /></View>;
}

export function AnimatedBar({ value, color = colors.cyan, delay = 0, style }: { value: number; color?: string; delay?: number; style?: StyleProp<ViewStyle> }) {
  const reducedMotion = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(progress, { toValue: Math.max(0, Math.min(100, value)), duration: reducedMotion ? 0 : 700, delay: reducedMotion ? 0 : delay, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [delay, progress, reducedMotion, value]);
  return <Animated.View style={[style, { backgroundColor: color, height: progress.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }]} />;
}

export function LiveIndicator({ label = 'En direct' }: { label?: string }) {
  const reducedMotion = useReducedMotion();
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reducedMotion) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse, reducedMotion]);
  return <View style={styles.liveIndicator}><View style={styles.liveDotWrap}><Animated.View style={[styles.liveHalo, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.1] }) }] }]} /><View style={styles.liveDot} /></View><Text style={styles.liveLabel}>{label}</Text></View>;
}

export function Toast({ message, onHide }: { message: string; onHide: () => void }) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.spring(progress, { toValue: 1, damping: 18, stiffness: 220, useNativeDriver: true }),
      Animated.delay(2200),
      Animated.timing(progress, { toValue: 0, duration: 220, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(({ finished }) => { if (finished) onHide(); });
  }, [onHide, progress]);
  return <Animated.View pointerEvents="none" style={[styles.toast, { opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-18, 0] }) }, { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] }]}><View style={styles.toastIcon}><Ionicons name="checkmark" size={17} color={colors.navy} /></View><Text style={styles.toastText}>{message}</Text></Animated.View>;
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const content = <View style={[styles.card, style]}>{children}</View>;
  return onPress ? <MotionPressable onPress={onPress}>{content}</MotionPressable> : content;
}

export function Button({
  label,
  onPress,
  icon,
  kind = 'primary',
  disabled,
  compact,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  kind?: 'primary' | 'accent' | 'outline' | 'danger' | 'ghost';
  disabled?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = {
    primary: { backgroundColor: colors.navy, borderColor: colors.navy, color: '#fff' },
    accent: { backgroundColor: colors.cyan, borderColor: colors.cyan, color: colors.navy },
    outline: { backgroundColor: colors.surface, borderColor: colors.border, color: colors.navy },
    danger: { backgroundColor: colors.dangerSoft, borderColor: '#FECACA', color: '#B91C1C' },
    ghost: { backgroundColor: 'transparent', borderColor: 'transparent', color: colors.navy },
  }[kind];
  return (
    <MotionPressable
      disabled={disabled}
      onPress={onPress}
      accessibilityLabel={label}
      style={[
        styles.button,
        compact && styles.buttonCompact,
        palette,
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={compact ? 17 : 19} color={palette.color} /> : null}
      <Text style={[styles.buttonLabel, { color: palette.color }]}>{label}</Text>
    </MotionPressable>
  );
}

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' }) {
  const palette = {
    success: { bg: colors.successSoft, text: '#047857' },
    warning: { bg: colors.warningSoft, text: '#B45309' },
    danger: { bg: colors.dangerSoft, text: '#B91C1C' },
    info: { bg: colors.infoSoft, text: '#08728A' },
    neutral: { bg: colors.surfaceAlt, text: colors.muted },
  }[tone];
  return <Text style={[styles.badge, { backgroundColor: palette.bg, color: palette.text }]}>{label}</Text>;
}

export function Metric({ label, value, detail, icon, tone = 'navy' }: { label: string; value: string; detail: string; icon: IconName; tone?: 'navy' | 'cyan' | 'green' | 'orange' }) {
  const accent = { navy: colors.navy, cyan: colors.aqua, green: colors.success, orange: colors.warning }[tone];
  return (
    <Card style={styles.metric}>
      <View style={[styles.metricIcon, { backgroundColor: `${accent}16` }]}><Ionicons name={icon} size={22} color={accent} /></View>
      <AppText style={styles.metricLabel}>{label}</AppText>
      <Heading size={25}>{value}</Heading>
      <AppText style={styles.metricDetail}>{detail}</AppText>
    </Card>
  );
}

export function SearchField({ value, onChangeText, placeholder = 'Rechercher' }: { value: string; onChangeText: (value: string) => void; placeholder?: string }) {
  return (
    <View style={styles.search}>
      <Ionicons name="search" size={19} color={colors.muted} />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#94A3B8" style={styles.searchInput} />
    </View>
  );
}

export function SectionTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Heading size={21}>{title}</Heading>
        {subtitle ? <AppText style={styles.muted}>{subtitle}</AppText> : null}
      </View>
      {action}
    </View>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body: string; action?: ReactNode }) {
  return (
    <Card style={styles.empty}>
      <View style={styles.emptyIcon}><Ionicons name={icon} size={28} color={colors.aqua} /></View>
      <Heading size={19}>{title}</Heading>
      <AppText style={[styles.muted, { textAlign: 'center', maxWidth: 420 }]}>{body}</AppText>
      {action}
    </Card>
  );
}

export function StationImage({ source, style, accessibilityLabel }: { source: string | ImageSourcePropType; style?: StyleProp<ViewStyle>; accessibilityLabel?: string }) {
  return <Image source={typeof source === 'string' ? { uri: source } : source} style={[styles.stationImage, style as object]} resizeMode="cover" accessible accessibilityLabel={accessibilityLabel} />;
}

export function PortalShell<T extends string>({
  role,
  title,
  subtitle,
  nav,
  active,
  onNavigate,
  onChangeRole,
  children,
  right,
  sessionAction = 'switch',
}: {
  role: PortalRole;
  title: string;
  subtitle: string;
  nav: NavItem<T>[];
  active: T;
  onNavigate: (key: T) => void;
  onChangeRole: () => void;
  children: ReactNode;
  right?: ReactNode;
  sessionAction?: 'switch' | 'logout';
}) {
  const { width } = useWindowDimensions();
  const desktop = width >= breakpoint.desktop;
  const tablet = width >= breakpoint.tablet;
  const roleMeta = {
    customer: { label: 'Espace client', icon: 'water-outline' as IconName },
    worker: { label: 'Poste opérateur', icon: 'construct-outline' as IconName },
    owner: { label: 'Centre partenaire', icon: 'business-outline' as IconName },
    super_admin: { label: 'Super administration', icon: 'shield-checkmark-outline' as IconName },
  }[role];

  const navigation = (
    <View style={desktop ? styles.sideNav : styles.bottomNav}>
      {desktop ? (
        <View style={styles.brandBlock}>
          <View style={styles.logo}><Ionicons name="water" size={22} color={colors.navy} /></View>
          <View><Heading size={22} style={{ color: '#fff' }}>WashNow</Heading><AppText style={styles.brandCaption}>Precision automotive</AppText></View>
        </View>
      ) : null}
      {nav.map((item) => {
        const selected = active === item.key;
        return (
          <Pressable accessibilityRole="button" accessibilityState={{ selected }} key={item.key} onPress={() => onNavigate(item.key)} style={({ pressed }) => [styles.navItem, desktop && styles.sideNavItem, selected && (desktop ? styles.sideNavSelected : styles.bottomNavSelected), pressed && { opacity: 0.75 }]}>
            <Ionicons name={selected ? (item.icon.replace('-outline', '') as IconName) : item.icon} size={21} color={selected ? (desktop ? colors.cyan : colors.navy) : (desktop ? '#9FB1C7' : colors.muted)} />
            <Text numberOfLines={1} style={[styles.navLabel, desktop && styles.sideNavLabel, selected && { color: desktop ? '#fff' : colors.navy }]}>{item.label}</Text>
          </Pressable>
        );
      })}
      {desktop ? (
        <Pressable onPress={onChangeRole} style={[styles.navItem, styles.sideNavItem, { marginTop: 'auto' }]}>
          <Ionicons name={sessionAction === 'logout' ? 'log-out-outline' : 'swap-horizontal-outline'} size={21} color="#9FB1C7" />
          <Text style={[styles.navLabel, styles.sideNavLabel]}>{sessionAction === 'logout' ? 'Se déconnecter' : 'Changer de portail'}</Text>
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <View style={styles.shell}>
      {desktop ? navigation : null}
      <View style={styles.main}>
        <View style={[styles.topbar, !tablet && styles.topbarMobile]}>
          <View style={{ flex: 1 }}>
            <View style={styles.roleRow}>
              <Ionicons name={roleMeta.icon} size={14} color={colors.aqua} />
              <AppText style={styles.roleLabel}>{roleMeta.label}</AppText>
            </View>
            <Heading size={tablet ? 27 : 22} accessibilityRole="header">{title}</Heading>
            <AppText style={styles.muted} numberOfLines={1}>{subtitle}</AppText>
          </View>
          {right}
          {!desktop ? <Pressable accessibilityRole="button" accessibilityLabel={sessionAction === 'logout' ? 'Se déconnecter' : 'Changer de portail'} onPress={onChangeRole} style={styles.profileButton}><Ionicons name={sessionAction === 'logout' ? 'log-out-outline' : 'swap-horizontal'} size={20} color={colors.navy} /></Pressable> : null}
        </View>
        <ScrollView key={active} contentContainerStyle={[styles.content, !desktop && styles.contentMobile]} showsVerticalScrollIndicator={false}>
          <Entrance key={active} distance={10}>{children}</Entrance>
        </ScrollView>
        {!desktop ? navigation : null}
      </View>
    </View>
  );
}

export function Grid({ children, min = 250 }: { children: ReactNode; min?: number }) {
  const { width } = useWindowDimensions();
  const columns = width >= 1280 ? 4 : width >= 820 ? 2 : 1;
  return <View style={styles.grid}>{React.Children.map(children, (child, index) => <Entrance delay={index * 55} style={{ width: columns === 1 ? '100%' : `${100 / columns}%`, minWidth: min, padding: 7 }}>{child}</Entrance>)}</View>;
}

const styles = StyleSheet.create({
  text: { color: colors.text, fontFamily: font.body, fontSize: 14, lineHeight: 21 },
  heading: { color: colors.text, fontFamily: font.heading, fontWeight: '800', letterSpacing: -0.35 },
  muted: { color: colors.muted, marginTop: 4 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 18, padding: 18, ...shadow },
  button: { minHeight: 48, borderWidth: 1, borderRadius: 13, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  buttonCompact: { minHeight: 38, borderRadius: 11, paddingHorizontal: 13 },
  buttonLabel: { fontFamily: font.body, fontSize: 14, fontWeight: '800' },
  badge: { alignSelf: 'flex-start', overflow: 'hidden', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5, fontSize: 11, lineHeight: 14, fontWeight: '800', letterSpacing: 0.25 },
  metric: { minHeight: 164 },
  metricIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  metricLabel: { color: colors.muted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  metricDetail: { color: colors.muted, fontSize: 12, marginTop: 7 },
  search: { minHeight: 48, flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 13, paddingHorizontal: 14 },
  searchInput: { flex: 1, color: colors.text, fontFamily: font.body, fontSize: 14 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 10, marginBottom: 10 },
  empty: { minHeight: 260, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyIcon: { width: 58, height: 58, borderRadius: 20, backgroundColor: colors.infoSoft, alignItems: 'center', justifyContent: 'center' },
  stationImage: { width: '100%', height: 148, borderRadius: 14, backgroundColor: colors.surfaceAlt },
  shell: { flex: 1, flexDirection: 'row', backgroundColor: colors.background },
  main: { flex: 1, minWidth: 0 },
  sideNav: { width: 250, padding: 18, paddingTop: 24, backgroundColor: colors.navy, gap: 7 },
  bottomNav: { height: 72, flexDirection: 'row', backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 1, paddingHorizontal: 4, paddingBottom: 6 },
  brandBlock: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 28, paddingHorizontal: 8 },
  logo: { width: 42, height: 42, backgroundColor: colors.cyan, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  brandCaption: { color: '#91A6BE', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.8 },
  navItem: { alignItems: 'center', justifyContent: 'center', gap: 4, flex: 1, borderRadius: 12 },
  sideNavItem: { flex: 0, minHeight: 50, flexDirection: 'row', justifyContent: 'flex-start', paddingHorizontal: 13, gap: 12 },
  sideNavSelected: { backgroundColor: '#143959' },
  bottomNavSelected: { backgroundColor: colors.surfaceAlt },
  navLabel: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  sideNavLabel: { color: '#9FB1C7', fontSize: 13 },
  topbar: { minHeight: 96, backgroundColor: colors.surface, borderBottomColor: colors.border, borderBottomWidth: 1, paddingHorizontal: 30, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  topbarMobile: { minHeight: 88, paddingHorizontal: 18, paddingVertical: 12 },
  roleRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 3 },
  roleLabel: { color: colors.aqua, fontSize: 10, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.8 },
  profileButton: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  content: { width: '100%', maxWidth: 1450, alignSelf: 'center', padding: 30, paddingBottom: 60, gap: 18 },
  contentMobile: { padding: 14, paddingBottom: 28 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -7 },
  animatedTrack: { height: 7, backgroundColor: colors.surfaceAlt, borderRadius: 99, overflow: 'hidden' },
  animatedFill: { height: '100%', borderRadius: 99 },
  liveIndicator: { minHeight: 28, flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 99, paddingHorizontal: 10, backgroundColor: colors.successSoft },
  liveDotWrap: { width: 8, height: 8, alignItems: 'center', justifyContent: 'center' },
  liveHalo: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.success },
  liveLabel: { color: '#047857', fontFamily: font.body, fontSize: 10, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.45 },
  toast: { position: 'absolute', zIndex: 100, top: 18, alignSelf: 'center', maxWidth: 440, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 16, backgroundColor: colors.navy, ...shadow },
  toastIcon: { width: 31, height: 31, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cyan },
  toastText: { flexShrink: 1, color: '#fff', fontFamily: font.body, fontSize: 13, fontWeight: '800' },
});
