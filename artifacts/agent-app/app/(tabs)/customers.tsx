import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useGetMe, useListCustomers } from "@workspace/api-client-react";
import type { Customer } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { useSafeAreaInsets } from "react-native-safe-area-context";

function StatusBadge({ status, colors }: { status: string; colors: ReturnType<typeof useColors> }) {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    active: { bg: colors.successLight, color: colors.success, label: "Active" },
    overdue: { bg: colors.overdueLight, color: colors.overdue, label: "Overdue" },
    closed: { bg: colors.muted, color: colors.mutedForeground, label: "Closed" },
  };
  const s = map[status] ?? map.active;
  return (
    <View style={{ backgroundColor: s.bg, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={{ fontSize: 11, fontFamily: "Inter_500Medium", color: s.color }}>{s.label}</Text>
    </View>
  );
}

function CustomerItem({
  item,
  colors,
  onPress,
}: {
  item: Customer;
  colors: ReturnType<typeof useColors>;
  onPress: () => void;
}) {
  const s = itemStyles(colors);
  return (
    <TouchableOpacity style={s.card} onPress={onPress} activeOpacity={0.8}>
      <View style={s.row}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>{item.name[0].toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={s.nameRow}>
            <Text style={s.name} numberOfLines={1}>
              {item.name}
            </Text>
            <StatusBadge status={item.status} colors={colors} />
          </View>
          <Text style={s.loanId}>{item.loanId}</Text>
          <Text style={s.mobile}>{item.mobile}</Text>
        </View>
        <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
      </View>
      <View style={s.footer}>
        <View style={s.stat}>
          <Text style={s.statLabel}>Loan</Text>
          <Text style={s.statValue}>₹{Number(item.loanAmount).toLocaleString("en-IN")}</Text>
        </View>
        <View style={s.divider} />
        <View style={s.stat}>
          <Text style={s.statLabel}>EMI</Text>
          <Text style={s.statValue}>₹{Number(item.emiAmount).toLocaleString("en-IN")}</Text>
        </View>
        <View style={s.divider} />
        <View style={s.stat}>
          <Text style={s.statLabel}>Paid</Text>
          <Text style={[s.statValue, { color: colors.success }]}>{item.paidEmis}/{item.totalEmis}</Text>
        </View>
        {(item.overdueEmis ?? 0) > 0 && (
          <>
            <View style={s.divider} />
            <View style={s.stat}>
              <Text style={s.statLabel}>Overdue</Text>
              <Text style={[s.statValue, { color: colors.overdue }]}>{item.overdueEmis}</Text>
            </View>
          </>
        )}
      </View>
    </TouchableOpacity>
  );
}

const itemStyles = (colors: ReturnType<typeof useColors>) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 16,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginBottom: 12,
    },
    avatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.secondary,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarText: {
      fontSize: 18,
      fontFamily: "Inter_700Bold",
      color: colors.primary,
    },
    nameRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      flexWrap: "wrap",
    },
    name: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
      flex: 1,
    },
    loanId: {
      fontSize: 12,
      fontFamily: "Inter_500Medium",
      color: colors.primary,
      marginTop: 2,
    },
    mobile: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 1,
    },
    footer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.muted,
      borderRadius: 8,
      padding: 10,
    },
    stat: {
      flex: 1,
      alignItems: "center",
      gap: 2,
    },
    statLabel: {
      fontSize: 10,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    statValue: {
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    divider: {
      width: 1,
      height: 24,
      backgroundColor: colors.border,
    },
  });

export default function CustomersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [search, setSearch] = useState("");

  const { data: me } = useGetMe();
  const isHr = (me?.role as string) === "hr" || (me?.role as string) === "admin";
  const { data: customers, isLoading, refetch } = useListCustomers(
    me?.agentId ? { agentId: me.agentId } : undefined
  );

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const s = styles(colors);

  const filtered = customers?.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.loanId.toLowerCase().includes(q) ||
      c.mobile.includes(q)
    );
  }) ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[s.header, { paddingTop: topPad + 16 }]}>
        <Text style={s.title}>{isHr ? "All Customers" : "My Customers"}</Text>
        {customers && (
          <View style={s.countBadge}>
            <Text style={s.countText}>{customers.length}</Text>
          </View>
        )}
      </View>

      <View style={s.searchWrapper}>
        <Feather name="search" size={16} color={colors.mutedForeground} />
        <TextInput
          style={s.searchInput}
          placeholder="Search name, loan ID, mobile..."
          placeholderTextColor={colors.mutedForeground}
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Feather name="x" size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={s.list}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />
          }
          renderItem={({ item }) => (
            <CustomerItem
              item={item}
              colors={colors}
              onPress={() => router.push(`/customer/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            <View style={s.empty}>
              <Feather name="users" size={40} color={colors.mutedForeground} />
              <Text style={s.emptyTitle}>No customers found</Text>
              <Text style={s.emptyText}>
                {search ? "Try adjusting your search." : "No customers are assigned to you yet."}
              </Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = (colors: ReturnType<typeof useColors>) =>
  StyleSheet.create({
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingBottom: 12,
      gap: 10,
    },
    title: {
      fontSize: 24,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
    countBadge: {
      backgroundColor: colors.secondary,
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 3,
    },
    countText: {
      fontSize: 14,
      fontFamily: "Inter_600SemiBold",
      color: colors.primary,
    },
    searchWrapper: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginHorizontal: 20,
      marginBottom: 16,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    searchInput: {
      flex: 1,
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
    },
    list: {
      paddingHorizontal: 20,
      paddingBottom: 100,
    },
    empty: {
      alignItems: "center",
      paddingTop: 60,
      gap: 10,
    },
    emptyTitle: {
      fontSize: 18,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    emptyText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      textAlign: "center",
      paddingHorizontal: 40,
    },
  });
