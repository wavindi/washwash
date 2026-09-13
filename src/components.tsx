import React, { ReactNode } from 'react';
import {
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

export type NavItem<T extends string> = {
  key: T;
  label: string;
  icon: IconName;
};

export function AppText({ children, style, numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  return <Text numberOfLines={numberOfLines} style={[styles.text, style]}>{children}</Text>;
}

export function Heading({ children, size = 28, style }: { children: ReactNode; size?: number; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.heading, { fontSize: size, lineHeight: size * 1.18 }, style]}>{children}</Text>;
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const content = <View style={[styles.card, style]}>{children}</View>;
  return onPress ? <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.88 : 1 }]}>{content}</Pressable> : content;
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
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        palette,
        pressed && !disabled && { transform: [{ scale: 0.985 }], opacity: 0.9 },
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={compact ? 17 : 19} color={palette.color} /> : null}
      <Text style={[styles.buttonLabel, { color: palette.color }]}>{label}</Text>
    </Pressable>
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

export function StationImage({ source, style }: { source: string | ImageSourcePropType; style?: StyleProp<ViewStyle> }) {
  return <Image source={typeof source === 'string' ? { uri: source } : source} style={[styles.stationImage, style as object]} resizeMode="cover" />;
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
}) {
  const { width } = useWindowDimensions();
  const desktop = width >= breakpoint.desktop;
  const tablet = width >= breakpoint.tablet;
  const roleMeta = {
    customer: { label: 'Espace client', icon: 'water-outline' as IconName },
    business: { label: 'Centre partenaire', icon: 'construct-outline' as IconName },
    admin: { label: 'Administration', icon: 'shield-checkmark-outline' as IconName },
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
          <Pressable key={item.key} onPress={() => onNavigate(item.key)} style={({ pressed }) => [styles.navItem, desktop && styles.sideNavItem, selected && (desktop ? styles.sideNavSelected : styles.bottomNavSelected), pressed && { opacity: 0.75 }]}>
            <Ionicons name={selected ? (item.icon.replace('-outline', '') as IconName) : item.icon} size={21} color={selected ? (desktop ? colors.cyan : colors.navy) : (desktop ? '#9FB1C7' : colors.muted)} />
            <Text numberOfLines={1} style={[styles.navLabel, desktop && styles.sideNavLabel, selected && { color: desktop ? '#fff' : colors.navy }]}>{item.label}</Text>
          </Pressable>
        );
      })}
      {desktop ? (
        <Pressable onPress={onChangeRole} style={[styles.navItem, styles.sideNavItem, { marginTop: 'auto' }]}>
          <Ionicons name="swap-horizontal-outline" size={21} color="#9FB1C7" />
          <Text style={[styles.navLabel, styles.sideNavLabel]}>Changer de portail</Text>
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
            <Heading size={tablet ? 27 : 22}>{title}</Heading>
            <AppText style={styles.muted} numberOfLines={1}>{subtitle}</AppText>
          </View>
          {right}
          {!desktop ? <Pressable onPress={onChangeRole} style={styles.profileButton}><Ionicons name="swap-horizontal" size={20} color={colors.navy} /></Pressable> : null}
        </View>
        <ScrollView contentContainerStyle={[styles.content, !desktop && styles.contentMobile]} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
        {!desktop ? navigation : null}
      </View>
    </View>
  );
}

export function Grid({ children, min = 250 }: { children: ReactNode; min?: number }) {
  const { width } = useWindowDimensions();
  const columns = width >= 1280 ? 4 : width >= 820 ? 2 : 1;
  return <View style={styles.grid}>{React.Children.map(children, (child) => <View style={{ width: columns === 1 ? '100%' : `${100 / columns}%`, minWidth: min, padding: 7 }}>{child}</View>)}</View>;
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
});
