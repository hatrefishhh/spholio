import { StyleSheet } from 'react-native';
import { TYPE, type Palette } from './social-theme';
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
      fontSize: 10,
      color: c.accent,
      letterSpacing: 1.5,
      marginBottom: 12,
    },
    brandTitle: {
      fontWeight: "700",
      fontSize: 35,
      color: c.text,
      lineHeight: 50,
    },
    title: {
      ...TYPE.title,
      color: c.text,
    },
    subtitle: {
      fontSize: 13,
      color: c.caption,
      marginTop: 9,
      marginBottom: 24,
    },
    label: {
      fontSize: 12,
      color: c.text,
      marginBottom: 9,
    },
    textField: {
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
      color: c.buttonText,
      fontSize: 14,
    },
    disabledButton: {
      opacity: 0.5,
    },
    switchText: {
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
      paddingHorizontal: 0,
      paddingTop: 28,
      paddingBottom: 32,
      flexGrow: 1,
    },
    headerContent: {
      marginBottom: 2,
      paddingHorizontal: 22,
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
    headingActions: {
      flexDirection: "row",
      gap: 10,
    },
    themeButton: {
      width: 44,
      height: 44,
      backgroundColor: c.card,
      borderRadius: 22,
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
      backgroundColor: c.card,
      color: c.text,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 8,
      padding: 16,
      minHeight: 95,
      fontSize: 14,
      textAlignVertical: "top",
    },
    sectionHeader: {
      fontWeight: "700",
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 16,
    },
    sectionTitle: {
      ...TYPE.section,
      color: c.text,
    },
    sectionCount: {
      fontSize: 12,
      color: c.caption,
    },
    // ------------------------------------
    // POST CARD
    // ------------------------------------
    note: {
      borderRadius: 0,
      padding: 18,
      borderWidth: 0,       
      borderTopWidth: 0.25,    
      borderBottomWidth: 0.25, 
      borderColor: c.border,
      paddingHorizontal: 22,
    },
    noteHeader: {
      fontWeight: "700",
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 10,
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
      fontWeight: "700",
      fontSize: 14,
      color: c.text,
    },
    time: {
      fontSize: 10,
      color: c.muted,
      marginTop: 5,
    },
    noteText: {
      fontSize: 14,
      lineHeight: 25,
      color: c.text,
    },
    likeButton: {
      flexDirection: "row",
      alignItems: "center",
      borderRadius: 8,
      paddingLeft: 0,      
      paddingRight: 13,
      paddingVertical: 4,
      gap: 7,
    },
    likeCount: {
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
      fontSize: 12,
      color: c.muted,
      textAlign: "center",
    },
    // ------------------------------------
    // PROFILE
    // ------------------------------------
    profileCard: {
      borderRadius: 18,
      backgroundColor: c.card,
      alignItems: "center",
      paddingVertical: 24,
      paddingHorizontal: 20,
      marginTop: 22,
    },
    avatarPicker: {
      width: 112,
      height: 112,
    },
    profileAvatar: {
      width: 112,
      height: 112,
      borderRadius: 56,
      backgroundColor: c.accentSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    profileAvatarText: {
      fontSize: 44,
      fontWeight: "700",
      color: c.accentInk,
    },
    profileImage: {
      width: 112,
      height: 112,
      borderRadius: 56,
      backgroundColor: c.accentSoft,
    },
    avatarBadge: {
      position: "absolute",
      right: 2,
      bottom: 2,
      width: 32,
      height: 32,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: c.card,
      backgroundColor: c.accent,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarBusy: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      borderRadius: 56,
      backgroundColor: "rgba(0, 0, 0, 0.45)",
      alignItems: "center",
      justifyContent: "center",
    },
    profileName: {
      fontWeight: "700",
      fontSize: 21,
      lineHeight: 28,
      color: c.text,
      marginTop: 16,
    },
    profileHint: {
      fontSize: 12,
      lineHeight: 16,
      color: c.caption,
      opacity: 0.7,
      textAlign: "center",
      marginTop: 8,
    },
    // ------------------------------------
    // FIXED BOTTOM NAVIGATION
    // ------------------------------------
    bottomNav: {
      flexDirection: "row",
      backgroundColor: c.card,
      borderTopWidth: 1,
      borderTopColor: c.border,
      paddingTop: 10,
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
      fontSize: 11,
      color: c.muted,
    },
    activeTabText: {
      color: c.accent,
      fontWeight: "600",
    },
    composerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 16,
    },
    composerInput: {
      flex: 1, // 使用按鈕以外的剩餘寬度
      minHeight: 44,
      paddingVertical: 10,
      paddingHorizontal: 0,
      fontSize: 14,
      color: c.text,
    },
    publishButton: {
      flexShrink: 0,
      paddingHorizontal: 16,
      paddingVertical: 9,
      borderRadius: 12,
      // No outline: a soft fill marks it as a button.
      backgroundColor: c.elevated,
    },
    publishButtonText: {
      color: c.text,
      fontSize: 14,
      fontWeight: "700",
    },
  });
}
