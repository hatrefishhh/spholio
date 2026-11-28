import { StyleSheet } from 'react-native';
import { type Palette } from './social-theme';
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
      fontWeight: "700",
      fontSize: 28,
      lineHeight: 41,
      color: c.text,
    },
    subtitle: {
      fontSize: 13,
      color: c.muted,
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
      paddingTop: 22,
      paddingBottom: 30,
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
      fontWeight: "700",
      fontSize: 19,
      color: c.text,
    },
    sectionCount: {
      fontSize: 11,
      color: c.muted,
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
      fontWeight: "700",
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 8,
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
      fontSize: 12,
      color: c.accent,
      marginBottom: 14,
    },
    profileName: {
      fontWeight: "700",
      fontSize: 21,
      color: c.text,
    },
    profileEmail: {
      fontSize: 11,
      color: c.muted,
      marginTop: 6,
    },
    profileCount: {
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
      fontSize: 11,
      color: c.muted,
    },
    activeTabText: {
      color: c.accent,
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
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: "transparent",
    },
    publishButtonText: {
      color: c.text,
      fontSize: 14,
      fontWeight: "700",
    },
  });
}
