import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ConfirmDialogConfig,
  DEFAULT_INPUTS,
  PresetItem,
  TuneDoctorOffsets,
  VehicleInputs,
} from '../types/tuning';
import { t } from '../i18n';

const STORAGE_KEY_PRESETS = 'fh_tuner_presets';
const BANNER_TIMEOUT_MS = 2200;
const INVALID_PRESET_NAMES = new Set(['__proto__', 'constructor', 'prototype']);

function normalizeDoctorOffsets(offsets?: TuneDoctorOffsets): Record<string, number> {
  if (!offsets) return {};
  const entries = Object.entries(offsets)
    .filter(([, val]) => typeof val === 'number' && Number.isFinite(val) && val !== 0)
    .sort(([a], [b]) => a.localeCompare(b));
  return Object.fromEntries(entries) as Record<string, number>;
}

function normalizeTuningSignature(raw: VehicleInputs): string {
  const merged = { ...DEFAULT_INPUTS, ...raw };
  const normalized = {
    piClass: merged.piClass ?? DEFAULT_INPUTS.piClass,
    units: merged.units,
    category: merged.category,
    discipline: merged.discipline,
    drivetrain: merged.drivetrain,
    hp: merged.hp,
    weight: merged.weight,
    frontWeightPct: merged.frontWeightPct,
    tireCompound: merged.tireCompound ?? DEFAULT_INPUTS.tireCompound,
    handlingBias: merged.handlingBias ?? 0,
    tWidthF: merged.tWidthF,
    tProfileF: merged.tProfileF,
    tRimF: merged.tRimF,
    tWidthR: merged.tWidthR,
    tProfileR: merged.tProfileR,
    tRimR: merged.tRimR,
    springFrontMin: merged.springFrontMin,
    springFrontMax: merged.springFrontMax,
    springRearMin: merged.springRearMin,
    springRearMax: merged.springRearMax,
    heightFrontMin: merged.heightFrontMin,
    heightFrontMax: merged.heightFrontMax,
    heightRearMin: merged.heightRearMin,
    heightRearMax: merged.heightRearMax,
    aeroFrontMin: merged.aeroFrontMin,
    aeroFrontMax: merged.aeroFrontMax,
    aeroRearMin: merged.aeroRearMin,
    aeroRearMax: merged.aeroRearMax,
    redlineRpm: merged.redlineRpm,
    topSpeed: merged.topSpeed,
    numGears: merged.numGears,
    engineType: merged.engineType,
    doctorOffsets: normalizeDoctorOffsets(merged.doctorOffsets),
  };
  return JSON.stringify(normalized);
}

interface UseGaragePresetsArgs {
  inputs: VehicleInputs;
  setInputs: React.Dispatch<React.SetStateAction<VehicleInputs>>;
  onPresetLoaded?: () => void;
  onRequestConfirm?: (cfg: ConfirmDialogConfig) => void;
}

