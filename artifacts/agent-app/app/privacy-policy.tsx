import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FIcon } from "@/components/FIcon";
import { useColors } from "@/hooks/useColors";
import { useGetCompanySettings } from "@workspace/api-client-react";

function PolicySection({ title, children, colors }: { title: string; children: React.ReactNode; colors: any }) {
  return (
    <View style={{ marginBottom: 24 }}>
      <Text style={{ fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 10, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        {title}
      </Text>
      {children}
    </View>
  );
}

function Bullet({ text, colors }: { text: string; colors: any }) {
  return (
    <View style={{ flexDirection: "row", gap: 8, marginBottom: 6 }}>
      <Text style={{ color: colors.primary, fontSize: 13, lineHeight: 20, marginTop: 1 }}>•</Text>
      <Text style={{ flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground, lineHeight: 20 }}>{text}</Text>
    </View>
  );
}

function BodyText({ children, colors, bold }: { children: React.ReactNode; colors: any; bold?: boolean }) {
  return (
    <Text style={{ fontSize: 13, fontFamily: bold ? "Inter_500Medium" : "Inter_400Regular", color: colors.mutedForeground, lineHeight: 21, marginBottom: 8 }}>
      {children}
    </Text>
  );
}

export default function PrivacyPolicyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const s = styles(colors);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const { data: company, isLoading } = useGetCompanySettings();

  const effectiveDate = new Date().toLocaleDateString("en-IN", {
    day: "numeric", month: "long", year: "numeric",
  });

  const name = company?.companyName || "Ayij Microfinance Pvt. Ltd.";
  const email = company?.email || null;
  const mobile = company?.mobile || null;
  const address = company?.address || null;
  const website = company?.website || null;
  const regNo = company?.registrationNumber || null;
  const cin = company?.cinNumber || null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={[s.header, { paddingTop: topPad + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn} activeOpacity={0.7}>
          <FIcon name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.headerTitle}>Privacy Policy</Text>
          <Text style={s.headerSub} numberOfLines={1}>{name}</Text>
        </View>
        <View style={s.shieldIcon}>
          <FIcon name="shield" size={18} color={colors.primary} />
        </View>
      </View>

      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={{ marginTop: 12, fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground }}>
            Loading policy…
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Meta card */}
          <View style={s.metaCard}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <View>
                <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground }}>Effective Date</Text>
                <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground }}>{effectiveDate}</Text>
              </View>
              {regNo && (
                <View>
                  <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground }}>Reg. No.</Text>
                  <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground }}>{regNo}</Text>
                </View>
              )}
              {cin && (
                <View>
                  <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground }}>CIN</Text>
                  <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.foreground }}>{cin}</Text>
                </View>
              )}
            </View>
          </View>

          <PolicySection title="1. Introduction" colors={colors}>
            <BodyText colors={colors}>
              <Text style={{ fontFamily: "Inter_600SemiBold", color: colors.foreground }}>{name}</Text>
              {" "}("Company", "we", "us", or "our") is committed to protecting the privacy and security of personal information entrusted to us.
            </BodyText>
            <BodyText colors={colors}>
              This Privacy Policy describes how we collect, use, store, and protect personal information obtained through our loan EMI recovery management platform, including the Recovery Agent mobile application and the Admin web panel.
            </BodyText>
            <BodyText colors={colors}>
              By using our services, you agree to the collection and use of information in accordance with this policy. This policy applies to customers, field recovery agents, HR personnel, and administrative users.
            </BodyText>
          </PolicySection>

          <PolicySection title="2. Information We Collect" colors={colors}>
            <BodyText colors={colors}>We collect the following categories of personal information:</BodyText>
            <Bullet colors={colors} text="Customer Information: Full name, mobile number, address, Aadhaar number (masked), PAN number, loan amount, EMI schedule, repayment history, and outstanding balance." />
            <Bullet colors={colors} text="Agent Information: Full name, username, mobile number, login credentials (hashed), assigned customer list, and collection activity logs." />
            <Bullet colors={colors} text="Collection Records: Payment amounts, collection dates, payment method, and notes recorded by recovery agents." />
            <Bullet colors={colors} text="Administrative Data: Login timestamps, session activity, and audit trails for admin and HR users." />
            <Bullet colors={colors} text="Device Information: Device model and OS information from the mobile app for authentication and security purposes." />
          </PolicySection>

          <PolicySection title="3. How We Use Your Information" colors={colors}>
            <BodyText colors={colors}>Personal information is used exclusively for the following purposes:</BodyText>
            <Bullet colors={colors} text="Managing and tracking loan EMI repayment schedules and collections." />
            <Bullet colors={colors} text="Enabling field recovery agents to access assigned customers and record collections." />
            <Bullet colors={colors} text="Generating loan repayment reports, collection summaries, and No Objection Certificates (NOCs)." />
            <Bullet colors={colors} text="Authenticating users and maintaining secure access to the platform." />
            <Bullet colors={colors} text="Internal auditing, compliance, and operational reporting." />
            <BodyText colors={colors}>
              We do <Text style={{ fontFamily: "Inter_600SemiBold", color: colors.foreground }}>not</Text> sell, rent, or share personal information with third parties for marketing purposes.
            </BodyText>
          </PolicySection>

          <PolicySection title="4. Data Storage & Security" colors={colors}>
            <BodyText colors={colors}>All personal data is stored in a secured database. We implement the following security measures:</BodyText>
            <Bullet colors={colors} text="Passwords stored as salted SHA-256 hashes — never in plain text." />
            <Bullet colors={colors} text="All data transmissions encrypted using HTTPS/TLS." />
            <Bullet colors={colors} text="Access to customer data restricted by user role (Admin, HR, Agent)." />
            <Bullet colors={colors} text="Recovery agents can only view customers assigned to them." />
            <Bullet colors={colors} text="Session tokens and Bearer tokens invalidated on logout." />
            <Bullet colors={colors} text="Regular database backups to prevent data loss." />
          </PolicySection>

          <PolicySection title="5. Data Retention" colors={colors}>
            <Bullet colors={colors} text="Customer loan and EMI records retained for a minimum of 7 years after loan closure, as required by Indian financial regulations." />
            <Bullet colors={colors} text="Collection activity logs retained for 5 years." />
            <Bullet colors={colors} text="Agent account data retained for 2 years after deactivation." />
            <Bullet colors={colors} text="Audit logs retained for 3 years." />
          </PolicySection>

          <PolicySection title="6. Access & Role-Based Disclosure" colors={colors}>
            <Bullet colors={colors} text="Admin: Full access to all customer, agent, EMI, and collection data." />
            <Bullet colors={colors} text="HR: Read-only access to customer and collection records for reporting." />
            <Bullet colors={colors} text="Recovery Agents: Access limited to their own assigned customers and collections." />
            <BodyText colors={colors}>
              We may disclose personal information if required by law, court order, or regulatory authority.
            </BodyText>
          </PolicySection>

          <PolicySection title="7. Your Rights" colors={colors}>
            <BodyText colors={colors}>Under applicable Indian data protection laws, you have the right to:</BodyText>
            <Bullet colors={colors} text="Access: Request a copy of the personal data we hold about you." />
            <Bullet colors={colors} text="Correction: Request correction of inaccurate or incomplete personal data." />
            <Bullet colors={colors} text="Erasure: Request deletion of your data, subject to legal retention requirements." />
            <Bullet colors={colors} text="Object: Object to the processing of your personal data in certain circumstances." />
          </PolicySection>

          <PolicySection title="8. Third-Party Services" colors={colors}>
            <BodyText colors={colors}>
              Our platform does not integrate with third-party analytics, advertising, or tracking services. No customer data is shared with external parties except as required by law.
            </BodyText>
          </PolicySection>

          <PolicySection title="9. Children's Privacy" colors={colors}>
            <BodyText colors={colors}>
              Our services are not directed to individuals under 18. We do not knowingly collect personal information from minors.
            </BodyText>
          </PolicySection>

          <PolicySection title="10. Changes to This Policy" colors={colors}>
            <BodyText colors={colors}>
              We may update this Privacy Policy periodically. The updated policy will be published with a revised effective date. Continued use of our platform constitutes acceptance of the updated policy.
            </BodyText>
          </PolicySection>

          <PolicySection title="11. Contact Us" colors={colors}>
            <BodyText colors={colors}>For any questions or requests regarding this Privacy Policy:</BodyText>
            <View style={s.contactCard}>
              <Text style={{ fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 10 }}>{name}</Text>
              {address && (
                <View style={s.contactRow}>
                  <FIcon name="map-pin" size={14} color={colors.mutedForeground} />
                  <Text style={s.contactText}>{address}</Text>
                </View>
              )}
              {email && (
                <View style={s.contactRow}>
                  <FIcon name="mail" size={14} color={colors.primary} />
                  <Text style={[s.contactText, { color: colors.primary }]}>{email}</Text>
                </View>
              )}
              {mobile && (
                <View style={s.contactRow}>
                  <FIcon name="phone" size={14} color={colors.mutedForeground} />
                  <Text style={s.contactText}>{mobile}</Text>
                </View>
              )}
              {website && (
                <View style={s.contactRow}>
                  <FIcon name="globe" size={14} color={colors.primary} />
                  <Text style={[s.contactText, { color: colors.primary }]}>{website}</Text>
                </View>
              )}
              {regNo && <Text style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 4 }}>Reg. No.: {regNo}</Text>}
              {cin && <Text style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground }}>CIN: {cin}</Text>}
            </View>
          </PolicySection>

          <Text style={{ fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground, textAlign: "center", marginTop: 8 }}>
            Last updated {effectiveDate} · {name}
          </Text>
        </ScrollView>
      )}
    </View>
  );
}

const styles = (colors: ReturnType<typeof useColors>) =>
  StyleSheet.create({
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 16,
      paddingBottom: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.background,
    },
    backBtn: {
      width: 38,
      height: 38,
      borderRadius: 10,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    headerTitle: {
      fontSize: 17,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
    headerSub: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 1,
    },
    shieldIcon: {
      width: 38,
      height: 38,
      borderRadius: 10,
      backgroundColor: colors.secondary,
      alignItems: "center",
      justifyContent: "center",
    },
    metaCard: {
      backgroundColor: colors.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      marginBottom: 24,
    },
    contactCard: {
      backgroundColor: colors.muted,
      borderRadius: 10,
      padding: 14,
      marginTop: 4,
    },
    contactRow: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: 8,
      marginBottom: 6,
    },
    contactText: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      flex: 1,
    },
  });
