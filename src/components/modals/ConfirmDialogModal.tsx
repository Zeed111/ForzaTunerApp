import React from 'react';
import {
  Modal,
  View,
  ViewStyle,
  Text,
  TouchableOpacity,
  Pressable,
  StyleSheet,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleAlert } from 'lucide-react-native';
import { ConfirmDialogConfig } from '../../types/tuning';
import { t } from '../../i18n';
import { THEME } from '../../theme';
import { AnimatedModalCard } from '../../utils/motion';

const WEB_OVERLAY_BLUR: ViewStyle | undefined =
  Platform.OS === 'web'
    ? ({
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
      } as unknown as ViewStyle)
    : undefined;

export interface ConfirmDialogModalProps {
  config: ConfirmDialogConfig | null;
  onDismiss: () => void;
}

interface ConfirmDialogBodyProps {
  config: ConfirmDialogConfig;
  onDismiss: () => void;
}

const ConfirmDialogBody: React.FC<ConfirmDialogBodyProps> = ({ config, onDismiss }) => {
  const insets = useSafeAreaInsets();
  const isDestructive = Boolean(config.destructive);

  const handleConfirm = () => {
    config.onConfirm();
    onDismiss();
  };

  return (
    <Modal
      visible
      animationType="fade"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onDismiss}
    >
      <View
        style={[
          styles.overlay,
          WEB_OVERLAY_BLUR,
          {
            paddingTop: Math.max(18, insets.top + 8),
            paddingBottom: Math.max(18, insets.bottom + 8),
          },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onDismiss}
          accessibilityLabel="Dismiss dialog"
        />
        <AnimatedModalCard style={styles.card}>
          <View style={styles.headerRow}>
            <View
              style={[
                styles.iconBadge,
                isDestructive ? styles.iconBadgeDanger : styles.iconBadgeBrand,
              ]}
            >
              <CircleAlert
                size={18}
                color={isDestructive ? THEME.accentDanger : THEME.accentBrand}
                strokeWidth={2.4}
              />
            </View>
            <Text style={styles.title}>{config.title}</Text>
          </View>

          <Text style={styles.message}>{config.message}</Text>

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onDismiss}
              accessibilityRole="button"
              accessibilityLabel={config.cancelLabel || t('cancel')}
            >
              <Text style={styles.cancelBtnText}>{config.cancelLabel || t('cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.confirmBtn,
                isDestructive ? styles.confirmBtnDanger : styles.confirmBtnBrand,
              ]}
              onPress={handleConfirm}
              accessibilityRole="button"
              accessibilityLabel={config.confirmLabel}
            >
              <Text style={styles.confirmBtnText}>{config.confirmLabel}</Text>
            </TouchableOpacity>
          </View>
        </AnimatedModalCard>
      </View>
    </Modal>
  );
};

export const ConfirmDialogModal: React.FC<ConfirmDialogModalProps> = React.memo(
  function ConfirmDialogModal({ config, onDismiss }) {
    if (!config) return null;
    return <ConfirmDialogBody config={config} onDismiss={onDismiss} />;
  }
);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 12, 16, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: THEME.bgCard,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: 28,
    padding: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeDanger: {
    backgroundColor: THEME.accentDangerDim,
    borderColor: 'rgba(255, 107, 107, 0.4)',
  },
  iconBadgeBrand: {
    backgroundColor: THEME.accentBrandDim,
    borderColor: 'rgba(255, 109, 46, 0.4)',
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '900',
    color: THEME.textPrimary,
    letterSpacing: 0.3,
  },
  message: {
    fontSize: 13,
    color: THEME.textSecondary,
    lineHeight: 19,
    marginBottom: 18,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    color: THEME.textPrimary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  confirmBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnDanger: {
    backgroundColor: THEME.accentDanger,
    borderColor: THEME.accentDanger,
  },
  confirmBtnBrand: {
    backgroundColor: THEME.accentBrand,
    borderColor: THEME.accentBrand,
  },
  confirmBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
