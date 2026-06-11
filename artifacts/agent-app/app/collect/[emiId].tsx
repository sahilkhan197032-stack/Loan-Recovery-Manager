import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Platform,
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Modal,
  Dimensions,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import {
  useGetMe,
  useMarkEmiPaid,
  useListPaymentMethods,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

const { width: SCREEN_W } = Dimensions.get("window");

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

type PaymentMethodItem = {
  id: number;
  name: string;
  type: string;
  qrCode?: string | null;
  isActive: boolean;
  sortOrder: number;
};

function typeIcon(type: string): string {
  if (type === "cash") return "dollar-sign";
  if (type === "mobileBanking") return "smartphone";
  if (type === "phonePe" || type === "googlePay") return "credit-card";
  return "grid";
}

export default function CollectScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { emiId } = useLocalSearchParams<{ emiId: string }>();

  const { data: me } = useGetMe();
  const markPaidMutation = useMarkEmiPaid();
  const { data: paymentMethods = [] } = useListPaymentMethods();

  const [step, setStep] = useState<"method" | "details">("method");
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodItem | null>(null);
  const [paidAmount, setPaidAmount] = useState("");
  const [paidDate, setPaidDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [qrTarget, setQrTarget] = useState<string | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const s = styles(colors);

  const methods = paymentMethods as PaymentMethodItem[];

  function handleSelectMethod(method: PaymentMethodItem) {
    setSelectedMethod(method);
    setStep("details");
  }

  function openQr(qrCode: string) {
    setQrTarget(qrCode);
    setQrModalVisible(true);
  }

  const handleSubmit = async () => {
    const amt = parseFloat(paidAmount.replace(/,/g, ""));
    if (!paidAmount.trim() || isNaN(amt) || amt <= 0) {
      Alert.alert("Error", "Please enter a valid payment amount.");
      return;
    }

    const methodLabel = selectedMethod?.name ?? "Cash";

    Alert.alert(
      "Confirm Collection",
      `Record payment of ₹${amt.toLocaleString("en-IN")} via ${methodLabel}?`,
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
                  paymentMethod: selectedMethod?.name ?? "Cash",
                } as any,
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
      {/* Header */}
      <View style={[s.header, { paddingTop: topPad + 16 }]}>
        <TouchableOpacity
          onPress={() => (step === "details" ? setStep("method") : router.back())}
          style={s.backBtn}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={s.title}>
          {step === "method" ? "Select Payment Method" : "Payment Details"}
        </Text>
        <View style={{ width: 30 }} />
      </View>

      {/* Step indicator */}
      <View style={s.stepBar}>
        <View style={[s.stepDot, { backgroundColor: colors.primary }]} />
        <View style={[s.stepLine, { backgroundColor: step === "details" ? colors.primary : colors.border }]} />
        <View style={[s.stepDot, { backgroundColor: step === "details" ? colors.primary : colors.border }]} />
      </View>
      <View style={s.stepLabels}>
        <Text style={[s.stepLabel, { color: colors.primary }]}>Method</Text>
        <Text style={[s.stepLabel, { color: step === "details" ? colors.primary : colors.mutedForeground }]}>Details</Text>
      </View>

      {/* ── Step 1: Method Selection ── */}
      {step === "method" && (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20, paddingBottom: bottomPad + 40 }}
          showsVerticalScrollIndicator={false}
        >
          <Text style={s.sectionHint}>How will the customer pay?</Text>

          {methods.length === 0 && (
            <View style={s.noMethodsBox}>
              <Feather name="credit-card" size={32} color={colors.mutedForeground} />
              <Text style={s.noMethodsText}>No payment methods configured</Text>
              <Text style={s.noMethodsSub}>Ask admin to add payment methods.</Text>
            </View>
          )}

          <View style={s.methodGrid}>
            {methods.map((m) => (
              <TouchableOpacity
                key={m.id}
                style={[
                  s.methodCard,
                  selectedMethod?.id === m.id && { borderColor: colors.primary, borderWidth: 2 },
                ]}
                onPress={() => handleSelectMethod(m)}
                activeOpacity={0.8}
              >
                <View style={[s.methodIconBox, { backgroundColor: colors.primary + "20" }]}>
                  <Feather name={typeIcon(m.type) as any} size={22} color={colors.primary} />
                </View>
                <Text style={s.methodName} numberOfLines={2}>{m.name}</Text>
                {m.qrCode && (
                  <TouchableOpacity
                    style={[s.qrPreviewBtn, { borderColor: colors.primary + "60" }]}
                    onPress={(e) => { e.stopPropagation?.(); openQr(m.qrCode!); }}
                    activeOpacity={0.8}
                  >
                    <Feather name="grid" size={12} color={colors.primary} />
                    <Text style={[s.qrPreviewBtnText, { color: colors.primary }]}>QR</Text>
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* Cash fallback if no methods */}
          {methods.length === 0 && (
            <TouchableOpacity
              style={s.cashFallback}
              onPress={() => handleSelectMethod({ id: 0, name: "Cash", type: "cash", qrCode: null, isActive: true, sortOrder: 0 })}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 20, color: colors.primaryForeground, fontWeight: "700", lineHeight: 24 }}>₹</Text>
              <Text style={[s.submitBtnText, { color: colors.primaryForeground }]}>Continue with Cash</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      )}

      {/* ── Step 2: Payment Details ── */}
      {step === "details" && (
        <KeyboardAwareScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20, paddingBottom: bottomPad + 40 }}
          keyboardShouldPersistTaps="handled"
          bottomOffset={20}
          showsVerticalScrollIndicator={false}
        >
          {/* EMI info card */}
          <View style={s.infoCard}>
            <View style={s.infoRow}>
              <View style={s.infoIconBox}>
                <Feather name="credit-card" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.infoLabel}>EMI #{emiId}</Text>
                <Text style={s.infoSub}>Agent: {me?.name ?? "—"}</Text>
              </View>
            </View>
          </View>

          {/* Selected method chip */}
          {selectedMethod && (
            <View style={s.selectedMethodChip}>
              <View style={[s.chipIconBox, { backgroundColor: colors.primary + "20" }]}>
                <Feather name={typeIcon(selectedMethod.type) as any} size={16} color={colors.primary} />
              </View>
              <Text style={[s.chipText, { color: colors.foreground }]}>{selectedMethod.name}</Text>
              {selectedMethod.qrCode && (
                <TouchableOpacity
                  style={[s.chipQrBtn, { backgroundColor: colors.primary }]}
                  onPress={() => openQr(selectedMethod.qrCode!)}
                  activeOpacity={0.8}
                >
                  <Feather name="grid" size={13} color={colors.primaryForeground} />
                  <Text style={[s.chipQrBtnText, { color: colors.primaryForeground }]}>Show QR</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => setStep("method")} style={{ marginLeft: "auto" }}>
                <Text style={[s.changeText, { color: colors.primary }]}>Change</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={s.formSection}>
            <Text style={s.sectionTitle}>Payment Details</Text>

            <View style={s.field}>
              <Text style={s.fieldLabel}>
                Amount Collected <Text style={{ color: "#e53e3e" }}>*</Text>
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
      )}

      {/* QR Code Modal */}
      <Modal
        visible={qrModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setQrModalVisible(false)}
      >
        <View style={s.modalOverlay}>
          <View style={[s.modalBox, { backgroundColor: colors.card }]}>
            <View style={s.modalHeader}>
              <Text style={[s.modalTitle, { color: colors.foreground }]}>Scan QR to Pay</Text>
              <TouchableOpacity onPress={() => setQrModalVisible(false)}>
                <Feather name="x" size={22} color={colors.foreground} />
              </TouchableOpacity>
            </View>
            {qrTarget && (
              <Image
                source={{ uri: qrTarget }}
                style={s.qrImage}
                resizeMode="contain"
              />
            )}
            <Text style={[s.modalHint, { color: colors.mutedForeground }]}>
              Show this QR to the customer to collect payment.
            </Text>
            <TouchableOpacity
              style={[s.modalCloseBtn, { backgroundColor: colors.primary }]}
              onPress={() => setQrModalVisible(false)}
            >
              <Text style={[s.modalCloseBtnText, { color: colors.primaryForeground }]}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
      justifyContent: "space-between",
    },
    backBtn: { padding: 4 },
    title: {
      fontSize: 18,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    stepBar: {
      flexDirection: "row",
      alignItems: "center",
      marginHorizontal: 40,
      marginBottom: 4,
    },
    stepDot: {
      width: 12,
      height: 12,
      borderRadius: 6,
    },
    stepLine: {
      flex: 1,
      height: 2,
      marginHorizontal: 6,
    },
    stepLabels: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginHorizontal: 34,
      marginBottom: 16,
    },
    stepLabel: {
      fontSize: 11,
      fontFamily: "Inter_500Medium",
    },
    sectionHint: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginBottom: 16,
    },
    noMethodsBox: {
      alignItems: "center",
      paddingVertical: 40,
      gap: 8,
    },
    noMethodsText: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    noMethodsSub: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    methodGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 12,
    },
    methodCard: {
      width: (SCREEN_W - 52) / 2,
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      gap: 10,
    },
    methodIconBox: {
      width: 52,
      height: 52,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
    },
    methodName: {
      fontSize: 14,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
      textAlign: "center",
    },
    qrPreviewBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      borderWidth: 1,
      borderRadius: 6,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    qrPreviewBtnText: {
      fontSize: 11,
      fontFamily: "Inter_500Medium",
    },
    cashFallback: {
      backgroundColor: colors.primary,
      borderRadius: 14,
      height: 54,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      marginTop: 24,
    },
    infoCard: {
      backgroundColor: colors.secondary,
      borderRadius: 14,
      padding: 16,
      marginBottom: 16,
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
    selectedMethodChip: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 12,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 8,
    },
    chipIconBox: {
      width: 32,
      height: 32,
      borderRadius: 8,
      alignItems: "center",
      justifyContent: "center",
    },
    chipText: {
      fontSize: 14,
      fontFamily: "Inter_600SemiBold",
    },
    chipQrBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    chipQrBtnText: {
      fontSize: 12,
      fontFamily: "Inter_600SemiBold",
    },
    changeText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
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
    field: { marginBottom: 18 },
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
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.6)",
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    modalBox: {
      width: "100%",
      borderRadius: 20,
      padding: 24,
      alignItems: "center",
    },
    modalHeader: {
      flexDirection: "row",
      width: "100%",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 16,
    },
    modalTitle: {
      fontSize: 17,
      fontFamily: "Inter_600SemiBold",
    },
    qrImage: {
      width: SCREEN_W * 0.6,
      height: SCREEN_W * 0.6,
      borderRadius: 12,
      marginBottom: 12,
    },
    modalHint: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      textAlign: "center",
      marginBottom: 16,
    },
    modalCloseBtn: {
      width: "100%",
      height: 48,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    modalCloseBtnText: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
    },
  });
