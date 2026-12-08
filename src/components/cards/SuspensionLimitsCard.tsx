import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { AlertTriangle, Sliders, Sparkles } from 'lucide-react-native';
import { VehicleInputs } from '../../types/tuning';
import { CollapsibleCard } from '../ui/CollapsibleCard';
import { NumericInput } from '../ui/NumericInput';
import { HandlingBiasTrack } from '../ui/HandlingBiasTrack';
import { THEME } from '../../theme';
import { t } from '../../i18n';

interface SuspensionLimitsCardProps {
  inputs: VehicleInputs;
  onUpdateInputs: (updater: (prev: VehicleInputs) => VehicleInputs) => void;
  onUpdateNumeric: (key: keyof VehicleInputs, val: number) => void;
  onAutoScaleLimits: () => void;
  onOpenBiasGuide?: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const SuspensionLimitsCardBase: React.FC<SuspensionLimitsCardProps> = ({
  inputs,
  onUpdateInputs,
  onUpdateNumeric,
  onAutoScaleLimits,
  onOpenBiasGuide,
  collapsed,
  onToggleCollapse,
}) => {
  const { width } = useWindowDimensions();
  const stackAxes = width < 600;
  const isImp = inputs.units === 'imperial';
  const currentBias = inputs.handlingBias || 0;

  const hasFrontSpringError =
    (inputs.springFrontMin > 0 || inputs.springFrontMax > 0) &&
    inputs.springFrontMin >= inputs.springFrontMax;
  const hasRearSpringError =
    (inputs.springRearMin > 0 || inputs.springRearMax > 0) &&
    inputs.springRearMin >= inputs.springRearMax;
  const hasFrontHeightError =
    (inputs.heightFrontMin > 0 || inputs.heightFrontMax > 0) &&
    inputs.heightFrontMin >= inputs.heightFrontMax;
  const hasRearHeightError =
    (inputs.heightRearMin > 0 || inputs.heightRearMax > 0) &&
    inputs.heightRearMin >= inputs.heightRearMax;
  const hasAnyLimitError =
    hasFrontSpringError || hasRearSpringError || hasFrontHeightError || hasRearHeightError;

  const handleSwapInvertedPairs = () => {
    onUpdateInputs(p => ({
      ...p,
      ...(p.springFrontMin > p.springFrontMax
        ? { springFrontMin: p.springFrontMax, springFrontMax: p.springFrontMin }
        : {}),
      ...(p.springRearMin > p.springRearMax
        ? { springRearMin: p.springRearMax, springRearMax: p.springRearMin }
        : {}),
      ...(p.heightFrontMin > p.heightFrontMax
        ? { heightFrontMin: p.heightFrontMax, heightFrontMax: p.heightFrontMin }
        : {}),
      ...(p.heightRearMin > p.heightRearMax
        ? { heightRearMin: p.heightRearMax, heightRearMax: p.heightRearMin }
        : {}),
    }));
  };

  return (
    <CollapsibleCard
      title={t('sliderLimits')}
      icon={<Sliders size={13} color={THEME.accentAmber} />}
      collapsed={collapsed}
      onToggle={onToggleCollapse}
      collapsedSummary={`Bias ${currentBias > 0 ? `+${currentBias}` : currentBias}`}
    >
      <View style={styles.autoScaleRow}>
        <TouchableOpacity style={styles.autoScaleBtn} onPress={onAutoScaleLimits}>
          <Sparkles size={11} color={THEME.accentAmber} strokeWidth={2.3} />
          <Text style={styles.autoScaleBtnText}>{t('autoScaleLimits')}</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.row, stackAxes && styles.rowStacked]}>
        <View style={stackAxes ? styles.colFull : styles.col}>
          <Text style={styles.label}>{t('frontSprings', { unit: isImp ? 'lb/in' : 'kgf/mm' })}</Text>
          <View style={stackAxes ? styles.rowTightStacked : styles.rowTight}>
            <NumericInput
              style={styles.inputHalf}
              fieldId="spring-front-min"
              fieldLabel="Front Springs • MIN"
              fieldOrder={301}
              labelPrefix="MIN"
              placeholder={t('placeholderMin')}
              value={inputs.springFrontMin}
              decimals={1}
              min={0}
              maxLength={7}
              hasError={hasFrontSpringError}
              onValueChange={v => onUpdateNumeric('springFrontMin', v)}
            />
            <NumericInput
              style={styles.inputHalf}
              fieldId="spring-front-max"
              fieldLabel="Front Springs • MAX"
              fieldOrder={302}
              labelPrefix="MAX"
              placeholder={t('placeholderMax')}
              value={inputs.springFrontMax}
              decimals={1}
              min={0}
              maxLength={7}
              hasError={hasFrontSpringError}
              onValueChange={v => onUpdateNumeric('springFrontMax', v)}
            />
          </View>
        </View>
        <View style={stackAxes ? styles.colFull : styles.col}>
          <Text style={styles.label}>{t('rearSprings', { unit: isImp ? 'lb/in' : 'kgf/mm' })}</Text>
          <View style={stackAxes ? styles.rowTightStacked : styles.rowTight}>
            <NumericInput
              style={styles.inputHalf}
              fieldId="spring-rear-min"
              fieldLabel="Rear Springs • MIN"
              fieldOrder={303}
              labelPrefix="MIN"
              placeholder={t('placeholderMin')}
              value={inputs.springRearMin}
              decimals={1}
              min={0}
              maxLength={7}
              hasError={hasRearSpringError}
              onValueChange={v => onUpdateNumeric('springRearMin', v)}
            />
            <NumericInput
              style={styles.inputHalf}
              fieldId="spring-rear-max"
              fieldLabel="Rear Springs • MAX"
              fieldOrder={304}
              labelPrefix="MAX"
              placeholder={t('placeholderMax')}
              value={inputs.springRearMax}
              decimals={1}
              min={0}
              maxLength={7}
              hasError={hasRearSpringError}
              onValueChange={v => onUpdateNumeric('springRearMax', v)}
            />
          </View>
        </View>
      </View>

