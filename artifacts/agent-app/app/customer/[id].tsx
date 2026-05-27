import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Image,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useGetCustomer } from "@workspace/api-client-react";
import type { Emi } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { useSafeAreaInsets } from "react-native-safe-area-context";

function EmiRow({
  emi,
  colors,
  onCollect,
}: {
  emi: Emi;
  colors: ReturnType<typeof useColors>;
  onCollect: (emiId: number) => void;
}) {
  const statusColors: Record<string, { bg: string; color: string; icon: keyof typeof Feather.glyphMap }> = {
    paid: { bg: colors.successLight, color: colors.success, icon: "check-circle" },
    overdue: { bg: colors.overdueLight, color: colors.overdue, icon: "alert-circle" },
    pending: { bg: colors.warningLight, color: colors.warning, icon: "clock" },
  };
  const sc = statusColors[emi.status] ?? statusColors.pending;
  const s = emiRowStyles(colors);

  return (
    <View style={s.row}>
      <View style={[s.statusDot, { backgroundColor: sc.color }]} />
      <View style={{ flex: 1 }}>
        <View style={s.top}>
          <Text style={s.emiNum}>EMI #{emi.emiNumber}</Text>
          <View style={[s.badge, { backgroundColor: sc.bg }]}>
            <Feather name={sc.icon} size={11} color={sc.color} />
            <Text style={[s.badgeText, { color: sc.color }]}>
              {emi.status.charAt(0).toUpperCase() + emi.status.slice(1)}
            </Text>
          </View>
        </View>
        <Text style={s.date}>
          Due: {new Date(emi.dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
        </Text>
        {emi.paidDate && (
          <Text style={s.paidDate}>
            Paid: {new Date(emi.paidDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
            {emi.collectedByAgentName ? ` · ${emi.collectedByAgentName}` : ""}
          </Text>
        )}
      </View>
      <View style={s.right}>
        <Text style={[s.amount, emi.status === "overdue" && { color: colors.overdue }]}>
          ₹{Number(emi.amount).toLocaleString("en-IN")}
        </Text>
        {(emi.status === "pending" || emi.status === "overdue") && (
          <TouchableOpacity style={s.collectBtn} onPress={() => onCollect(emi.id)} activeOpacity={0.8}>
            <Text style={s.collectBtnText}>Collect</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const emiRowStyles = (colors: ReturnType<typeof useColors>) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 12,
      paddingHorizontal: 16,
      gap: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    top: { flexDirection: "row", alignItems: "center", gap: 8 },
    emiNum: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    badge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 6,
    },
    badgeText: { fontSize: 11, fontFamily: "Inter_500Medium" },
    date: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 3 },
    paidDate: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.success, marginTop: 2 },
    right: { alignItems: "flex-end", gap: 6 },
    amount: { fontSize: 15, fontFamily: "Inter_700Bold", color: colors.foreground },
    collectBtn: {
      backgroundColor: colors.primary,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 5,
    },
    collectBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.primaryForeground },
  });

export default function CustomerDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: customer, isLoading } = useGetCustomer(Number(id));

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const s = styles(colors);

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!customer) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <Feather name="user-x" size={40} color={colors.mutedForeground} />
        <Text style={{ color: colors.foreground, fontFamily: "Inter_500Medium", marginTop: 12 }}>Customer not found</Text>
      </View>
    );
  }

  const pendingEmiList = customer.emis?.filter((e) => e.status === "pending") ?? [];
  const overdueEmiList = customer.emis?.filter((e) => e.status === "overdue") ?? [];
  const paidEmiList = customer.emis?.filter((e) => e.status === "paid") ?? [];

  const totalEmis = customer.totalEmis ?? 0;
  const paidEmisCount = customer.paidEmis ?? 0;
  const progressPct = totalEmis > 0 ? (paidEmisCount / totalEmis) * 100 : 0;

  const hasPhoto = !!(customer as any).photoUrl;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Header */}
      <View style={[s.heroHeader, { paddingTop: topPad + 16 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Feather name="arrow-left" size={22} color={colors.primaryForeground} />
        </TouchableOpacity>

        {hasPhoto ? (
          <Image
            source={{ uri: (customer as any).photoUrl }}
            style={s.heroPhoto}
            resizeMode="cover"
          />
        ) : (
          <View style={s.heroAvatar}>
            <Text style={s.heroAvatarText}>{customer.name[0].toUpperCase()}</Text>
          </View>
        )}

        <Text style={s.heroName}>{customer.name}</Text>
        {customer.fatherName && (
          <Text style={s.heroFather}>S/o D/o {customer.fatherName}</Text>
        )}
        <View style={s.heroBadge}>
          <Text style={s.heroBadgeText}>{customer.loanId}</Text>
        </View>
      </View>

      {/* Contact & Address Info */}
      <View style={s.infoCard}>
        <Text style={[s.cardTitle, { marginBottom: 12 }]}>Contact Details</Text>
        <View style={s.infoRow}>
          <View style={s.infoItem}>
            <View style={s.infoIconBox}>
              <Feather name="phone" size={14} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.infoLabel}>Mobile</Text>
              <Text style={s.infoValue}>{customer.mobile}</Text>
            </View>
          </View>
          {(customer as any).dob && (
            <View style={s.infoItem}>
              <View style={s.infoIconBox}>
                <Feather name="calendar" size={14} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.infoLabel}>Date of Birth</Text>
                <Text style={s.infoValue}>
                  {new Date((customer as any).dob).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </Text>
              </View>
            </View>
          )}
          {customer.address && (
            <View style={s.infoItem}>
              <View style={s.infoIconBox}>
                <Feather name="map-pin" size={14} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.infoLabel}>Address</Text>
                <Text style={s.infoValue}>{customer.address}</Text>
              </View>
            </View>
          )}
          {(customer as any).agentName && (
            <View style={s.infoItem}>
              <View style={s.infoIconBox}>
                <Feather name="user-check" size={14} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.infoLabel}>Assigned Agent</Text>
                <Text style={s.infoValue}>{(customer as any).agentName}</Text>
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Loan Summary */}
      <View style={s.loanCard}>
        <Text style={s.cardTitle}>Loan Summary</Text>
        <View style={s.loanGrid}>
          <View style={s.loanStat}>
            <Text style={s.loanStatLabel}>Loan Amount</Text>
            <Text style={s.loanStatValue}>₹{Number(customer.loanAmount).toLocaleString("en-IN")}</Text>
          </View>
          <View style={s.loanStat}>
            <Text style={s.loanStatLabel}>EMI Amount</Text>
            <Text style={s.loanStatValue}>₹{Number(customer.emiAmount).toLocaleString("en-IN")}</Text>
          </View>
          <View style={s.loanStat}>
            <Text style={s.loanStatLabel}>Start Date</Text>
            <Text style={s.loanStatValue}>
              {customer.loanStartDate
                ? new Date(customer.loanStartDate).toLocaleDateString("en-IN", { month: "short", year: "numeric" })
                : "—"}
            </Text>
          </View>
          <View style={s.loanStat}>
            <Text style={s.loanStatLabel}>End Date</Text>
            <Text style={s.loanStatValue}>
              {customer.loanEndDate
                ? new Date(customer.loanEndDate).toLocaleDateString("en-IN", { month: "short", year: "numeric" })
                : "—"}
            </Text>
          </View>
          <View style={s.loanStat}>
            <Text style={s.loanStatLabel}>Due Day</Text>
            <Text style={s.loanStatValue}>{customer.emiDueDate}th of month</Text>
          </View>
          <View style={s.loanStat}>
            <Text style={s.loanStatLabel}>Status</Text>
            <Text
              style={[
                s.loanStatValue,
                {
                  color:
                    customer.status === "overdue"
                      ? colors.overdue
                      : customer.status === "active"
                      ? colors.success
                      : colors.mutedForeground,
                },
              ]}
            >
              {customer.status.charAt(0).toUpperCase() + customer.status.slice(1)}
            </Text>
          </View>
        </View>

        <View style={s.progressSection}>
          <View style={s.progressHeader}>
            <Text style={s.progressLabel}>Repayment Progress</Text>
            <Text style={s.progressPct}>{Math.round(progressPct)}%</Text>
          </View>
          <View style={s.progressBg}>
            <View style={[s.progressFill, { width: `${Math.min(progressPct, 100)}%` as `${number}%` }]} />
          </View>
          <View style={s.progressStats}>
            <Text style={[s.progStat, { color: colors.success }]}>{paidEmisCount} Paid</Text>
            <Text style={[s.progStat, { color: colors.warning }]}>{pendingEmiList.length} Pending</Text>
            <Text style={[s.progStat, { color: colors.overdue }]}>{overdueEmiList.length} Overdue</Text>
          </View>
        </View>
      </View>

      {/* Quick collect overdue button */}
      {overdueEmiList.length > 0 && (
        <TouchableOpacity
          style={[s.quickCollectBtn, { backgroundColor: colors.overdue }]}
          onPress={() => router.push(`/collect/${overdueEmiList[0].id}`)}
          activeOpacity={0.85}
        >
          <Feather name="alert-circle" size={18} color="#fff" />
          <Text style={s.quickCollectText}>
            Collect Overdue EMI #{overdueEmiList[0].emiNumber} · ₹{Number(overdueEmiList[0].amount).toLocaleString("en-IN")}
          </Text>
        </TouchableOpacity>
      )}

      {/* EMI Schedule */}
      <Text style={s.emiTitle}>EMI Schedule</Text>
      <View style={s.emiCard}>
        {overdueEmiList.length > 0 && (
          <>
            <View style={s.emiGroup}>
              <Text style={[s.emiGroupLabel, { color: colors.overdue }]}>Overdue ({overdueEmiList.length})</Text>
            </View>
            {overdueEmiList.map((emi) => (
              <EmiRow key={emi.id} emi={emi} colors={colors} onCollect={(emiId) => router.push(`/collect/${emiId}`)} />
            ))}
          </>
        )}
        {pendingEmiList.length > 0 && (
          <>
            <View style={s.emiGroup}>
              <Text style={[s.emiGroupLabel, { color: colors.warning }]}>Pending ({pendingEmiList.length})</Text>
            </View>
            {pendingEmiList.map((emi) => (
              <EmiRow key={emi.id} emi={emi} colors={colors} onCollect={(emiId) => router.push(`/collect/${emiId}`)} />
            ))}
          </>
        )}
        {paidEmiList.length > 0 && (
          <>
            <View style={s.emiGroup}>
              <Text style={[s.emiGroupLabel, { color: colors.success }]}>Paid ({paidEmiList.length})</Text>
            </View>
            {paidEmiList.map((emi) => (
              <EmiRow key={emi.id} emi={emi} colors={colors} onCollect={(emiId) => router.push(`/collect/${emiId}`)} />
            ))}
          </>
        )}
        {customer.emis?.length === 0 && (
          <View style={{ padding: 24, alignItems: "center" }}>
            <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>No EMIs found</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = (colors: ReturnType<typeof useColors>) =>
  StyleSheet.create({
    heroHeader: {
      backgroundColor: colors.primary,
      paddingBottom: 28,
      paddingHorizontal: 20,
      alignItems: "center",
    },
    backBtn: { position: "absolute", left: 20, top: 20, padding: 4 },
    heroPhoto: {
      width: 80,
      height: 80,
      borderRadius: 40,
      borderWidth: 3,
      borderColor: "rgba(255,255,255,0.5)",
      marginBottom: 10,
    },
    heroAvatar: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: "rgba(255,255,255,0.2)",
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 10,
    },
    heroAvatarText: { fontSize: 30, fontFamily: "Inter_700Bold", color: colors.primaryForeground },
    heroName: { fontSize: 22, fontFamily: "Inter_700Bold", color: colors.primaryForeground },
    heroFather: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: "rgba(255,255,255,0.75)",
      marginTop: 4,
    },
    heroBadge: {
      marginTop: 10,
      backgroundColor: "rgba(255,255,255,0.2)",
      borderRadius: 20,
      paddingHorizontal: 16,
      paddingVertical: 5,
    },
    heroBadgeText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.primaryForeground },
    infoCard: {
      marginHorizontal: 20,
      marginTop: 12,
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 12,
    },
    cardTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 14 },
    infoRow: { gap: 12 },
    infoItem: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
    infoIconBox: {
      width: 30,
      height: 30,
      borderRadius: 8,
      backgroundColor: colors.secondary,
      alignItems: "center",
      justifyContent: "center",
    },
    infoLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    infoValue: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.foreground, flex: 1 },
    loanCard: {
      marginHorizontal: 20,
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 12,
    },
    loanGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
    loanStat: { width: "48%" },
    loanStatLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginBottom: 2 },
    loanStatValue: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    progressSection: { marginTop: 16 },
    progressHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
    progressLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    progressPct: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.primary },
    progressBg: { height: 8, backgroundColor: colors.muted, borderRadius: 4, overflow: "hidden" },
    progressFill: { height: "100%", backgroundColor: colors.primary, borderRadius: 4 },
    progressStats: { flexDirection: "row", justifyContent: "space-around", marginTop: 10 },
    progStat: { fontSize: 12, fontFamily: "Inter_500Medium" },
    quickCollectBtn: {
      marginHorizontal: 20,
      marginBottom: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 14,
      borderRadius: 12,
    },
    quickCollectText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff", flex: 1 },
    emiTitle: {
      fontSize: 17,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
      paddingHorizontal: 20,
      marginBottom: 12,
    },
    emiCard: {
      marginHorizontal: 20,
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
      marginBottom: 20,
    },
    emiGroup: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      backgroundColor: colors.muted,
    },
    emiGroupLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", textTransform: "uppercase", letterSpacing: 0.5 },
  });
