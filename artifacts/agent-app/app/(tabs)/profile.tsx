import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useGetMe, useListCustomers, useListCollections, useLogout } from "@workspace/api-client-react";
import { useAuthContext } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { logout } = useAuthContext();
  const logoutMutation = useLogout();

  const { data: me, isLoading: meLoading } = useGetMe();
  const { data: customers } = useListCustomers(me?.agentId ? { agentId: me.agentId } : undefined);
  const { data: collections } = useListCollections(me?.agentId ? { agentId: me.agentId } : undefined);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const s = styles(colors);

  const totalCollected = collections?.reduce(
    (sum, c) => sum + Number(c.amount ?? 0),
    0
  ) ?? 0;

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          try {
            await logoutMutation.mutateAsync();
          } catch {
            // ignore API errors on logout
          }
          await logout();
          router.replace("/login");
        },
      },
    ]);
  };

  if (meLoading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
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
        <View style={s.roleBadge}>
          <Feather name="shield" size={12} color={colors.primary} />
          <Text style={s.roleText}>Recovery Agent</Text>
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
            <Feather name="user" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.menuLabel}>Full Name</Text>
            <Text style={s.menuValue}>{me?.name ?? "—"}</Text>
          </View>
        </View>
        <View style={s.menuDivider} />
        <View style={s.menuItem}>
          <View style={s.menuIconBox}>
            <Feather name="at-sign" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.menuLabel}>Username</Text>
            <Text style={s.menuValue}>{me?.username ?? "—"}</Text>
          </View>
        </View>
        <View style={s.menuDivider} />
        <View style={s.menuItem}>
          <View style={s.menuIconBox}>
            <Feather name="tag" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.menuLabel}>Role</Text>
            <Text style={s.menuValue}>Recovery Agent</Text>
          </View>
        </View>
      </View>

      <Text style={s.sectionTitle}>App</Text>
      <View style={s.menuCard}>
        <View style={s.menuItem}>
          <View style={s.menuIconBox}>
            <Feather name="info" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.menuLabel}>Version</Text>
            <Text style={s.menuValue}>1.0.0</Text>
          </View>
        </View>
        <View style={s.menuDivider} />
        <View style={s.menuItem}>
          <View style={s.menuIconBox}>
            <Feather name="shield" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.menuLabel}>Organization</Text>
            <Text style={s.menuValue}>Ayij Microfinance Pvt. Ltd.</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity style={s.logoutButton} onPress={handleLogout} activeOpacity={0.85}>
        <Feather name="log-out" size={18} color={colors.destructive} />
        <Text style={[s.logoutText, { color: colors.destructive }]}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = (colors: ReturnType<typeof useColors>) =>
  StyleSheet.create({
    header: {
      paddingHorizontal: 20,
      marginBottom: 20,
    },
    title: {
      fontSize: 24,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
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
    avatarText: {
      fontSize: 28,
      fontFamily: "Inter_700Bold",
      color: colors.primaryForeground,
    },
    name: {
      fontSize: 20,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
    username: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 4,
    },
    roleBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 10,
      backgroundColor: colors.secondary,
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 20,
    },
    roleText: {
      fontSize: 12,
      fontFamily: "Inter_500Medium",
      color: colors.primary,
    },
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
    statItem: {
      flex: 1,
      alignItems: "center",
      gap: 4,
    },
    statValue: {
      fontSize: 20,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
    statLabel: {
      fontSize: 11,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    statDivider: {
      width: 1,
      height: 32,
      backgroundColor: colors.border,
    },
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
    menuItem: {
      flexDirection: "row",
      alignItems: "center",
      padding: 16,
      gap: 14,
    },
    menuIconBox: {
      width: 36,
      height: 36,
      borderRadius: 9,
      backgroundColor: colors.secondary,
      alignItems: "center",
      justifyContent: "center",
    },
    menuLabel: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    menuValue: {
      fontSize: 15,
      fontFamily: "Inter_500Medium",
      color: colors.foreground,
      marginTop: 1,
    },
    menuDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginLeft: 66,
    },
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
    logoutText: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
    },
  });
