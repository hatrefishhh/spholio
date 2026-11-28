import { StyleSheet } from 'react-native';
import { FONTS, type Palette } from './social-theme';
export function createStyles(c: Palette) {
  return StyleSheet.create({
    center: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: c.background,
      padding: 24,
    },
    errorText: {
      color: c.text,
      fontSize: 14,
      textAlign: "center",
    },
    container: {
      flex: 1,
      backgroundColor: c.background,
    },
    // ------------------------------------
    // AUTH
    // ------------------------------------
    authContent: {
      flexGrow: 1,
      justifyContent: "center",
      padding: 28,
    },
    authThemeRow: {
      flexDirection: "row",
      justifyContent: "flex-end",
      marginBottom: 28,
    },
    form: {
      marginTop: 25,
    },
    eyebrow: {
      fontFamily: FONTS.semibold,
      fontSize: 10,
      color: c.accent,
      letterSpacing: 1.5,
      marginBottom: 12,
    },
    brandTitle: {
      fontFamily: FONTS.bold,
      fontSize: 35,
      color: c.text,
      lineHeight: 50,
    },
    title: {
      fontFamily: FONTS.bold,
      fontSize: 28,
      lineHeight: 41,
      color: c.text,
    },
    subtitle: {
      fontFamily: FONTS.regular,
      fontSize: 13,
      color: c.muted,
      marginTop: 9,
      marginBottom: 24,
    },
    label: {
      fontFamily: FONTS.semibold,
      fontSize: 12,
      color: c.text,
      marginBottom: 9,
    },
    textField: {
      fontFamily: FONTS.regular,
      backgroundColor: c.card,
      color: c.text,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 12,
      padding: 15,
      fontSize: 14,
      marginBottom: 20,
    },
    primaryButton: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 10,
      backgroundColor: c.button,
      borderRadius: 12,
      padding: 16,
      marginTop: 10,
      marginBottom: 16,
    },
    primaryButtonText: {
      fontFamily: FONTS.semibold,
      color: c.buttonText,
      fontSize: 14,
    },
    disabledButton: {
      opacity: 0.5,
    },
    switchText: {
      fontFamily: FONTS.regular,
      color: c.accent,
      fontSize: 12,
      textAlign: "center",
      marginTop: 8,
    },
    // ------------------------------------
    // FULL-PAGE SCROLL
    // ------------------------------------
    list: {
      flex: 1,
    },
    listContent: {
      paddingHorizontal: 22,
      paddingTop: 22,
      paddingBottom: 30,
      flexGrow: 1,
    },
    headerContent: {
      marginBottom: 2,
    },
    headingRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: 12,
    },
    headingText: {
      flex: 1,
    },
    themeButton: {
      width: 42,
      height: 42,
      backgroundColor: c.card,
      borderRadius: 21,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: "center",
      justifyContent: "center",
    },
    // ------------------------------------
    // POST COMPOSER
    // ------------------------------------
    composer: {
      marginBottom: 12,
    },
    postInput: {
      fontFamily: FONTS.regular,
      backgroundColor: c.card,
      color: c.text,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      padding: 16,
      minHeight: 95,
      fontSize: 14,
      textAlignVertical: "top",
    },
    sectionHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 16,
    },
    sectionTitle: {
      fontFamily: FONTS.bold,
      fontSize: 19,
      color: c.text,
    },
    sectionCount: {
      fontFamily: FONTS.regular,
      fontSize: 11,
      color: c.muted,
    },
    // ------------------------------------
    // POST CARD
    // ------------------------------------
    note: {
      backgroundColor: c.card,
      borderRadius: 16,
      padding: 18,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: c.border,
    },
    noteHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 16,
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.accentSoft,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    avatarText: {
      fontFamily: FONTS.bold,
      fontSize: 17,
      color: c.accent,
    },
    avatarImage: {
      width: 40,
      height: 40,
      borderRadius: 20,
      marginRight: 12,
      backgroundColor: c.accentSoft,
    },
    authorInfo: {
      flex: 1,
    },
    authorName: {
      fontFamily: FONTS.semibold,
      fontSize: 14,
      color: c.text,
    },
    time: {
      fontFamily: FONTS.regular,
      fontSize: 10,
      color: c.muted,
      marginTop: 5,
    },
    noteText: {
      fontFamily: FONTS.regular,
      fontSize: 14,
      lineHeight: 25,
      color: c.text,
    },
    noteFooter: {
      flexDirection: "row",
      marginTop: 18,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: c.border,
    },
    likeButton: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: c.background,
      borderRadius: 22,
      paddingHorizontal: 13,
      paddingVertical: 8,
      gap: 7,
    },
    likedButton: {
      backgroundColor: c.heartSoft,
    },
    likeCount: {
      fontFamily: FONTS.semibold,
      fontSize: 12,
      color: c.muted,
    },
    likedText: {
      color: c.heart,
    },
    emptyContainer: {
      alignItems: "center",
      paddingVertical: 45,
      gap: 15,
    },
    empty: {
      fontFamily: FONTS.regular,
      fontSize: 12,
      color: c.muted,
      textAlign: "center",
    },
    // ------------------------------------
    // PROFILE
    // ------------------------------------
    profileCard: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 18,
      alignItems: "center",
      padding: 24,
      marginTop: 22,
      marginBottom: 25,
    },
    profileAvatar: {
      width: 70,
      height: 70,
      borderRadius: 35,
      backgroundColor: c.accentSoft,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 14,
    },
    profileAvatarText: {
      fontFamily: FONTS.bold,
      fontSize: 30,
      color: c.accent,
    },
    avatarPicker: {
      alignItems: "center",
    },
    profileImage: {
      width: 70,
      height: 70,
      borderRadius: 35,
      marginBottom: 14,
      backgroundColor: c.accentSoft,
    },
    changePhotoText: {
      fontFamily: FONTS.semibold,
      fontSize: 12,
      color: c.accent,
      marginBottom: 14,
    },
    profileName: {
      fontFamily: FONTS.bold,
      fontSize: 21,
      color: c.text,
    },
    profileEmail: {
      fontFamily: FONTS.regular,
      fontSize: 11,
      color: c.muted,
      marginTop: 6,
    },
    profileCount: {
      fontFamily: FONTS.regular,
      fontSize: 12,
      color: c.muted,
      marginTop: 18,
      marginBottom: 16,
    },
    logoutButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      paddingVertical: 7,
    },
    logoutText: {
      fontFamily: FONTS.semibold,
      fontSize: 12,
      color: c.heart,
    },
    // ------------------------------------
    // FIXED BOTTOM NAVIGATION
    // ------------------------------------
    bottomNav: {
      flexDirection: "row",
      backgroundColor: c.card,
      borderTopWidth: 1,
      borderTopColor: c.border,
      paddingTop: 12,
      paddingBottom: 8,
    },
    tabButton: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      paddingVertical: 5,
    },
    tabText: {
      fontFamily: FONTS.regular,
      fontSize: 11,
      color: c.muted,
    },
    activeTabText: {
      fontFamily: FONTS.semibold,
      color: c.accent,
    },
  });
}
