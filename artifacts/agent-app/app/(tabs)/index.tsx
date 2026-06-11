import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useGetMe, useListOverdueEmis, useListCustomers, useGetDashboardSummary } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { useSafeAreaInsets } from "react-native-safe-area-context";

function StatCard({
  label,
  value,
  icon,
  color,
  bg,
  colors,
}: {
  label: string;
  value: string | number;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  bg: string;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={[cardStyles.root, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[cardStyles.iconBox, { backgroundColor: bg }]}>
        <Feather name={icon} size={20} color={color} />
      </View>
      <Text style={[cardStyles.value, { color: colors.foreground }]}>{value}</Text>
      <Text style={[cardStyles.label, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

const cardStyles = StyleSheet.create({
  root: {
    flex: 1,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    alignItems: "flex-start",
    minWidth: 0,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  value: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    marginBottom: 2,
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { data: me } = useGetMe();
  const { data: summary, refetch: refetchSummary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: overdueEmis, refetch: refetchOverdue, isLoading: overdueLoading } = useListOverdueEmis();
  const { data: myCustomers, refetch: refetchCustomers } = useListCustomers(
    me?.agentId ? { agentId: me.agentId } : undefined
  );

  const isRefreshing = summaryLoading || overdueLoading;
  const onRefresh = () => {
    refetchSummary();
    refetchOverdue();
    refetchCustomers();
  };

  const myOverdue = overdueEmis?.filter(
    (e) => myCustomers?.some((c) => c.id === e.customerId)
  ) ?? [];

  const todayStr = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const s = styles(colors);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: 100 }}
      refreshControl={
        <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
      showsVerticalScrollIndicator={false}
    >
      <View style={s.header}>
        <View>
          <Text style={s.greetingText}>{greeting()},</Text>
          <Text style={s.agentName}>{me?.name ?? "Agent"}</Text>
          <Text style={s.dateText}>{todayStr}</Text>
        </View>
        <View style={s.avatarBox}>
          <Text style={s.avatarText}>{(me?.name ?? "A")[0].toUpperCase()}</Text>
        </View>
      </View>

      <Text style={s.sectionTitle}>Overview</Text>
      {summaryLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
      ) : (
        <View style={s.statsRow}>
          <StatCard
            label="Total Customers"
            value={myCustomers?.length ?? 0}
            icon="users"
            color={colors.primary}
            bg={colors.secondary}
            colors={colors}
          />
          <StatCard
            label="Overdue EMIs"
            value={myOverdue.length}
            icon="alert-circle"
            color={colors.overdue}
            bg={colors.overdueLight}
            colors={colors}
          />
        </View>
      )}

      <View style={s.sectionHeader}>
        <Text style={s.sectionTitle}>Overdue EMIs</Text>
        {myOverdue.length > 0 && (
          <View style={s.badge}>
            <Text style={s.badgeText}>{myOverdue.length}</Text>
          </View>
        )}
      </View>

      {overdueLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
      ) : myOverdue.length === 0 ? (
        <View style={s.emptyCard}>
          <Feather name="check-circle" size={32} color={colors.success} />
          <Text style={s.emptyTitle}>All clear!</Text>
          <Text style={s.emptyText}>No overdue EMIs for your customers.</Text>
        </View>
      ) : (
        myOverdue.slice(0, 10).map((emi) => (
          <TouchableOpacity
            key={emi.id}
            style={s.overdueCard}
            onPress={() => router.push(`/customer/${emi.customerId}`)}
            activeOpacity={0.8}
          >
            <View style={s.overdueLeft}>
              <View style={[s.overdueIconBox, { backgroundColor: colors.overdueLight }]}>
                <Feather name="alert-triangle" size={18} color={colors.overdue} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.overdueName} numberOfLines={1}>{emi.customerName}</Text>
                <Text style={s.overdueDetail}>
                  EMI #{emi.emiNumber} · {emi.loanId}
                </Text>
                {emi.daysOverdue != null && (
                  <Text style={s.overduedays}>{emi.daysOverdue} days overdue</Text>
                )}
              </View>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={s.overdueAmount}>₹{Number(emi.amount).toLocaleString("en-IN")}</Text>
              <Text style={s.overdueDate}>{new Date(emi.dueDate).toLocaleDateString("en-IN")}</Text>
            </View>
          </TouchableOpacity>
        ))
      )}

      <View style={s.sectionHeader}>
        <Text style={s.sectionTitle}>Quick Actions</Text>
      </View>
      <View style={s.quickActions}>
        <TouchableOpacity
          style={[s.quickAction, { backgroundColor: colors.secondary }]}
          onPress={() => router.push("/(tabs)/customers")}
          activeOpacity={0.8}
        >
          <Feather name="users" size={22} color={colors.primary} />
          <Text style={[s.quickActionText, { color: colors.primary }]}>My Customers</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.quickAction, { backgroundColor: colors.secondary }]}
          onPress={() => router.push("/(tabs)/collections")}
          activeOpacity={0.8}
        >
          <Text style={{ fontSize: 22, color: colors.primary, fontWeight: "700", lineHeight: 26 }}>₹</Text>
          <Text style={[s.quickActionText, { color: colors.primary }]}>Collections</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = (colors: ReturnType<typeof useColors>) =>
  StyleSheet.create({
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      paddingHorizontal: 20,
      marginBottom: 24,
    },
    greetingText: {
      fontSize: 16,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    agentName: {
      fontSize: 24,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
      marginTop: 2,
    },
    dateText: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 4,
    },
    avatarBox: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarText: {
      fontSize: 20,
      fontFamily: "Inter_700Bold",
      color: colors.primaryForeground,
    },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 20,
      marginBottom: 12,
      gap: 8,
    },
    sectionTitle: {
      fontSize: 17,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
      paddingHorizontal: 20,
      marginBottom: 12,
    },
    statsRow: {
      flexDirection: "row",
      paddingHorizontal: 20,
      gap: 12,
      marginBottom: 28,
    },
    badge: {
      backgroundColor: colors.overdue,
      borderRadius: 10,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    badgeText: {
      color: "#fff",
      fontSize: 12,
      fontFamily: "Inter_600SemiBold",
    },
    overdueCard: {
      marginHorizontal: 20,
      marginBottom: 10,
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 14,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    overdueLeft: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
      gap: 12,
    },
    overdueIconBox: {
      width: 40,
      height: 40,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    overdueName: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    overdueDetail: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 2,
    },
    overduedays: {
      fontSize: 11,
      fontFamily: "Inter_500Medium",
      color: colors.overdue,
      marginTop: 2,
    },
    overdueAmount: {
      fontSize: 16,
      fontFamily: "Inter_700Bold",
      color: colors.overdue,
    },
    overdueDate: {
      fontSize: 11,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 2,
    },
    emptyCard: {
      marginHorizontal: 20,
      marginBottom: 20,
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 28,
      alignItems: "center",
      gap: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    emptyTitle: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    emptyText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      textAlign: "center",
    },
    quickActions: {
      flexDirection: "row",
      paddingHorizontal: 20,
      gap: 12,
      marginBottom: 20,
    },
    quickAction: {
      flex: 1,
      borderRadius: 14,
      padding: 18,
      alignItems: "center",
      gap: 8,
    },
    quickActionText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
    },
  });
