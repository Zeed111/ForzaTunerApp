import React, { useRef, useMemo, useCallback } from 'react';
import {
  Modal,
  View,
  ViewStyle,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  FlatList,
  Platform,
  StyleSheet,
  TextStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, CircleAlert, Copy, Trash2, X } from 'lucide-react-native';
import { DEFAULT_INPUTS, PresetItem, TuneResult, VehicleInputs } from '../../types/tuning';
import { calculateTune } from '../../engine';
import { useKeyboardInset } from '../../hooks/useKeyboardInset';
import { hpToPs } from '../../utils/units';
import { THEME, getPiColor } from '../../theme';
import { t } from '../../i18n';
import { AnimatedModalCard } from '../../utils/motion';

const WEB_INPUT_RESET: TextStyle | undefined =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : undefined;
const WEB_OVERLAY_BLUR: ViewStyle | undefined =
  Platform.OS === 'web'
    ? ({
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
      } as unknown as ViewStyle)
    : undefined;

export interface GaragePresetsModalProps {
  visible: boolean;
  onClose: () => void;
  presetNameInput: string;
  onChangePresetName: (text: string) => void;
  savedPresets: PresetItem[];
  onSavePreset: () => void;
  onLoadPreset: (preset: PresetItem) => void;
  onDeletePreset: (preset: PresetItem) => void;
  copiedPresetId: string | null;
  onCopyPresetCard: (inputs: VehicleInputs, tune: TuneResult, presetId: string) => void;
  activePresetName?: string;
  isPresetModified?: boolean;
  presetError?: string | null;
  presetSavedBanner?: string | null;
  onUpdateActivePreset?: () => void;
  powerUnit?: 'hp' | 'ps';
}

interface PresetCardRowProps {
  item: PresetItem;
  isActive: boolean;
  isPresetModified: boolean;
  isCopied: boolean;
  powerUnit: 'hp' | 'ps';
  onLoadPreset: (preset: PresetItem) => void;
  onUpdateActivePreset?: () => void;
  onCopyPresetCard: (inputs: VehicleInputs, tune: TuneResult, presetId: string) => void;
  onDeletePreset: (preset: PresetItem) => void;
}

