import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Alert,
  Modal,
} from "react-native";
import { useRouter } from "expo-router";
import { FIcon } from "@/components/FIcon";
import * as Haptics from "expo-haptics";
import { useGetMe, useListCustomers, useListCollections, useLogout } from "@workspace/api-client-react";
import { useAuthContext } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { logout, token } = useAuthContext();
  const logoutMutation = useLogout();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [showChangePwd, setShowChangePwd] = useState(false);
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [changingPwd, setChangingPwd] = useState(false);

  const { data: me, isLoading: meLoading } = useGetMe({ query: { enabled: true } as any });
  const { data: customers } = useListCustomers(me?.agentId ? { agentId: me.agentId } : undefined);
  const { data: collections } = useListCollections(me?.agentId ? { agentId: me.agentId } : undefined);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const s = styles(colors);

  const totalCollected =
    collections?.reduce((sum, c) => sum + Number(c.amount ?? 0), 0) ?? 0;

  const roleLabel =
    me?.role === "admin" ? "Administrator" :
    (me?.role as string) === "hr" ? "HR Manager" :
    "Recovery Agent";

  const changePassword = async () => {
    if (!currentPwd || !newPwd || !confirmPwd) {
      Alert.alert("Error", "All fields are required.");
      return;
    }
    if (newPwd !== confirmPwd) {
      Alert.alert("Error", "New passwords don't match.");
      return;
    }
    if (newPwd.length < 6) {
      Alert.alert("Error", "New password must be at least 6 characters.");
      return;
    }
    setChangingPwd(true);
    try {
      const domain = process.env.EXPO_PUBLIC_DOMAIN ?? "";
      const res = await fetch(`${domain}/api/me/password`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ currentPassword: currentPwd, newPassword: newPwd }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as any).error || "Failed");
      Alert.alert("Success", "Password changed successfully.");
      setShowChangePwd(false);
      setCurrentPwd(""); setNewPwd(""); setConfirmPwd("");
    } catch (e: any) {
      Alert.alert("Error", e.message || "Could not change password. Check current password.");
    } finally {
      setChangingPwd(false);
    }
  };

  const doLogout = async () => {
    setLoggingOut(true);
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {}
    try {
      await logoutMutation.mutateAsync(undefined);
    } catch {}
    await logout();
    router.replace("/login");
  };

  const handleLogout = () => {
    if (Platform.OS === "web") {
      setShowLogoutConfirm(true);
    } else {
      Alert.alert("Logout", "Are you sure you want to logout?", [
        { text: "Cancel", style: "cancel" },
        { text: "Logout", style: "destructive", onPress: doLogout },
      ]);
    }
  };

  if (meLoading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: bottomPad + 32 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.header}>
          <Text style={s.title}>Profile</Text>
        </View>

        <View style={s.profileCard}>
          <View style={s.avatarLarge}>
            <Text style={s.avatarText}>{(me?.name ?? "A")[0].toUpperCase()}</Text>
          </View>
          <Text style={s.name}>{me?.name ?? "Agent"}</Text>
          <Text style={s.username}>@{me?.username}</Text>
          <View style={s.idBadge}>
            <FIcon name="credit-card" size={12} color={colors.primary} />
            <Text style={s.idText}>ID: {me?.username?.toUpperCase() ?? "—"}</Text>
          </View>
          <View style={s.roleBadge}>
            <FIcon name="shield" size={12} color={colors.primary} />
            <Text style={s.roleText}>{roleLabel}</Text>
          </View>
        </View>

        <View style={s.statsRow}>
          <View style={s.statItem}>
            <Text style={s.statValue}>{customers?.length ?? 0}</Text>
            <Text style={s.statLabel}>Customers</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text style={s.statValue}>{collections?.length ?? 0}</Text>
            <Text style={s.statLabel}>Collections</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text style={s.statValue}>₹{(totalCollected / 1000).toFixed(0)}K</Text>
            <Text style={s.statLabel}>Recovered</Text>
          </View>
        </View>

        <Text style={s.sectionTitle}>Account</Text>
        <View style={s.menuCard}>
          <View style={s.menuItem}>
            <View style={s.menuIconBox}>
              <FIcon name="user" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.menuLabel}>Full Name</Text>
              <Text style={s.menuValue}>{me?.name ?? "—"}</Text>
            </View>
          </View>
          <View style={s.menuDivider} />
          <View style={s.menuItem}>
            <View style={s.menuIconBox}>
              <FIcon name="at-sign" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.menuLabel}>Username / Login ID</Text>
              <Text style={s.menuValue}>{me?.username ?? "—"}</Text>
            </View>
          </View>
          <View style={s.menuDivider} />
          <View style={s.menuItem}>
            <View style={s.menuIconBox}>
              <FIcon name="tag" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.menuLabel}>Role</Text>
              <Text style={s.menuValue}>{roleLabel}</Text>
            </View>
          </View>
          <View style={s.menuDivider} />
          <TouchableOpacity style={s.menuItem} onPress={() => setShowChangePwd(true)} activeOpacity={0.7}>
            <View style={s.menuIconBox}>
              <FIcon name="lock" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.menuLabel}>Security</Text>
              <Text style={s.menuValue}>Change Password</Text>
            </View>
            <FIcon name="chevron-right" size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        <Text style={s.sectionTitle}>App</Text>
        <View style={s.menuCard}>
          <View style={s.menuItem}>
            <View style={s.menuIconBox}>
              <FIcon name="info" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.menuLabel}>Version</Text>
              <Text style={s.menuValue}>1.0.0</Text>
            </View>
          </View>
          <View style={s.menuDivider} />
          <View style={s.menuItem}>
            <View style={s.menuIconBox}>
              <FIcon name="shield" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.menuLabel}>Organization</Text>
              <Text style={s.menuValue}>Ayij Microfinance Pvt. Ltd.</Text>
            </View>
          </View>
          <View style={s.menuDivider} />
          <TouchableOpacity
            style={s.menuItem}
            onPress={() => router.push("/privacy-policy")}
            activeOpacity={0.7}
          >
            <View style={s.menuIconBox}>
              <FIcon name="file-text" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.menuLabel}>Legal</Text>
              <Text style={s.menuValue}>Privacy Policy</Text>
            </View>
            <FIcon name="chevron-right" size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[s.logoutButton, loggingOut && { opacity: 0.6 }]}
          onPress={handleLogout}
          activeOpacity={0.85}
          disabled={loggingOut}
        >
          {loggingOut ? (
            <ActivityIndicator size="small" color={colors.destructive} />
          ) : (
            <FIcon name="log-out" size={18} color={colors.destructive} />
          )}
          <Text style={[s.logoutText, { color: colors.destructive }]}>
            {loggingOut ? "Logging out..." : "Logout"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Web logout confirmation modal */}
      {Platform.OS === "web" && (
        <Modal
          visible={showLogoutConfirm}
          transparent
          animationType="fade"
          onRequestClose={() => setShowLogoutConfirm(false)}
        >
          <View style={s.modalOverlay}>
            <View style={[s.modalBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <FIcon name="log-out" size={32} color={colors.destructive} style={{ marginBottom: 12 }} />
              <Text style={[s.modalTitle, { color: colors.foreground }]}>Logout</Text>
              <Text style={[s.modalMsg, { color: colors.mutedForeground }]}>
                Are you sure you want to logout?
              </Text>
              <View style={s.modalActions}>
                <TouchableOpacity
                  style={[s.modalBtn, { backgroundColor: colors.muted }]}
                  onPress={() => setShowLogoutConfirm(false)}
                >
                  <Text style={[s.modalBtnText, { color: colors.foreground }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.modalBtn, { backgroundColor: colors.destructive }]}
                  onPress={() => {
                    setShowLogoutConfirm(false);
                    doLogout();
                  }}
                >
                  <Text style={[s.modalBtnText, { color: "#fff" }]}>Logout</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* Change Password Modal */}
      <Modal
        visible={showChangePwd}
        transparent
        animationType="slide"
        onRequestClose={() => setShowChangePwd(false)}
      >
        <View style={s.modalOverlay}>
          <View style={[s.modalBox, { backgroundColor: colors.card, borderColor: colors.border, width: 340 }]}>
            <FIcon name="lock" size={28} color={colors.primary} style={{ marginBottom: 12 }} />
            <Text style={[s.modalTitle, { color: colors.foreground }]}>Change Password</Text>
            <View style={{ width: "100%", gap: 12, marginBottom: 20 }}>
              <View>
                <Text style={{ fontSize: 12, fontFamily: "Inter_500Medium", color: colors.mutedForeground, marginBottom: 6 }}>Current Password</Text>
                <TextInput
                  style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, height: 44, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground, backgroundColor: colors.background }}
                  placeholder="Enter current password"
                  placeholderTextColor={colors.mutedForeground}
                  value={currentPwd}
                  onChangeText={setCurrentPwd}
                  secureTextEntry
                  autoCapitalize="none"
                />
              </View>
              <View>
                <Text style={{ fontSize: 12, fontFamily: "Inter_500Medium", color: colors.mutedForeground, marginBottom: 6 }}>New Password</Text>
                <TextInput
                  style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, height: 44, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground, backgroundColor: colors.background }}
                  placeholder="Min 6 characters"
                  placeholderTextColor={colors.mutedForeground}
                  value={newPwd}
                  onChangeText={setNewPwd}
                  secureTextEntry
                  autoCapitalize="none"
                />
              </View>
              <View>
                <Text style={{ fontSize: 12, fontFamily: "Inter_500Medium", color: colors.mutedForeground, marginBottom: 6 }}>Confirm New Password</Text>
                <TextInput
                  style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, height: 44, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground, backgroundColor: colors.background }}
                  placeholder="Repeat new password"
                  placeholderTextColor={colors.mutedForeground}
                  value={confirmPwd}
                  onChangeText={setConfirmPwd}
                  secureTextEntry
                  autoCapitalize="none"
                />
              </View>
            </View>
            <View style={s.modalActions}>
              <TouchableOpacity
                style={[s.modalBtn, { backgroundColor: colors.muted }]}
                onPress={() => { setShowChangePwd(false); setCurrentPwd(""); setNewPwd(""); setConfirmPwd(""); }}
                disabled={changingPwd}
              >
                <Text style={[s.modalBtnText, { color: colors.foreground }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.modalBtn, { backgroundColor: colors.primary, opacity: changingPwd ? 0.6 : 1 }]}
                onPress={changePassword}
                disabled={changingPwd}
              >
                <Text style={[s.modalBtnText, { color: colors.primaryForeground }]}>
                  {changingPwd ? "Saving…" : "Update"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = (colors: ReturnType<typeof useColors>) =>
  StyleSheet.create({
    header: { paddingHorizontal: 20, marginBottom: 20 },
    title: { fontSize: 24, fontFamily: "Inter_700Bold", color: colors.foreground },
    profileCard: {
      marginHorizontal: 20,
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 24,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 16,
    },
    avatarLarge: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 12,
    },
    avatarText: { fontSize: 28, fontFamily: "Inter_700Bold", color: colors.primaryForeground },
    name: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground },
    username: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 4 },
    idBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 8,
      backgroundColor: colors.muted,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
    },
    idText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    roleBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 8,
      backgroundColor: colors.secondary,
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 20,
    },
    roleText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.primary },
    statsRow: {
      flexDirection: "row",
      marginHorizontal: 20,
      marginBottom: 24,
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    statItem: { flex: 1, alignItems: "center", gap: 4 },
    statValue: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground },
    statLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    statDivider: { width: 1, height: 32, backgroundColor: colors.border },
    sectionTitle: {
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
      color: colors.mutedForeground,
      paddingHorizontal: 20,
      marginBottom: 8,
      textTransform: "uppercase",
      letterSpacing: 1,
    },
    menuCard: {
      marginHorizontal: 20,
      marginBottom: 20,
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    menuItem: { flexDirection: "row", alignItems: "center", padding: 16, gap: 14 },
    menuIconBox: {
      width: 36,
      height: 36,
      borderRadius: 9,
      backgroundColor: colors.secondary,
      alignItems: "center",
      justifyContent: "center",
    },
    menuLabel: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    menuValue: { fontSize: 15, fontFamily: "Inter_500Medium", color: colors.foreground, marginTop: 1 },
    menuDivider: { height: 1, backgroundColor: colors.border, marginLeft: 66 },
    logoutButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      marginHorizontal: 20,
      padding: 16,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.destructive,
      backgroundColor: colors.card,
    },
    logoutText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.45)",
      alignItems: "center",
      justifyContent: "center",
    },
    modalBox: {
      width: 300,
      borderRadius: 16,
      borderWidth: 1,
      padding: 24,
      alignItems: "center",
    },
    modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold", marginBottom: 8 },
    modalMsg: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", marginBottom: 20 },
    modalActions: { flexDirection: "row", gap: 12, width: "100%" },
    modalBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 10,
      alignItems: "center",
    },
    modalBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  });
