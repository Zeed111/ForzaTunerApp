import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { BookOpen, Stethoscope, ClipboardCheck, Bookmark, RotateCcw } from 'lucide-react-native';
import { UnitSystem } from '../../types/tuning';
import { THEME } from '../../theme';
import { t } from '../../i18n';

interface HeaderCommandBarProps {
  isWideScreen: boolean;
  units: UnitSystem;
  onToggleUnits: (system: UnitSystem) => void;
  onReset: () => void;
  onOpenGuide: () => void;
  onOpenDoctor: () => void;
  onOpenChecklist: () => void;
  onOpenGarage: () => void;
}

const CMD_HIT_SLOP = { top: 4, bottom: 4, left: 4, right: 4 } as const;

export const HeaderCommandBar: React.FC<HeaderCommandBarProps> = React.memo(function HeaderCommandBar({
  isWideScreen,
  units,
  onToggleUnits,
  onReset,
  onOpenGuide,
  onOpenDoctor,
  onOpenChecklist,
  onOpenGarage,
}) {
  const commandControls = (
    <View style={[styles.commandBar, isWideScreen && styles.commandBarWide]}>
      <View style={styles.settingsGroup}>
        <View style={styles.pillGroup}>
          <TouchableOpacity
            style={[styles.pillBtn, units === 'metric' && styles.pillActive]}
            onPress={() => onToggleUnits('metric')}
            accessibilityRole="button"
            accessibilityLabel={t('metric')}
            accessibilityState={{ selected: units === 'metric' }}
            hitSlop={CMD_HIT_SLOP}
          >
            <Text style={[styles.pillText, units === 'metric' && styles.pillTextActive]}>{t('metric')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.pillBtn, units === 'imperial' && styles.pillActive]}
            onPress={() => onToggleUnits('imperial')}
            accessibilityRole="button"
            accessibilityLabel={t('imperial')}
            accessibilityState={{ selected: units === 'imperial' }}
            hitSlop={CMD_HIT_SLOP}
          >
            <Text style={[styles.pillText, units === 'imperial' && styles.pillTextActive]}>{t('imperial')}</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={styles.cmdBtn}
          onPress={onReset}
          accessibilityRole="button"
          accessibilityLabel={t('reset')}
          hitSlop={CMD_HIT_SLOP}
        >
          <RotateCcw size={12} color={THEME.accentDanger} strokeWidth={2.4} />
          <Text style={styles.cmdBtnText}>{t('reset')}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.cmdBtn}
          onPress={onOpenGuide}
          accessibilityRole="button"
          accessibilityLabel={t('guide')}
          hitSlop={CMD_HIT_SLOP}
        >
          <BookOpen size={13} color={THEME.accentSteel} strokeWidth={2.3} />
          <Text style={styles.cmdBtnText}>{t('guide')}</Text>
        </TouchableOpacity>
        {isWideScreen ? (
          <>
            <TouchableOpacity
              style={styles.cmdBtn}
              onPress={onOpenDoctor}
              accessibilityRole="button"
              accessibilityLabel={t('doctor')}
              hitSlop={CMD_HIT_SLOP}
            >
              <Stethoscope size={13} color={THEME.accentAmber} strokeWidth={2.3} />
              <Text style={styles.cmdBtnText}>{t('doctor')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cmdBtn}
              onPress={onOpenChecklist}
              accessibilityRole="button"
              accessibilityLabel={t('checklist')}
              hitSlop={CMD_HIT_SLOP}
            >
              <ClipboardCheck size={13} color={THEME.accentSuccess} strokeWidth={2.3} />
              <Text style={styles.cmdBtnText}>{t('checklist')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cmdBtn}
              onPress={onOpenGarage}
              accessibilityRole="button"
              accessibilityLabel={t('garage')}
              hitSlop={CMD_HIT_SLOP}
            >
              <Bookmark size={13} color={THEME.accentBrand} strokeWidth={2.3} />
              <Text style={styles.cmdBtnText}>{t('garage')}</Text>
            </TouchableOpacity>
          </>
        ) : null}
      </View>
    </View>
  );

  if (isWideScreen) {
    return (
      <View style={styles.desktopHeaderBar}>
        <View style={styles.desktopBrandBlock}>
          <Text style={styles.title}>{t('forza')}<Text style={styles.titleAccent}>{t('proTuner')}</Text></Text>
          <Text style={styles.subtitle}>{t('subtitle')}</Text>
        </View>
        {commandControls}
      </View>
    );
  }

  return (
    <View>
      <View style={styles.header}>
        <Text style={styles.title}>{t('forza')}<Text style={styles.titleAccent}>{t('proTuner')}</Text></Text>
        <Text style={styles.subtitle}>{t('subtitle')}</Text>
      </View>
      {commandControls}
    </View>
  );
});

const styles = StyleSheet.create({
  desktopHeaderBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  desktopBrandBlock: {
    justifyContent: 'center',
  },
  header: { alignItems: 'center', marginBottom: 14, marginTop: 4 },
  title: { fontSize: 23, fontWeight: '900', color: THEME.textPrimary, letterSpacing: 1.2 },
  titleAccent: { color: THEME.accentBrand },
  subtitle: { fontSize: 11.5, color: THEME.textSecondary, marginTop: 3, letterSpacing: 0.3 },
  commandBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    flexWrap: 'wrap',
    gap: 8,
  },
  commandBarWide: {
    marginBottom: 0,
    justifyContent: 'flex-end',
  },
  settingsGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pillGroup: {
    flexDirection: 'row',
    backgroundColor: THEME.bgCard,
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  pillBtn: { paddingVertical: 6, paddingHorizontal: 13, borderRadius: 999 },
  pillActive: { backgroundColor: THEME.accentBrand },
  pillText: { color: THEME.textSecondary, fontSize: 11.5, fontWeight: '700' },
  pillTextActive: { color: '#ffffff' },
  actionRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', alignItems: 'center' },
  cmdBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingVertical: 8,
    paddingHorizontal: 13,
    backgroundColor: THEME.bgElevated,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  cmdBtnText: { color: THEME.textPrimary, fontSize: 11.5, fontWeight: '700' },
});
