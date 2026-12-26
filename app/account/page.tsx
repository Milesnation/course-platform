"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CreditCard,
  ExternalLink,
  Loader2,
  LogOut,
  Trash2,
} from "lucide-react";
import { useDemoSession } from "@/components/demo-session-provider";
import { Footer } from "@/components/marketing/footer";
import { AppNavbar } from "@/components/platform/app-navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/lib/auth/client";

export default function AccountPage() {
  const router = useRouter();
  const {
    user,
    accessMode,
    billingEnabled,
    setDisplayName,
    refreshSession,
    signOut,
  } = useDemoSession();

  const [nameDraft, setNameDraft] = React.useState<string | null>(null);
  const nameInput = nameDraft ?? user?.displayName ?? "";
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [profileSaved, setProfileSaved] = React.useState(false);
  const [profileError, setProfileError] = React.useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [savingPassword, setSavingPassword] = React.useState(false);
  const [passwordSaved, setPasswordSaved] = React.useState(false);
  const [passwordError, setPasswordError] = React.useState<string | null>(null);

  const [openingPortal, setOpeningPortal] = React.useState(false);
  const [portalNotice, setPortalNotice] = React.useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleteConfirm, setDeleteConfirm] = React.useState("");
  const [deletePassword, setDeletePassword] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [deleteCompletedNotice, setDeleteCompletedNotice] = React.useState<
    string | null
  >(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (trimmed.length < 2) {
      setProfileError("Name must be at least 2 characters.");
      return;
    }

    setProfileError(null);
    setSavingProfile(true);
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: trimmed }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setProfileError(data.error || "Could not update profile.");
        return;
      }
      await authClient.updateUser({ name: trimmed }).catch(() => {});
      setDisplayName(trimmed);
      setNameDraft(null);
      await refreshSession();
      setProfileSaved(true);
      window.setTimeout(() => setProfileSaved(false), 2400);
    } catch {
      setProfileError("Network error while saving profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }

    setSavingPassword(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });
      if (error) {
        setPasswordError(error.message || "Could not update password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setPasswordSaved(true);
      window.setTimeout(() => setPasswordSaved(false), 2400);
    } catch {
      setPasswordError("Could not update password. Try again.");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== "DELETE") return;
    setDeleteError(null);
    setDeleteCompletedNotice(null);
    setDeleting(true);

    let res: Response;
    try {
      res = await fetch("/api/account/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          deletePassword ? { password: deletePassword } : {}
        ),
      });
    } catch {
      setDeleteError("Network error while deleting account.");
      setDeleting(false);
      return;
    }

    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      authDeleted?: boolean;
    };

    if (!res.ok) {
      if (data.authDeleted) {
        try {
          await signOut();
        } catch {
          // Local session cleanup best-effort after identity removal.
        }
      }
      setDeleteError(data.error || "Could not delete account.");
      setDeleting(false);
      return;
    }

    // Server already deleted the Neon Auth identity, invalidated sessions,
    // and atomically cleaned up local profile data. Handle any post-delete
    // client cleanup/navigation errors without misreporting deletion failure.
    try {
      await signOut();
    } catch {
      // Session is already invalidated server-side; proceed to redirect.
    }

    try {
      router.replace("/?account_deleted=1");
      router.refresh();
    } catch {
      setDeleteCompletedNotice(
        "Your account has been permanently deleted. Please reload the page to return home."
      );
      setDeleting(false);
    }
  };

  const handleOpenBillingPortal = async () => {
    setPortalNotice(null);
    setOpeningPortal(true);
    try {
      const res = await fetch("/api/polar/portal", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        setPortalNotice(
          data.error || "Could not open the billing portal right now."
        );
        return;
      }
      window.location.assign(data.url);
    } catch {
      setPortalNotice("Network error while opening the billing portal.");
    } finally {
      setOpeningPortal(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <AppNavbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-2xl px-5 sm:px-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">
                Account settings
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Manage your profile, password, and subscription billing.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSignOut}
            >
              <LogOut className="size-3.5" />
              Sign out
            </Button>
          </div>

          <div className="mt-8 space-y-6">
            {/* Profile Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Profile</CardTitle>
                <CardDescription>
                  Update how your name appears across your dashboard.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  {profileError && (
                    <p className="text-xs font-medium text-destructive">
                      {profileError}
                    </p>
                  )}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="display-name"
                      className="text-xs font-medium text-foreground"
                    >
                      Display name
                    </label>
                    <input
                      id="display-name"
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameDraft(e.target.value)}
                      className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring/40"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">
                      Email address
                    </label>
                    <input
                      type="email"
                      value={user?.email ?? ""}
                      disabled
                      className="h-10 w-full rounded-xl border border-border bg-muted/60 px-3.5 text-sm text-muted-foreground"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <Button
                      type="submit"
                      variant="default"
                      size="sm"
                      disabled={savingProfile}
                    >
                      {savingProfile && (
                        <Loader2 className="size-3.5 animate-spin" />
                      )}
                      Save changes
                    </Button>
                    {profileSaved && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
                        <Check className="size-3.5" />
                        Saved to Neon Postgres
                      </span>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Billing via Polar Customer Portal */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-3">
                  <CardTitle className="text-base">
                    Billing &amp; Plan
                  </CardTitle>
                  <Badge variant="preview" className="text-[11px]">
                    {accessMode === "lifetime"
                      ? "Lifetime All-Access"
                      : accessMode === "monthly"
                        ? "Monthly · $50/mo"
                        : accessMode === "single"
                          ? "Single Courses"
                          : accessMode === "admin"
                            ? "Instructor"
                            : "Free"}
                  </Badge>
                </div>
                <CardDescription>
                  Update payment methods, download invoices, or cancel your
                  subscription in Polar&apos;s customer portal.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  type="button"
                  variant="glass"
                  disabled={openingPortal}
                  onClick={() => void handleOpenBillingPortal()}
                >
                  {openingPortal ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <CreditCard className="size-4" />
                  )}
                  Manage Billing
                  <ExternalLink className="size-3.5" />
                </Button>

                {portalNotice && (
                  <div
                    role="status"
                    className="rounded-xl border border-border bg-background/70 p-4 text-xs text-muted-foreground"
                  >
                    {portalNotice}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Change Password */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Password</CardTitle>
                <CardDescription>
                  Choose a strong password for your email sign-in.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSavePassword} className="space-y-4">
                  {passwordError && (
                    <p className="text-xs font-medium text-destructive">
                      {passwordError}
                    </p>
                  )}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="current-pw"
                        className="text-xs font-medium text-foreground"
                      >
                        Current password
                      </label>
                      <input
                        id="current-pw"
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••"
                        className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring/40"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="new-pw"
                        className="text-xs font-medium text-foreground"
                      >
                        New password
                      </label>
                      <input
                        id="new-pw"
                        type="password"
                        required
                        minLength={8}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Min 8 characters"
                        className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring/40"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button
                      type="submit"
                      variant="secondary"
                      size="sm"
                      disabled={savingPassword}
                    >
                      {savingPassword && (
                        <Loader2 className="size-3.5 animate-spin" />
                      )}
                      Update password
                    </Button>
                    {passwordSaved && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
                        <Check className="size-3.5" />
                        Password updated
                      </span>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Danger Zone — Account Deletion */}
            <Card className="border-destructive/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base text-destructive">
                  <AlertTriangle className="size-4" />
                  Delete account
                </CardTitle>
                <CardDescription>
                  {billingEnabled
                    ? "Permanently remove your login identity, profile, and progress. Any active monthly subscription will be cancelled before your account is removed."
                    : "Permanently remove your login identity, profile, and progress. Automated monthly subscription cancellation is not yet connected—accounts with an active monthly subscription must cancel billing before deletion."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {deleteError && (
                  <p
                    role="alert"
                    className="mb-3 text-xs font-medium text-destructive"
                  >
                    {deleteError}
                  </p>
                )}
                {deleteCompletedNotice && (
                  <p
                    role="status"
                    className="mb-3 text-xs font-medium text-success"
                  >
                    {deleteCompletedNotice}
                  </p>
                )}
                {!deleteOpen ? (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeleteOpen(true)}
                  >
                    <Trash2 className="size-3.5" />
                    Delete my account
                  </Button>
                ) : (
                  <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
                    <p className="text-xs leading-relaxed text-foreground">
                      {accessMode === "monthly"
                        ? billingEnabled
                          ? "Warning: Your active $50/mo subscription will be cancelled immediately before your account is removed, and you will lose access to all courses."
                          : "Warning: Automated billing cancellation is not yet active. Deletion is blocked while a monthly subscription is active so you are not billed after losing access."
                        : "Warning: Your login identity, profile, and saved progress will be permanently deleted, and you will lose access to all owned courses. Anonymized order records are retained for accounting."}
                    </p>
                    <input
                      type="password"
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      autoComplete="current-password"
                      placeholder="Current password (if prompted to confirm session)"
                      className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground focus:outline-none"
                    />
                    <input
                      type="text"
                      value={deleteConfirm}
                      onChange={(e) => setDeleteConfirm(e.target.value)}
                      placeholder="Type DELETE to confirm"
                      className="h-9 w-full rounded-lg border border-destructive/40 bg-background px-3 font-mono text-xs text-foreground focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={deleteConfirm !== "DELETE" || deleting}
                        onClick={handleDeleteAccount}
                      >
                        {deleting && (
                          <Loader2 className="size-3.5 animate-spin" />
                        )}
                        Permanently delete
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setDeleteOpen(false);
                          setDeleteConfirm("");
                          setDeletePassword("");
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