export function useGaragePresets({
  inputs,
  setInputs,
  onPresetLoaded,
  onRequestConfirm,
}: UseGaragePresetsArgs) {
  const [savedPresets, setSavedPresets] = useState<PresetItem[]>([]);
  const [presetNameInput, setPresetNameInputRaw] = useState('');
  const [presetError, setPresetError] = useState<string | null>(null);
  const [presetSavedBanner, setPresetSavedBanner] = useState<string | null>(null);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPresetError = useCallback(() => {
    setPresetError(null);
  }, []);

  const setPresetNameInput = useCallback((value: React.SetStateAction<string>) => {
    setPresetError(null);
    setPresetNameInputRaw(value);
  }, []);

  const showSavedBanner = useCallback((message: string) => {
    if (bannerTimerRef.current) {
      clearTimeout(bannerTimerRef.current);
    }
    setPresetSavedBanner(message);
    bannerTimerRef.current = setTimeout(() => {
      bannerTimerRef.current = null;
      setPresetSavedBanner(null);
    }, BANNER_TIMEOUT_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) {
        clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const loadPresets = async () => {
      try {
        const savedPresetsData = await AsyncStorage.getItem(STORAGE_KEY_PRESETS);
        if (savedPresetsData) {
          const parsed = JSON.parse(savedPresetsData);
          if (Array.isArray(parsed)) {
            setSavedPresets(parsed);
          } else if (typeof parsed === 'object' && parsed !== null) {
            const migrated: PresetItem[] = Object.entries(parsed)
              .filter(([k]) => !INVALID_PRESET_NAMES.has(k))
              .map(([k, val]) => ({ id: k, name: k, inputs: val as VehicleInputs }));
            setSavedPresets(migrated);
          }
        }
      } catch (e) {
        console.error('Failed to load garage presets', e);
      }
    };
    loadPresets();
  }, []);

  const activePreset = useMemo(() => {
    const activeName = inputs.activePresetName?.trim();
    if (!activeName) return undefined;
    return savedPresets.find(p => p.name.toLowerCase() === activeName.toLowerCase());
  }, [inputs.activePresetName, savedPresets]);

  const isPresetModified = useMemo(() => {
    if (!activePreset) return false;
    return normalizeTuningSignature(inputs) !== normalizeTuningSignature(activePreset.inputs);
  }, [activePreset, inputs]);

  const persistPresets = useCallback(async (updated: PresetItem[]) => {
    setSavedPresets(updated);
    await AsyncStorage.setItem(STORAGE_KEY_PRESETS, JSON.stringify(updated));
  }, []);

  const handleSavePreset = useCallback(async () => {
    const trimmed = presetNameInput.trim();
    if (!trimmed) {
      setPresetError(t('enterPresetNameMsg'));
      return;
    }
    if (INVALID_PRESET_NAMES.has(trimmed)) {
      setPresetError(t('invalidPresetNameMsg'));
      return;
    }

    setPresetError(null);

    const existingIndex = savedPresets.findIndex(
      p => p.name.toLowerCase() === trimmed.toLowerCase()
    );

    const customCarName = inputs.carName?.trim();
    const resolvedCarName =
      customCarName && customCarName !== DEFAULT_INPUTS.carName ? customCarName : trimmed;

    const inputsWithPreset: VehicleInputs = {
      ...inputs,
      carName: resolvedCarName,
      activePresetName: trimmed,
    };

    if (existingIndex >= 0) {
      const performOverwrite = () => {
        void (async () => {
          const updated = savedPresets.map((item, index) =>
            index === existingIndex
              ? { id: trimmed, name: trimmed, inputs: inputsWithPreset }
              : item
          );
          await persistPresets(updated);
          setInputs(inputsWithPreset);
          setPresetNameInputRaw('');
          showSavedBanner(t('presetUpdatedMsg', { name: trimmed }));
        })();
      };

      if (onRequestConfirm) {
        onRequestConfirm({
          title: t('overwritePresetTitle'),
          message: t('overwritePresetConfirm', { name: trimmed }),
          confirmLabel: t('overwrite'),
          cancelLabel: t('cancel'),
          destructive: true,
          onConfirm: performOverwrite,
        });
        return;
      }

      Alert.alert(
        t('overwritePresetTitle'),
        t('overwritePresetConfirm', { name: trimmed }),
        [
          { text: t('cancel'), style: 'cancel' },
          {
            text: t('overwrite'),
            style: 'destructive',
            onPress: performOverwrite,
          },
        ]
      );
      return;
    }

    const updated: PresetItem[] = [
      ...savedPresets,
      { id: trimmed, name: trimmed, inputs: inputsWithPreset },
    ];
    await persistPresets(updated);
    setInputs(inputsWithPreset);
    setPresetNameInputRaw('');
    showSavedBanner(t('presetSavedMsg', { name: trimmed }));
  }, [
    inputs,
    onRequestConfirm,
    persistPresets,
    presetNameInput,
    savedPresets,
    setInputs,
    showSavedBanner,
  ]);

  const handleUpdateActivePreset = useCallback(async () => {
    if (!activePreset) return;
    setPresetError(null);

    const customCarName = inputs.carName?.trim();
    const resolvedCarName =
      customCarName && customCarName !== DEFAULT_INPUTS.carName
        ? customCarName
        : activePreset.inputs.carName || activePreset.name;

    const inputsWithPreset: VehicleInputs = {
      ...inputs,
      carName: resolvedCarName,
      activePresetName: activePreset.name,
    };

    const updated = savedPresets.map(item =>
      item.id === activePreset.id ? { ...item, inputs: inputsWithPreset } : item
    );
    await persistPresets(updated);
    setInputs(inputsWithPreset);
    showSavedBanner(t('presetUpdatedMsg', { name: activePreset.name }));
  }, [activePreset, inputs, persistPresets, savedPresets, setInputs, showSavedBanner]);

  const handleLoadPreset = useCallback(
    (preset: PresetItem) => {
      setPresetError(null);
      setInputs({
        ...DEFAULT_INPUTS,
        ...preset.inputs,
        carName: preset.inputs.carName || preset.name,
        activePresetName: preset.name,
      });
      onPresetLoaded?.();
    },
    [onPresetLoaded, setInputs]
  );

  const handleDeletePreset = useCallback(
    (preset: PresetItem) => {
      const performDelete = () => {
        void (async () => {
          const updated = savedPresets.filter(p => p.id !== preset.id);
          await persistPresets(updated);
          if (inputs.activePresetName?.toLowerCase() === preset.name.toLowerCase()) {
            setInputs(prev => ({ ...prev, activePresetName: undefined }));
          }
        })();
      };

      if (onRequestConfirm) {
        onRequestConfirm({
          title: t('deletePresetTitle'),
          message: t('deletePresetConfirm', { name: preset.name }),
          confirmLabel: t('delete'),
          cancelLabel: t('cancel'),
          destructive: true,
          onConfirm: performDelete,
        });
        return;
      }

      Alert.alert(t('deletePresetTitle'), t('deletePresetConfirm', { name: preset.name }), [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('delete'),
          style: 'destructive',
          onPress: performDelete,
        },
      ]);
    },
    [inputs.activePresetName, onRequestConfirm, persistPresets, savedPresets, setInputs]
  );

  return {
    savedPresets,
    presetNameInput,
    setPresetNameInput,
    presetError,
    clearPresetError,
    presetSavedBanner,
    isPresetModified,
    handleSavePreset,
    handleUpdateActivePreset,
    handleLoadPreset,
    handleDeletePreset,
  };
}