const PresetCardRow: React.FC<PresetCardRowProps> = React.memo(function PresetCardRow({
  item,
  isActive,
  isPresetModified,
  isCopied,
  powerUnit,
  onLoadPreset,
  onUpdateActivePreset,
  onCopyPresetCard,
  onDeletePreset,
}) {
  const pInputs = useMemo(() => ({ ...DEFAULT_INPUTS, ...item.inputs }), [item.inputs]);
  const pPiColor = getPiColor(pInputs.piClass);
  const wtUnit = pInputs.units === 'imperial' ? 'lbs' : 'kg';
  const powerDisplay =
    powerUnit === 'ps' ? `${hpToPs(pInputs.hp)} PS` : `${Math.round(pInputs.hp)} HP`;

  const rawCarName = pInputs.carName?.trim();
  const subtitleText = rawCarName || t('customBuild');
  const showSubtitle = subtitleText !== item.name.trim();

  return (
    <View
      style={[
        styles.presetCard,
        isActive &&
          (isPresetModified ? styles.presetCardActiveModified : styles.presetCardActive),
      ]}
    >
      <TouchableOpacity
        style={styles.presetCardMain}
        onPress={() => onLoadPreset(item)}
        accessibilityRole="button"
        accessibilityLabel={item.name}
      >
        <View style={styles.presetTitleRow}>
          <View style={[styles.presetPiBadge, { backgroundColor: pPiColor }]}>
            <Text style={styles.presetPiText}>{pInputs.piClass || 'A'}</Text>
          </View>
          <Text style={styles.presetItemText} numberOfLines={1}>
            {item.name}
          </Text>
          {isActive ? (
            <View
              style={[
                styles.presetStatusBadge,
                isPresetModified ? styles.presetModifiedBadge : styles.presetActiveBadge,
              ]}
            >
              <Text
                style={[
                  styles.presetStatusBadgeText,
                  isPresetModified ? styles.presetModifiedBadgeText : styles.presetActiveBadgeText,
                ]}
              >
                {isPresetModified ? t('presetModifiedBadge') : t('presetActiveBadge')}
              </Text>
            </View>
          ) : null}
        </View>
        {showSubtitle ? (
          <Text style={styles.presetCarSub} numberOfLines={1}>
            {subtitleText}
          </Text>
        ) : null}
        <Text style={styles.presetSpecMeta}>
          {`${pInputs.discipline.toUpperCase()} • ${pInputs.drivetrain} • ${powerDisplay} • ${pInputs.weight} ${wtUnit}`}
        </Text>
      </TouchableOpacity>

      <View style={styles.presetActions}>
        {isActive && isPresetModified && onUpdateActivePreset ? (
          <TouchableOpacity
            style={styles.updatePresetBtn}
            onPress={onUpdateActivePreset}
            accessibilityRole="button"
            accessibilityLabel={t('updatePresetBtn')}
          >
            <Text style={styles.updatePresetBtnText}>{t('updatePresetBtn')}</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          style={[styles.presetActionIconBtn, isCopied && styles.presetActionIconBtnCopied]}
          onPress={() => onCopyPresetCard(pInputs, calculateTune(pInputs), item.id)}
          accessibilityRole="button"
          accessibilityLabel="Copy tune card"
        >
          {isCopied ? (
            <Check size={14} color={THEME.bgCanvas} strokeWidth={2.8} />
          ) : (
            <Copy size={14} color={THEME.accentSteel} strokeWidth={2.2} />
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.presetDeleteIconBtn}
          onPress={() => onDeletePreset(item)}
          accessibilityRole="button"
          accessibilityLabel="Delete preset"
        >
          <Trash2 size={14} color={THEME.accentDanger} strokeWidth={2.2} />
        </TouchableOpacity>
      </View>
    </View>
  );
});

const GaragePresetsModalContent: React.FC<GaragePresetsModalProps> = ({
  visible,
  onClose,
  presetNameInput,
  onChangePresetName,
  savedPresets,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
  copiedPresetId,
  onCopyPresetCard,
  activePresetName,
  isPresetModified = false,
  presetError,
  presetSavedBanner,
  onUpdateActivePreset,
  powerUnit = 'hp',
}) => {
  const overlayRef = useRef<View>(null);
  const insets = useSafeAreaInsets();
  const { keyboardInset, isKeyboardVisible } = useKeyboardInset({
    containerRef: overlayRef,
    subtractSafeAreaBottomOnIOS: false,
    enabled: visible,
  });

  const normalizedActiveName = activePresetName?.trim().toLowerCase() || '';

  const renderPresetItem = useCallback(
    ({ item }: { item: PresetItem }) => {
      const isActive = Boolean(
        normalizedActiveName && item.name.trim().toLowerCase() === normalizedActiveName
      );
      return (
        <PresetCardRow
          item={item}
          isActive={isActive}
          isPresetModified={isActive && isPresetModified}
          isCopied={copiedPresetId === item.id}
          powerUnit={powerUnit}
          onLoadPreset={onLoadPreset}
          onUpdateActivePreset={onUpdateActivePreset}
          onCopyPresetCard={onCopyPresetCard}
          onDeletePreset={onDeletePreset}
        />
      );
    },
    [
      normalizedActiveName,
      isPresetModified,
      copiedPresetId,
      powerUnit,
      onLoadPreset,
      onUpdateActivePreset,
      onCopyPresetCard,
      onDeletePreset,
    ]
  );

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View
        ref={overlayRef}
        collapsable={false}
        style={[
          styles.modalOverlay,
          WEB_OVERLAY_BLUR,
          {
            paddingTop: Math.max(18, insets.top + 8),
            paddingBottom: isKeyboardVisible
              ? keyboardInset + 12
              : Math.max(18, insets.bottom + 12),
            justifyContent: isKeyboardVisible ? 'flex-start' : 'center',
          },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Dismiss modal"
        />
        <AnimatedModalCard style={styles.modalContent}>
          <View style={styles.headerRow}>
            <Text style={styles.modalTitle}>{t('carGaragePresets')}</Text>
            <TouchableOpacity
              style={styles.closeBtnSmall}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('close')}
            >
              <X size={14} color={THEME.textSecondary} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>

          <View style={styles.saveRow}>
            <TextInput
              style={[styles.input, WEB_INPUT_RESET]}
              placeholder={t('newPresetPlaceholder')}
              placeholderTextColor={THEME.textMuted}
              cursorColor={THEME.accentBrand}
              selectionColor={THEME.accentBrand}
              value={presetNameInput}
              onChangeText={onChangePresetName}
              returnKeyType="done"
              enterKeyHint="done"
              maxLength={40}
              autoCorrect={false}
              onSubmitEditing={onSavePreset}
            />
            <TouchableOpacity
              style={styles.saveActionBtn}
              onPress={onSavePreset}
              accessibilityRole="button"
              accessibilityLabel={t('save')}
            >
              <Text style={styles.saveActionBtnText}>{t('save')}</Text>
            </TouchableOpacity>
          </View>

          {presetError ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <CircleAlert size={14} color={THEME.accentDanger} strokeWidth={2.4} />
              <Text style={styles.errorBannerText}>{presetError}</Text>
            </View>
          ) : null}

          {presetSavedBanner ? (
            <View style={styles.savedBanner}>
              <Check size={14} color={THEME.accentSuccess} strokeWidth={2.5} />
              <Text style={styles.savedBannerText}>{presetSavedBanner}</Text>
            </View>
          ) : null}

          <Text style={[styles.label, { marginTop: 12 }]}>{t('savedVehicles')}</Text>
          {savedPresets.length === 0 ? (
            <Text style={styles.emptyText}>{t('noPresetsSaved')}</Text>
          ) : (
            <FlatList
              data={savedPresets}
              keyExtractor={item => item.id}
              style={[styles.presetList, !isKeyboardVisible && styles.presetListDefaultMax]}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              renderItem={renderPresetItem}
            />
          )}

          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>{t('close')}</Text>
          </TouchableOpacity>
        </AnimatedModalCard>
      </View>
    </Modal>
  );
};

export const GaragePresetsModal: React.FC<GaragePresetsModalProps> = React.memo(
  function GaragePresetsModal(props) {
    if (!props.visible) return null;
    return <GaragePresetsModalContent {...props} />;
  }
);

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 12, 16, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalContent: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '100%',
    flexShrink: 1,
    backgroundColor: THEME.bgCard,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: 28,
    padding: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  modalTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '900',
    color: THEME.textPrimary,
    letterSpacing: 0.4,
  },
  closeBtnSmall: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveRow: { flexDirection: 'row', gap: 8 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.accentDangerDim,
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.45)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 10,
  },
  errorBannerText: {
    flex: 1,
    color: '#FECACA',
    fontSize: 12,
    fontWeight: '700',
  },
  savedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.accentSuccessDim,
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.4)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 10,
  },
  savedBannerText: {
    flex: 1,
    color: '#BBF7D0',
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    flex: 1,
    minHeight: 42,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 999,
    color: THEME.textPrimary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: Platform.select({ web: 16, default: 14 }),
    textAlignVertical: 'center',
    includeFontPadding: false,
    minWidth: 0,
  },
  presetList: {
    flexShrink: 1,
  },
  presetListDefaultMax: {
    maxHeight: 280,
  },
  saveActionBtn: {
    backgroundColor: THEME.accentBrand,
    borderWidth: 1,
    borderColor: THEME.accentBrand,
    paddingHorizontal: 18,
    justifyContent: 'center',
    borderRadius: 999,
  },
  saveActionBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 12.5 },
  label: { fontSize: 11.5, color: THEME.textSecondary, marginBottom: 6, fontWeight: '600' },
  emptyText: { color: THEME.textMuted, fontSize: 12.5, fontStyle: 'italic', marginVertical: 10 },
  presetCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 18,
    padding: 12,
    marginBottom: 8,
    gap: 10,
  },
  presetCardActive: {
    borderColor: 'rgba(74, 222, 128, 0.45)',
    backgroundColor: THEME.bgSubtle,
  },
  presetCardActiveModified: {
    borderColor: 'rgba(255, 183, 77, 0.5)',
    backgroundColor: THEME.bgSubtle,
  },
  presetCardMain: {
    flex: 1,
    minWidth: 0,
  },
  presetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  presetPiBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    minWidth: 24,
    alignItems: 'center',
  },
  presetPiText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '900',
  },
  presetItemText: { color: THEME.textPrimary, fontSize: 13.5, fontWeight: '800', flexShrink: 1 },
  presetStatusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  presetActiveBadge: {
    backgroundColor: THEME.accentSuccessDim,
    borderColor: 'rgba(74, 222, 128, 0.45)',
  },
  presetModifiedBadge: {
    backgroundColor: THEME.accentAmberDim,
    borderColor: 'rgba(255, 183, 77, 0.45)',
  },
  presetStatusBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  presetActiveBadgeText: {
    color: THEME.accentSuccess,
  },
  presetModifiedBadgeText: {
    color: THEME.accentAmber,
  },
  presetCarSub: { color: THEME.textSecondary, fontSize: 11.5, fontWeight: '600', marginTop: 2 },
  presetSpecMeta: { color: THEME.accentAmber, fontSize: 10.5, fontWeight: '600', marginTop: 2 },
  presetActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  updatePresetBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: THEME.accentBrandDim,
    borderWidth: 1,
    borderColor: THEME.accentBrand,
  },
  updatePresetBtnText: {
    color: THEME.accentBrand,
    fontSize: 11,
    fontWeight: '800',
  },
  presetActionIconBtn: {
    padding: 9,
    borderRadius: 999,
    backgroundColor: THEME.bgCard,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
  },
  presetActionIconBtnCopied: {
    backgroundColor: THEME.accentSuccess,
    borderColor: THEME.accentSuccess,
  },
  presetDeleteIconBtn: {
    padding: 9,
    borderRadius: 999,
    backgroundColor: THEME.accentDangerDim,
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.35)',
  },
  closeBtn: {
    marginTop: 14,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    paddingVertical: 11,
    borderRadius: 999,
    alignItems: 'center',
  },
  closeBtnText: { color: THEME.textPrimary, fontSize: 12.5, fontWeight: '700' },
});
