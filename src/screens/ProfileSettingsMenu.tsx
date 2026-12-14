import type { SpotifyProfile } from '@/features/music-api/SpotifyConnection';
import type { ThemeProps } from '@/types/social';
import { Ionicons } from '@expo/vector-icons';
import { type ComponentProps, type ComponentRef, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

type Props = Pick<ThemeProps, 'colors' | 'styles'> & {
  spotify: SpotifyProfile;
  logout: () => void | Promise<void>;
};

// Where the menu opens: just under the gear, lined up with its right edge.
type Anchor = { top: number; right: number };

// The gear beside the theme toggle on Profile. It opens a small menu under
// itself with the Spotify connection and sign out; tapping an item runs it.
export function ProfileSettingsMenu({ spotify, logout, colors, styles }: Props) {
  const button = useRef<ComponentRef<typeof View>>(null);
  const { width } = useWindowDimensions();
  const [anchor, setAnchor] = useState<Anchor | null>(null);

  const open = () => {
    button.current?.measureInWindow((x, y, w, h) => {
      setAnchor({ top: y + h + 8, right: Math.max(12, width - (x + w)) });
    });
  };
  const close = () => setAnchor(null);
  const run = (action: () => void) => {
    close();
    action();
  };

  const { status, busy } = spotify;
  const spotifyTitle = busy
    ? 'Opening…'
    : status?.connected
      ? 'Reconnect Spotify'
      : 'Connect to Spotify';
  const spotifyNote =
    status === null
      ? 'Checking Spotify…'
      : status.reconnect
        ? 'Authorization expired'
        : status.connected
          ? `Linked: ${status.displayName || 'Spotify'}`
          : 'Not connected';

  return (
    <>
      <View ref={button} collapsable={false}>
        <TouchableOpacity
          style={styles.themeButton}
          onPress={open}
          accessibilityRole="button"
          accessibilityLabel="Settings"
        >
          <Ionicons name="settings-outline" size={20} color={colors.accent} />
        </TouchableOpacity>
      </View>

      <Modal
        visible={anchor !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={close}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Close settings"
        />

        {anchor && (
          <View
            style={[
              menu.panel,
              {
                top: anchor.top,
                right: anchor.right,
                backgroundColor: colors.card,
              },
            ]}
          >
            <MenuItem
              icon="musical-notes-outline"
              iconColor={colors.spotify}
              title={spotifyTitle}
              note={spotifyNote}
              disabled={busy}
              onPress={() => run(() => void spotify.connect())}
              colors={colors}
            />
            <View style={[menu.divider, { backgroundColor: colors.border }]} />
            <MenuItem
              icon="log-out-outline"
              iconColor={colors.danger}
              title="Sign out"
              titleColor={colors.danger}
              onPress={() => run(() => void logout())}
              colors={colors}
            />
          </View>
        )}
      </Modal>
    </>
  );
}

function MenuItem({
  icon,
  iconColor,
  title,
  titleColor,
  note,
  disabled,
  onPress,
  colors,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  iconColor: string;
  title: string;
  titleColor?: string;
  note?: string;
  disabled?: boolean;
  onPress: () => void;
  colors: ThemeProps['colors'];
}) {
  return (
    <TouchableOpacity
      style={[menu.item, disabled && menu.disabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
    >
      <Ionicons name={icon} size={20} color={iconColor} />
      <View style={menu.itemText}>
        <Text style={[menu.itemTitle, { color: titleColor ?? colors.text }]}>{title}</Text>
        {!!note && (
          <Text style={[menu.itemNote, { color: colors.caption }]} numberOfLines={1}>
            {note}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const menu = StyleSheet.create({
  panel: {
    position: 'absolute',
    minWidth: 230,
    maxWidth: 290,
    borderRadius: 16,
    paddingVertical: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  disabled: {
    opacity: 0.5,
  },
  itemText: {
    flexShrink: 1,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  itemNote: {
    fontSize: 12,
    marginTop: 2,
    opacity: 0.7,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 16,
  },
});
