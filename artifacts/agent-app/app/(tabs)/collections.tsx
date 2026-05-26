import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useGetMe, useListCollections } from "@workspace/api-client-react";
import type { Collection } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { useSafeAreaInsets } from "react-native-safe-area-context";

function CollectionItem({ item, colors }: { item: Collection; colors: ReturnType<typeof useColors> }) {
  const s = itemStyles(colors);
  const collectedAt = item.collectedAt ? new Date(item.collectedAt) : null;
  return (
    <View style={s.card}>
      <View style={s.row}>
        <View style={s.iconBox}>
          <Feather name="check-circle" size={20} color={colors.success} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.customerName} numberOfLines={1}>
            {item.customerName}
          </Text>
          <Text style={s.loanId}>{item.loanId} · EMI #{item.emiNumber}</Text>
          {item.note && (
            <Text style={s.note} numberOfLines={1}>
              {item.note}
            </Text>
          )}
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={s.amount}>₹{Number(item.amount).toLocaleString("en-IN")}</Text>
          {collectedAt && (
            <Text style={s.date}>
              {collectedAt.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
              })}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

const itemStyles = (colors: ReturnType<typeof useColors>) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 14,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    iconBox: {
      width: 40,
      height: 40,
      borderRadius: 10,
      backgroundColor: colors.successLight,
      alignItems: "center",
      justifyContent: "center",
    },
    customerName: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    loanId: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 2,
    },
    note: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 2,
      fontStyle: "italic",
    },
    amount: {
      fontSize: 16,
      fontFamily: "Inter_700Bold",
      color: colors.success,
    },
    date: {
      fontSize: 11,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 2,
    },
  });

const FILTER_OPTIONS = ["All", "Today", "This Week", "This Month"] as const;
type FilterOption = (typeof FILTER_OPTIONS)[number];

function filterByDate(collections: Collection[], filter: FilterOption): Collection[] {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return collections.filter((c) => {
    if (!c.collectedAt) return filter === "All";
    const d = new Date(c.collectedAt);
    if (filter === "Today") return d >= today;
    if (filter === "This Week") {
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());
      return d >= weekStart;
    }
    if (filter === "This Month") {
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    return true;
  });
}

export default function CollectionsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [activeFilter, setActiveFilter] = useState<FilterOption>("Today");

  const { data: me } = useGetMe();
  const { data: collections, isLoading, refetch } = useListCollections(
    me?.agentId ? { agentId: me.agentId } : undefined
  );

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const s = styles(colors);

  const filtered = filterByDate(collections ?? [], activeFilter);

  const totalAmount = filtered.reduce((sum, c) => sum + Number(c.amount ?? 0), 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[s.header, { paddingTop: topPad + 16 }]}>
        <Text style={s.title}>Collections</Text>
      </View>

      <View style={s.summaryCard}>
        <View>
          <Text style={s.summaryLabel}>Total Collected</Text>
          <Text style={s.summaryAmount}>₹{totalAmount.toLocaleString("en-IN")}</Text>
        </View>
        <View style={s.summaryRight}>
          <Text style={s.summaryCount}>{filtered.length}</Text>
          <Text style={s.summaryCountLabel}>transactions</Text>
        </View>
      </View>

      <View style={s.filters}>
        {FILTER_OPTIONS.map((f) => (
          <TouchableOpacity
            key={f}
            style={[s.filterChip, activeFilter === f && s.filterChipActive]}
            onPress={() => setActiveFilter(f)}
            activeOpacity={0.8}
          >
            <Text style={[s.filterText, activeFilter === f && s.filterTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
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
          renderItem={({ item }) => <CollectionItem item={item} colors={colors} />}
          ListEmptyComponent={
            <View style={s.empty}>
              <Feather name="inbox" size={40} color={colors.mutedForeground} />
              <Text style={s.emptyTitle}>No collections</Text>
              <Text style={s.emptyText}>No collections recorded for this period.</Text>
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
      paddingHorizontal: 20,
      paddingBottom: 12,
    },
    title: {
      fontSize: 24,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
    summaryCard: {
      marginHorizontal: 20,
      marginBottom: 16,
      backgroundColor: colors.primary,
      borderRadius: 16,
      padding: 20,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    summaryLabel: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: "rgba(255,255,255,0.75)",
    },
    summaryAmount: {
      fontSize: 28,
      fontFamily: "Inter_700Bold",
      color: "#ffffff",
      marginTop: 4,
    },
    summaryRight: {
      alignItems: "flex-end",
    },
    summaryCount: {
      fontSize: 32,
      fontFamily: "Inter_700Bold",
      color: "#ffffff",
    },
    summaryCountLabel: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: "rgba(255,255,255,0.75)",
    },
    filters: {
      flexDirection: "row",
      paddingHorizontal: 20,
      gap: 8,
      marginBottom: 16,
    },
    filterChip: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
      backgroundColor: colors.muted,
    },
    filterChipActive: {
      backgroundColor: colors.primary,
    },
    filterText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
    },
    filterTextActive: {
      color: colors.primaryForeground,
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
    },
  });
