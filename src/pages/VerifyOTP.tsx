import { useState } from "react";
import { useLocation, useNavigate, Navigate } from "react-router-dom";

import { supabase } from "@/lib/supabase";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface LocationState {
  email?: string;
}

export default function VerifyOTP() {
  const location = useLocation();

  const state = location.state as LocationState | null;
  const email = state?.email;

  if (typeof email !== "string" || !email.trim()) {
    return <Navigate to="/login" replace />;
  }

  return <VerifyOTPForm email={email} />;
}

function VerifyOTPForm({ email }: { email: string }) {
  const navigate = useNavigate();

  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const { error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: "email",
      });

      if (error) {
        setError(error.message);
        return;
      }

      navigate("/dashboard", { replace: true });
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">
            Verify your email
          </CardTitle>

          <CardDescription>
            We sent a verification code to {email}.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleVerify} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="token">Verification code</Label>

              <Input
                id="token"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Enter your OTP"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Verifying..." : "Verify and sign in"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
