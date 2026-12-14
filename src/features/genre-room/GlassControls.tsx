import Ionicons from '@expo/vector-icons/Ionicons';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ComponentProps, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

// Liquid Glass (iOS 26), the same material as the tab bar. Elsewhere GlassView
// is a plain view, so it gets a translucent fill instead.
const LIQUID_GLASS = isLiquidGlassAvailable();

// Text and icon colours on the glass, for the app's dark and light themes.
export const glassInk = (dark: boolean) =>
  dark
    ? { text: '#ffffff', soft: 'rgba(255, 255, 255, 0.78)' }
    : { text: '#1c1830', soft: 'rgba(28, 24, 48, 0.62)' };

export function Glass({
  children,
  style,
  interactive,
  dark = true,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  interactive?: boolean;
  /** follow the app theme: dark or light glass */
  dark?: boolean;
}) {
  return (
    <GlassView
      glassEffectStyle="regular"
      colorScheme={dark ? 'dark' : 'light'}
      isInteractive={interactive}
      style={[style, !LIQUID_GLASS && (dark ? styles.fallback : styles.fallbackLight)]}
    >
      {children}
    </GlassView>
  );
}

const PADDING = 4;

// Segmented switcher: a glass capsule with a darker capsule sliding to the choice.
export function GlassSegmented<T extends string>({
  options,
  value,
  onChange,
  dark = true,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  dark?: boolean;
}) {
  const ink = glassInk(dark);
  const [width, setWidth] = useState(0);
  const [offset] = useState(() => new Animated.Value(0));
  const placed = useRef(false);
  const index = Math.max(0, options.findIndex((option) => option.value === value));
  const segment = width > 0 ? width / options.length : 0;

  useEffect(() => {
    if (!segment) return;
    if (!placed.current) {
      // First layout: jump straight to the selected option.
      offset.setValue(index * segment);
      placed.current = true;
      return;
    }
    Animated.spring(offset, { toValue: index * segment, useNativeDriver: true, speed: 16, bounciness: 5 }).start();
  }, [index, segment, offset]);

  return (
    <Glass style={styles.segmented} interactive dark={dark}>
      <Animated.View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={styles.segmentRow}
        accessibilityRole="tablist"
      >
        {segment > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.indicator,
              !dark && styles.indicatorLight,
              { width: segment, transform: [{ translateX: offset }] },
            ]}
          />
        )}
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => onChange(option.value)}
              style={styles.segment}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  { color: ink.soft },
                  selected && [styles.segmentLabelSelected, { color: ink.text }],
                ]}
                numberOfLines={1}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </Animated.View>
    </Glass>
  );
}

export function GlassIconButton({
  icon,
  label,
  onPress,
  selected,
  dark = true,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  selected?: boolean;
  dark?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress}>
      <Glass style={styles.iconButton} interactive dark={dark}>
        <Ionicons name={icon} size={22} color={selected ? '#1ed760' : glassInk(dark).text} />
      </Glass>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: 'rgba(36, 36, 40, 0.82)',
  },
  fallbackLight: {
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
  },
  segmented: {
    borderRadius: 26,
    padding: PADDING,
  },
  segmentRow: {
    flexDirection: 'row',
    height: 44,
  },
  indicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
  },
  indicatorLight: {
    backgroundColor: 'rgba(28, 24, 48, 0.1)',
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segmentLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  segmentLabelSelected: {
    fontWeight: '700',
  },
  iconButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