      <View style={[styles.row, { marginTop: 6 }, stackAxes && styles.rowStacked]}>
        <View style={stackAxes ? styles.colFull : styles.col}>
          <Text style={styles.label}>{t('frontRideHeight', { unit: isImp ? 'in' : 'cm' })}</Text>
          <View style={stackAxes ? styles.rowTightStacked : styles.rowTight}>
            <NumericInput
              style={styles.inputHalf}
              fieldId="height-front-min"
              fieldLabel="Front Ride Height • MIN"
              fieldOrder={305}
              labelPrefix="MIN"
              placeholder={t('placeholderMin')}
              value={inputs.heightFrontMin}
              decimals={1}
              min={0}
              maxLength={7}
              hasError={hasFrontHeightError}
              onValueChange={v => onUpdateNumeric('heightFrontMin', v)}
            />
            <NumericInput
              style={styles.inputHalf}
              fieldId="height-front-max"
              fieldLabel="Front Ride Height • MAX"
              fieldOrder={306}
              labelPrefix="MAX"
              placeholder={t('placeholderMax')}
              value={inputs.heightFrontMax}
              decimals={1}
              min={0}
              maxLength={7}
              hasError={hasFrontHeightError}
              onValueChange={v => onUpdateNumeric('heightFrontMax', v)}
            />
          </View>
        </View>
        <View style={stackAxes ? styles.colFull : styles.col}>
          <Text style={styles.label}>{t('rearRideHeight', { unit: isImp ? 'in' : 'cm' })}</Text>
          <View style={stackAxes ? styles.rowTightStacked : styles.rowTight}>
            <NumericInput
              style={styles.inputHalf}
              fieldId="height-rear-min"
              fieldLabel="Rear Ride Height • MIN"
              fieldOrder={307}
              labelPrefix="MIN"
              placeholder={t('placeholderMin')}
              value={inputs.heightRearMin}
              decimals={1}
              min={0}
              maxLength={7}
              hasError={hasRearHeightError}
              onValueChange={v => onUpdateNumeric('heightRearMin', v)}
            />
            <NumericInput
              style={styles.inputHalf}
              fieldId="height-rear-max"
              fieldLabel="Rear Ride Height • MAX"
              fieldOrder={308}
              labelPrefix="MAX"
              placeholder={t('placeholderMax')}
              value={inputs.heightRearMax}
              decimals={1}
              min={0}
              maxLength={7}
              hasError={hasRearHeightError}
              onValueChange={v => onUpdateNumeric('heightRearMax', v)}
            />
          </View>
        </View>
      </View>

      {hasAnyLimitError && (
        <View style={styles.errorBanner}>
          <View style={styles.errorBannerLeft}>
            <AlertTriangle size={13} color={THEME.accentDanger} strokeWidth={2.4} />
            <Text style={styles.errorBannerText}>{t('minMaxError')}</Text>
          </View>
          <TouchableOpacity
            style={styles.swapBtn}
            onPress={handleSwapInvertedPairs}
            accessibilityRole="button"
            accessibilityLabel={t('swapMinMax')}
          >
            <Text style={styles.swapBtnText}>{t('swapMinMax')}</Text>
          </TouchableOpacity>
        </View>
      )}

      <HandlingBiasTrack
        value={currentBias}
        onChange={nextBias => onUpdateInputs(p => ({ ...p, handlingBias: nextBias }))}
        onOpenGuide={onOpenBiasGuide}
      />
    </CollapsibleCard>
  );
};

export const SuspensionLimitsCard = React.memo(SuspensionLimitsCardBase);
SuspensionLimitsCard.displayName = 'SuspensionLimitsCard';

const styles = StyleSheet.create({
  autoScaleRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 8,
  },
  autoScaleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  autoScaleBtnText: {
    color: THEME.accentAmber,
    fontSize: 10.5,
    fontWeight: '700',
  },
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
    marginBottom: 4,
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
