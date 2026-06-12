import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Calculator, RotateCcw, IndianRupee, Percent, Clock } from "lucide-react";

function calcEMI(principal: number, monthlyRate: number, tenureMonths: number) {
  if (!principal || !monthlyRate || !tenureMonths) return null;
  const r = monthlyRate / 100;
  if (r === 0) {
    const emi = principal / tenureMonths;
    return { emi, total: principal, interest: 0, principal };
  }
  const emi =
    (principal * r * Math.pow(1 + r, tenureMonths)) /
    (Math.pow(1 + r, tenureMonths) - 1);
  const total = emi * tenureMonths;
  const interest = total - principal;
  return { emi, total, interest, principal };
}

const INR = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

export default function EmiCalculator() {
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
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Calculator className="h-6 w-6 text-primary" /> EMI Calculator
        </h1>
        <p className="text-muted-foreground mt-1">
          Calculate Equated Monthly Instalments for any loan
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Inputs ── */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Loan Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Loan Amount */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Loan Amount</Label>
              <div className="relative">
                <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-9 text-base font-semibold h-11"
                  type="number"
                  min="0"
                  placeholder="e.g. 100000"
                  value={principal}
                  onChange={(e) => setPrincipal(e.target.value)}
                />
              </div>
              {principal && (
                <p className="text-xs text-muted-foreground">
                  {INR(Number(principal))}
                </p>
              )}
            </div>

            {/* Interest Rate */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Monthly Interest Rate</Label>
              <div className="relative">
                <Percent className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-9 text-base font-semibold h-11"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="e.g. 2"
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                />
              </div>
              {rate && (
                <p className="text-xs text-muted-foreground">
                  Annual equivalent: {(Number(rate) * 12).toFixed(1)}%
                </p>
              )}
            </div>

            {/* Tenure */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Loan Tenure</Label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-9 text-base font-semibold h-11"
                  type="number"
                  min="1"
                  placeholder="Months (e.g. 12)"
                  value={tenure}
                  onChange={(e) => setTenure(e.target.value)}
                />
              </div>
              {tenure && Number(tenure) >= 12 && (
                <p className="text-xs text-muted-foreground">
                  {Math.floor(Number(tenure) / 12)} yr
                  {Number(tenure) % 12 > 0 ? ` ${Number(tenure) % 12} mo` : ""}
                </p>
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={handleReset}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          </CardContent>
        </Card>

        {/* ── Results ── */}
        <div className="space-y-4">
          {result ? (
            <>
              {/* Monthly EMI highlight */}
              <Card className="border-2 border-primary/30 bg-primary/5">
                <CardContent className="pt-6 pb-5 text-center">
                  <p className="text-sm text-muted-foreground font-medium mb-1">
                    Monthly EMI
                  </p>
                  <p className="text-4xl font-extrabold text-primary">
                    {INR(result.emi)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    for {tenure} months
                  </p>
                </CardContent>
              </Card>

              {/* Breakdown rows */}
              <Card>
                <CardContent className="pt-5 pb-4 space-y-1">
                  {[
                    { label: "Principal Amount", value: INR(result.principal), color: "text-foreground" },
                    { label: "Total Interest Payable", value: INR(result.interest), color: "text-amber-600 dark:text-amber-400" },
                    { label: "Total Amount Payable", value: INR(result.total), color: "text-foreground font-bold" },
                  ].map(({ label, value, color }) => (
                    <div
                      key={label}
                      className="flex justify-between items-center py-2.5 border-b last:border-0"
                    >
                      <span className="text-sm text-muted-foreground">{label}</span>
                      <span className={`text-sm ${color}`}>{value}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Principal vs Interest bar */}
              <Card>
                <CardContent className="pt-5 pb-4 space-y-4">
                  <p className="text-sm font-semibold">Principal vs Interest Breakup</p>

                  {/* Stacked bar */}
                  <div className="h-5 rounded-full overflow-hidden flex">
                    <div
                      className="bg-primary transition-all duration-500"
                      style={{ width: `${principalPct}%` }}
                    />
                    <div
                      className="bg-amber-400 transition-all duration-500"
                      style={{ width: `${interestPct}%` }}
                    />
                  </div>

                  <div className="flex gap-6 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="inline-block w-3 h-3 rounded-sm bg-primary" />
                      <span className="text-muted-foreground">
                        Principal{" "}
                        <span className="font-bold text-foreground">{principalPct}%</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-block w-3 h-3 rounded-sm bg-amber-400" />
                      <span className="text-muted-foreground">
                        Interest{" "}
                        <span className="font-bold text-foreground">{interestPct}%</span>
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card className="flex flex-col items-center justify-center py-16 text-center">
              <CardContent>
                <Calculator className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
                <p className="text-muted-foreground">
                  Enter loan details to calculate EMI
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
