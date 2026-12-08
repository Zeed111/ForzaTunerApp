import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { VehicleInputs } from '../../types/tuning';
import { CollapsibleCard } from '../ui/CollapsibleCard';
import { NumericInput } from '../ui/NumericInput';
import { THEME } from '../../theme';
import { t } from '../../i18n';

interface AeroLimitsCardProps {
  inputs: VehicleInputs;
  onUpdateInputs?: (updater: (prev: VehicleInputs) => VehicleInputs) => void;
  onUpdateNumeric: (key: keyof VehicleInputs, val: number) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const AeroLimitsCardBase: React.FC<AeroLimitsCardProps> = ({
  inputs,
  onUpdateInputs,
  onUpdateNumeric,
  collapsed,
  onToggleCollapse,
}) => {
  const { width } = useWindowDimensions();
  const stackAxes = width < 600;
  const isImp = inputs.units === 'imperial';

  const hasFrontAeroError = inputs.aeroFrontMin > inputs.aeroFrontMax;
  const hasRearAeroError = inputs.aeroRearMin > inputs.aeroRearMax;
  const hasAnyAeroError = hasFrontAeroError || hasRearAeroError;

  const handleSwapInvertedAero = () => {
    if (onUpdateInputs) {
      onUpdateInputs(p => ({
        ...p,
        ...(p.aeroFrontMin > p.aeroFrontMax
          ? { aeroFrontMin: p.aeroFrontMax, aeroFrontMax: p.aeroFrontMin }
          : {}),
        ...(p.aeroRearMin > p.aeroRearMax
          ? { aeroRearMin: p.aeroRearMax, aeroRearMax: p.aeroRearMin }
          : {}),
      }));
    } else {
      if (inputs.aeroFrontMin > inputs.aeroFrontMax) {
        const oldMin = inputs.aeroFrontMin;
        const oldMax = inputs.aeroFrontMax;
        onUpdateNumeric('aeroFrontMin', oldMax);
        onUpdateNumeric('aeroFrontMax', oldMin);
      }
      if (inputs.aeroRearMin > inputs.aeroRearMax) {
        const oldMin = inputs.aeroRearMin;
        const oldMax = inputs.aeroRearMax;
        onUpdateNumeric('aeroRearMin', oldMax);
        onUpdateNumeric('aeroRearMax', oldMin);
      }
    }
  };

  return (
    <CollapsibleCard
      title={t('aeroLimits')}
      collapsed={collapsed}
      onToggle={onToggleCollapse}
      collapsedSummary={`F ${inputs.aeroFrontMin}-${inputs.aeroFrontMax} • R ${inputs.aeroRearMin}-${inputs.aeroRearMax}`}
    >
      <View style={[styles.row, stackAxes && styles.rowStacked]}>
        <View style={stackAxes ? styles.colFull : styles.col}>
          <Text style={styles.label}>{t('frontAero', { unit: isImp ? 'lbf' : 'kgf' })}</Text>
          <View style={stackAxes ? styles.rowTightStacked : styles.rowTight}>
            <NumericInput
              style={styles.inputHalf}
              fieldId="aero-front-min"
              fieldLabel="Front Aero • MIN"
              fieldOrder={401}
              labelPrefix="MIN"
              placeholder={t('placeholderMin')}
              value={inputs.aeroFrontMin}
              decimals={0}
              min={0}
              maxLength={6}
              hasError={hasFrontAeroError}
              onValueChange={v => onUpdateNumeric('aeroFrontMin', v)}
            />
            <NumericInput
              style={styles.inputHalf}
              fieldId="aero-front-max"
              fieldLabel="Front Aero • MAX"
              fieldOrder={402}
              labelPrefix="MAX"
              placeholder={t('placeholderMax')}
              value={inputs.aeroFrontMax}
              decimals={0}
              min={0}
              maxLength={6}
              hasError={hasFrontAeroError}
              onValueChange={v => onUpdateNumeric('aeroFrontMax', v)}
            />
          </View>
        </View>
        <View style={stackAxes ? styles.colFull : styles.col}>
          <Text style={styles.label}>{t('rearAero', { unit: isImp ? 'lbf' : 'kgf' })}</Text>
          <View style={stackAxes ? styles.rowTightStacked : styles.rowTight}>
            <NumericInput
              style={styles.inputHalf}
              fieldId="aero-rear-min"
              fieldLabel="Rear Aero • MIN"
              fieldOrder={403}
              labelPrefix="MIN"
              placeholder={t('placeholderMin')}
              value={inputs.aeroRearMin}
              decimals={0}
              min={0}
              maxLength={6}
              hasError={hasRearAeroError}
              onValueChange={v => onUpdateNumeric('aeroRearMin', v)}
            />
            <NumericInput
              style={styles.inputHalf}
              fieldId="aero-rear-max"
              fieldLabel="Rear Aero • MAX"
              fieldOrder={404}
              labelPrefix="MAX"
              placeholder={t('placeholderMax')}
              value={inputs.aeroRearMax}
              decimals={0}
              min={0}
              maxLength={6}
              hasError={hasRearAeroError}
              onValueChange={v => onUpdateNumeric('aeroRearMax', v)}
            />
          </View>
        </View>
      </View>

      {hasAnyAeroError && (
        <View style={styles.errorBanner}>
          <View style={styles.errorBannerLeft}>
            <AlertTriangle size={13} color={THEME.accentDanger} strokeWidth={2.4} />
            <Text style={styles.errorBannerText}>{t('minMaxError')}</Text>
          </View>
          <TouchableOpacity
            style={styles.swapBtn}
            onPress={handleSwapInvertedAero}
            accessibilityRole="button"
            accessibilityLabel={t('swapMinMax')}
          >
            <Text style={styles.swapBtnText}>{t('swapMinMax')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </CollapsibleCard>
  );
};

export const AeroLimitsCard = React.memo(AeroLimitsCardBase);
AeroLimitsCard.displayName = 'AeroLimitsCard';

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, marginBottom: 8, width: '100%' },
  rowStacked: { flexDirection: 'column', gap: 10 },
  rowTight: { flexDirection: 'row', gap: 4, flex: 1, minWidth: 0 },
  rowTightStacked: { flexDirection: 'row', gap: 8, width: '100%' },
  col: { flex: 1, minWidth: 0 },
  colFull: { width: '100%' },
  label: { fontSize: 11, color: THEME.textSecondary, marginBottom: 4, fontWeight: '600' },
  inputHalf: { flex: 1, minWidth: 0 },
  errorBanner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: THEME.accentDangerDim,
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.4)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 2,
  },
  errorBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  errorBannerText: {
    color: THEME.accentDanger,
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 1,
  },
  swapBtn: {
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.accentDanger,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  swapBtnText: {
    color: THEME.accentDanger,
    fontSize: 10.5,
    fontWeight: '800',
  },
});
