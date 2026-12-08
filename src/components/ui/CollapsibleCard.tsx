import React, { useEffect, useRef } from 'react';
import {
  Animated,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { THEME } from '../../theme';
import { FadeSlideIn, FAST_EASE, USE_NATIVE_DRIVER } from '../../utils/motion';

interface CollapsibleCardProps {
  title: string;
  icon?: React.ReactNode;
  collapsed: boolean;
  onToggle: () => void;
  collapsedSummary?: string;
  children: React.ReactNode;
}

const CollapsibleCardBase: React.FC<CollapsibleCardProps> = ({
  title,
  icon,
  collapsed,
  onToggle,
  collapsedSummary,
  children,
}) => {
  const { width } = useWindowDimensions();
  const isCompact = width < 520;
  const rotateAnim = useRef(new Animated.Value(collapsed ? 0 : 1)).current;

  useEffect(() => {
    Animated.timing(rotateAnim, {
      toValue: collapsed ? 0 : 1,
      duration: 170,
      easing: FAST_EASE,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [collapsed, rotateAnim]);

  const chevronRotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <View style={[styles.card, isCompact && styles.cardCompact]}>
      <TouchableOpacity
        style={styles.collapsibleHeader}
        onPress={onToggle}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityState={{ expanded: !collapsed }}
      >
        <View style={styles.cardHeaderLeft}>
          <View style={styles.titleRow}>
            {icon}
            <Text style={styles.cardTitle}>{title}</Text>
          </View>
          {collapsed && collapsedSummary ? (
            <Text style={styles.collapsedSummary}>{collapsedSummary}</Text>
          ) : null}
        </View>
        <View style={styles.chevronPill}>
          <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
            <ChevronDown
              size={16}
              color={collapsed ? THEME.textMuted : THEME.accentAmber}
            />
          </Animated.View>
        </View>
      </TouchableOpacity>

      {!collapsed && (
        <FadeSlideIn offsetY={-4} duration={150} initialOpacity={0.25}>
          <View style={styles.cardBody}>{children}</View>
        </FadeSlideIn>
      )}
    </View>
  );
};

export const CollapsibleCard = React.memo(CollapsibleCardBase);
CollapsibleCard.displayName = 'CollapsibleCard';

const styles = StyleSheet.create({
  card: {
    backgroundColor: THEME.bgCard,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 24,
    padding: 18,
    marginBottom: 14,
  },
  cardCompact: {
    padding: 14,
  },
  collapsibleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  chevronPill: {
    width: 30,
    height: 30,
    borderRadius: 999,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderLeft: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.accentAmber,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  collapsedSummary: {
    fontSize: 11,
    color: THEME.textMuted,
    marginTop: 3,
    fontWeight: '600',
  },
  cardBody: {
    marginTop: 12,
  },
});
