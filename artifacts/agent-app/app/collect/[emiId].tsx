import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useGetMe, useMarkEmiPaid } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function CollectScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { emiId } = useLocalSearchParams<{ emiId: string }>();

  const { data: me } = useGetMe();
  const markPaidMutation = useMarkEmiPaid();

  const [paidAmount, setPaidAmount] = useState("");
  const [paidDate, setPaidDate] = useState(todayISO());
  const [note, setNote] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const s = styles(colors);

  const handleSubmit = async () => {
    const amt = parseFloat(paidAmount.replace(/,/g, ""));
    if (!paidAmount.trim() || isNaN(amt) || amt <= 0) {
      Alert.alert("Error", "Please enter a valid payment amount.");
      return;
    }

    Alert.alert(
      "Confirm Collection",
      `Record payment of ₹${amt.toLocaleString("en-IN")} for this EMI?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm",
          onPress: async () => {
            try {
              await markPaidMutation.mutateAsync({
                id: Number(emiId),
                data: {
                  paidAmount: amt,
                  paidDate,
                  collectionNote: note.trim() || undefined,
                },
              });
              await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert("Success", "Payment recorded successfully!", [
                { text: "OK", onPress: () => router.back() },
              ]);
            } catch {
              await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert("Error", "Failed to record payment. Please try again.");
            }
          },
        },
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[s.header, { paddingTop: topPad + 16 }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn} activeOpacity={0.7}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={s.title}>Record Collection</Text>
        <View style={{ width: 30 }} />
      </View>

      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, paddingBottom: bottomPad + 40 }}
        keyboardShouldPersistTaps="handled"
        bottomOffset={20}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.infoCard}>
          <View style={s.infoRow}>
            <View style={s.infoIconBox}>
              <Feather name="credit-card" size={20} color={colors.primary} />
            </View>
            <View>
              <Text style={s.infoLabel}>EMI #{emiId}</Text>
              <Text style={s.infoSub}>Collecting for agent: {me?.name ?? "—"}</Text>
            </View>
          </View>
        </View>

        <View style={s.formSection}>
          <Text style={s.sectionTitle}>Payment Details</Text>

          <View style={s.field}>
            <Text style={s.fieldLabel}>
              Amount Collected <Text style={{ color: colors.overdue }}>*</Text>
            </Text>
            <View style={s.inputWrapper}>
              <Text style={s.rupeeSymbol}>₹</Text>
              <TextInput
                style={s.input}
                placeholder="Enter amount"
                placeholderTextColor={colors.mutedForeground}
                value={paidAmount}
                onChangeText={setPaidAmount}
                keyboardType="numeric"
                returnKeyType="next"
              />
            </View>
          </View>

          <View style={s.field}>
            <Text style={s.fieldLabel}>Payment Date</Text>
            <View style={s.inputWrapper}>
              <Feather name="calendar" size={16} color={colors.mutedForeground} style={{ marginRight: 10 }} />
              <TextInput
                style={s.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.mutedForeground}
                value={paidDate}
                onChangeText={setPaidDate}
                returnKeyType="next"
              />
            </View>
            <Text style={s.fieldHint}>Format: YYYY-MM-DD (e.g. {todayISO()})</Text>
          </View>

          <View style={s.field}>
            <Text style={s.fieldLabel}>Collection Note (Optional)</Text>
            <TextInput
              style={[s.inputWrapper, s.textArea]}
              placeholder="Add a note about this collection..."
              placeholderTextColor={colors.mutedForeground}
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={3}
              returnKeyType="done"
              textAlignVertical="top"
            />
          </View>
        </View>

        <TouchableOpacity
          style={[s.submitBtn, markPaidMutation.isPending && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={markPaidMutation.isPending}
          activeOpacity={0.85}
        >
          {markPaidMutation.isPending ? (
            <ActivityIndicator color={colors.primaryForeground} />
          ) : (
            <>
              <Feather name="check-circle" size={20} color={colors.primaryForeground} />
              <Text style={s.submitBtnText}>Record Payment</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={s.cancelBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Text style={s.cancelBtnText}>Cancel</Text>
        </TouchableOpacity>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = (colors: ReturnType<typeof useColors>) =>
  StyleSheet.create({
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingBottom: 16,
      justifyContent: "space-between",
    },
    backBtn: {
      padding: 4,
    },
    title: {
      fontSize: 18,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    infoCard: {
      backgroundColor: colors.secondary,
      borderRadius: 14,
      padding: 16,
      marginBottom: 20,
    },
    infoRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },
    infoIconBox: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
    },
    infoLabel: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    infoSub: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 2,
    },
    formSection: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 20,
    },
    sectionTitle: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
      marginBottom: 20,
    },
    field: {
      marginBottom: 18,
    },
    fieldLabel: {
      fontSize: 14,
      fontFamily: "Inter_500Medium",
      color: colors.foreground,
      marginBottom: 8,
    },
    fieldHint: {
      fontSize: 11,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 4,
    },
    inputWrapper: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 14,
      height: 48,
      backgroundColor: colors.background,
    },
    rupeeSymbol: {
      fontSize: 16,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
      marginRight: 8,
    },
    input: {
      flex: 1,
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
    },
    textArea: {
      height: 90,
      alignItems: "flex-start",
      paddingTop: 12,
    },
    submitBtn: {
      backgroundColor: colors.primary,
      borderRadius: 14,
      height: 54,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      marginBottom: 12,
    },
    submitBtnText: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: colors.primaryForeground,
    },
    cancelBtn: {
      height: 48,
      alignItems: "center",
      justifyContent: "center",
    },
    cancelBtnText: {
      fontSize: 15,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
    },
  });
