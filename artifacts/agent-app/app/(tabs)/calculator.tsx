import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

function calcEMI(principal: number, monthlyRate: number, tenureMonths: number) {
  if (!principal || !monthlyRate || !tenureMonths) return null;
  const r = monthlyRate / 100;
  if (r === 0) {
    const emi = principal / tenureMonths;
    return { emi, total: principal, interest: 0, principal };
  }
  const emi = (principal * r * Math.pow(1 + r, tenureMonths)) / (Math.pow(1 + r, tenureMonths) - 1);
  const total = emi * tenureMonths;
  const interest = total - principal;
  return { emi, total, interest, principal };
}

function fmt(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

function InputField({
  label,
  value,
  onChangeText,
  suffix,
  colors,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  suffix?: string;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ fontSize: 13, fontWeight: "600", color: colors.mutedForeground, marginBottom: 6 }}>
        {label}
      </Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: colors.card,
          borderWidth: 1.5,
          borderColor: colors.border,
          borderRadius: colors.radius,
          paddingHorizontal: 14,
          height: 50,
        }}
      >
        <TextInput
          style={{
            flex: 1,
            fontSize: 17,
            fontWeight: "600",
            color: colors.foreground,
            padding: 0,
          }}
          value={value}
          onChangeText={onChangeText}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor={colors.mutedForeground}
        />
        {suffix && (
          <Text style={{ fontSize: 15, fontWeight: "600", color: colors.mutedForeground }}>
            {suffix}
          </Text>
        )}
      </View>
    </View>
  );
}

function ResultRow({
  label,
  value,
  highlight,
  colors,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: 12,
        paddingHorizontal: 16,
        backgroundColor: highlight ? colors.primary + "15" : "transparent",
        borderRadius: highlight ? colors.radius : 0,
        borderBottomWidth: highlight ? 0 : 1,
        borderBottomColor: colors.border,
      }}
    >
      <Text
        style={{
          fontSize: highlight ? 15 : 14,
          fontWeight: highlight ? "700" : "500",
          color: highlight ? colors.primary : colors.mutedForeground,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontSize: highlight ? 18 : 15,
          fontWeight: "700",
          color: highlight ? colors.primary : colors.foreground,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

export default function CalculatorScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [principal, setPrincipal] = useState("100000");
  const [rate, setRate] = useState("2");
  const [tenure, setTenure] = useState("12");

  const result = useMemo(
    () => calcEMI(Number(principal), Number(rate), Number(tenure)),
    [principal, rate, tenure]
  );

  const principalPct = result
    ? Math.round((result.principal / result.total) * 100)
    : 0;
  const interestPct = 100 - principalPct;

  const handleReset = () => {
    setPrincipal("");
    setRate("");
    setTenure("");
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + (Platform.OS === "web" ? 16 : 12),
        paddingBottom: insets.bottom + 100,
        paddingHorizontal: 20,
      }}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={{ marginBottom: 24 }}>
        <Text style={{ fontSize: 24, fontWeight: "700", color: colors.foreground }}>
          EMI Calculator
        </Text>
        <Text style={{ fontSize: 14, color: colors.mutedForeground, marginTop: 4 }}>
          Calculate your monthly loan instalment
        </Text>
      </View>

      {/* Input Card */}
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: colors.radius,
          padding: 20,
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: 20,
          shadowColor: "#000",
          shadowOpacity: 0.04,
          shadowRadius: 6,
          elevation: 2,
        }}
      >
        <InputField
          label="Loan Amount (₹)"
          value={principal}
          onChangeText={setPrincipal}
          suffix="₹"
          colors={colors}
        />
        <InputField
          label="Monthly Interest Rate"
          value={rate}
          onChangeText={setRate}
          suffix="%/mo"
          colors={colors}
        />
        <InputField
          label="Loan Tenure"
          value={tenure}
          onChangeText={setTenure}
          suffix="mo"
          colors={colors}
        />

        <TouchableOpacity
          onPress={handleReset}
          style={{
            alignSelf: "flex-end",
            paddingVertical: 6,
            paddingHorizontal: 14,
            borderRadius: colors.radius,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={{ fontSize: 13, color: colors.mutedForeground }}>Reset</Text>
        </TouchableOpacity>
      </View>

      {/* Results */}
      {result ? (
        <>
          <View
            style={{
              backgroundColor: colors.card,
              borderRadius: colors.radius,
              borderWidth: 1,
              borderColor: colors.border,
              overflow: "hidden",
              marginBottom: 20,
              shadowColor: "#000",
              shadowOpacity: 0.04,
              shadowRadius: 6,
              elevation: 2,
            }}
          >
            <View
              style={{
                backgroundColor: colors.primary,
                paddingVertical: 16,
                paddingHorizontal: 16,
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 13, color: colors.primaryForeground + "cc", fontWeight: "500" }}>
                Monthly EMI
              </Text>
              <Text style={{ fontSize: 32, fontWeight: "800", color: colors.primaryForeground, marginTop: 4 }}>
                {fmt(result.emi)}
              </Text>
            </View>

            <View style={{ paddingVertical: 8 }}>
              <ResultRow label="Principal Amount" value={fmt(result.principal)} colors={colors} />
              <ResultRow label="Total Interest" value={fmt(result.interest)} colors={colors} />
              <ResultRow label="Total Amount Payable" value={fmt(result.total)} colors={colors} />
            </View>
          </View>

          {/* Breakdown bar */}
          <View
            style={{
              backgroundColor: colors.card,
              borderRadius: colors.radius,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 16,
              shadowColor: "#000",
              shadowOpacity: 0.04,
              shadowRadius: 6,
              elevation: 2,
            }}
          >
            <Text style={{ fontSize: 14, fontWeight: "600", color: colors.foreground, marginBottom: 12 }}>
              Principal vs Interest
            </Text>

            {/* Bar */}
            <View style={{ flexDirection: "row", height: 14, borderRadius: 7, overflow: "hidden", marginBottom: 14 }}>
              <View style={{ flex: principalPct, backgroundColor: colors.success }} />
              <View style={{ flex: interestPct, backgroundColor: colors.warning }} />
            </View>

            <View style={{ flexDirection: "row", gap: 20 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: colors.success }} />
                <Text style={{ fontSize: 13, color: colors.mutedForeground }}>
                  Principal{" "}
                  <Text style={{ fontWeight: "700", color: colors.foreground }}>{principalPct}%</Text>
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: colors.warning }} />
                <Text style={{ fontSize: 13, color: colors.mutedForeground }}>
                  Interest{" "}
                  <Text style={{ fontWeight: "700", color: colors.foreground }}>{interestPct}%</Text>
                </Text>
              </View>
            </View>
          </View>
        </>
      ) : (
        <View
          style={{
            alignItems: "center",
            paddingVertical: 40,
            backgroundColor: colors.card,
            borderRadius: colors.radius,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={{ fontSize: 36, marginBottom: 8 }}>🧮</Text>
          <Text style={{ fontSize: 15, color: colors.mutedForeground, textAlign: "center" }}>
            Enter loan details above{"\n"}to calculate your EMI
          </Text>
        </View>
      )}
    </ScrollView>
  );
}
