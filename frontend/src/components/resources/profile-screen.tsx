"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  Shield,
  User,
} from "lucide-react";

import { apiErrorMessage } from "@/api/errors";
import { sendForm, sendJson } from "@/api/http";
import type { AuthUser } from "@/api/types";
import { ImageFieldControl } from "@/components/data/form-dialog";
import { useApp } from "@/components/shell/app-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resolveImageUrl, when } from "@/lib/format";

export function ProfileScreen() {
  const { profile, refreshProfile } = useApp();
  const user = profile?.user;

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [profilePending, setProfilePending] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordPending, setPasswordPending] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"profile" | "password">("profile");

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName || "");
    setPhone(user.phone || "");
    setProfileImage(user.profileImage || "");
  }, [user]);

  async function handleUpdateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfilePending(true);
    setProfileSuccess(null);
    setProfileError(null);

    try {
      const formData = new FormData();
      if (fullName.trim()) formData.set("fullName", fullName.trim());
      formData.set("phone", phone.trim());
      if (selectedFile) {
        formData.set("profileImage", selectedFile);
      } else if (profileImage) {
        formData.set("profileImage", profileImage);
      } else {
        formData.set("profileImage", "");
      }

      await sendForm<AuthUser>("put", "/auth/profile", formData);
      await refreshProfile();
      setSelectedFile(null);
      setProfileSuccess("Profile updated successfully.");
      setTimeout(() => setProfileSuccess(null), 4000);
    } catch (caught) {
      setProfileError(apiErrorMessage(caught));
    } finally {
      setProfilePending(false);
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordPending(true);
    setPasswordSuccess(null);
    setPasswordError(null);

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      setPasswordPending(false);
      return;
    }

    try {
      await sendJson("put", "/auth/change-password", {
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSuccess("Password changed successfully.");
      setTimeout(() => setPasswordSuccess(null), 4000);
    } catch (caught) {
      setPasswordError(apiErrorMessage(caught));
    } finally {
      setPasswordPending(false);
    }
  }

  if (!user) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  const avatarUrl = profileImage
    ? resolveImageUrl(profileImage)
    : user.profileImage
      ? resolveImageUrl(user.profileImage)
      : null;
  const initials = user.fullName
    ? user.fullName
        .split(" ")
        .map((part) => part.charAt(0).toUpperCase())
        .slice(0, 2)
        .join("")
    : "U";

  return (
    <div className="mx-auto max-w-3xl pb-10">
      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm ring-1 ring-border/50">
        <div className="h-24 bg-gradient-to-r from-primary via-primary/85 to-sky-400" />

        <div className="px-6 pb-6 sm:px-8">
          <div className="relative -mt-10">
            <div className="relative flex size-20 items-center justify-center overflow-hidden rounded-2xl border-4 border-card bg-primary/10 text-xl font-bold text-primary shadow-md">
              {avatarUrl ? (
                <img src={avatarUrl} alt={user.fullName} className="h-full w-full object-cover" />
              ) : (
                <span>{initials}</span>
              )}
              <span className="absolute bottom-1 right-1 size-3 rounded-full bg-emerald-500 ring-2 ring-card" />
            </div>
          </div>
          <div className="mt-4 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{user.fullName}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                <Shield className="size-3" />
                {user.role?.name || "Staff"}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  user.isActive
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                <CheckCircle2 className="size-3" />
                {user.isActive ? "Active" : "Inactive"}
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <Mail className="size-3.5" />
              {user.email}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border bg-muted/30 p-4 sm:grid-cols-4">
            <ProfileStat icon={Calendar} label="Joined" value={when(user.createdAt)} />
            <ProfileStat icon={Clock} label="Last login" value={when(user.lastLoginAt)} />
            <ProfileStat icon={Phone} label="Phone" value={user.phone || "Not set"} />
            <ProfileStat icon={Shield} label="Status" value={user.isVerified ? "Verified" : "Standard"} />
          </div>

          <div className="mt-6 flex gap-1 rounded-xl bg-muted/50 p-1">
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === "profile"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <User className="size-4" />
              Account
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("password")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === "password"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <KeyRound className="size-4" />
              Password
            </button>
          </div>

          {activeTab === "profile" ? (
            <form className="mt-6 space-y-5" onSubmit={handleUpdateProfile}>
              {profileSuccess ? (
                <Notice tone="success" message={profileSuccess} />
              ) : null}
              {profileError ? <Notice tone="error" message={profileError} /> : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Email" hint="Managed by admin">
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input value={user.email} disabled className="h-10 bg-muted/40 pl-9 text-sm" />
                  </div>
                </Field>
                <Field label="Role" hint="Assigned by admin">
                  <div className="relative">
                    <Shield className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={user.role?.name || "Staff"}
                      disabled
                      className="h-10 bg-muted/40 pl-9 text-sm"
                    />
                  </div>
                </Field>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Profile photo</label>
                  <span className="text-xs text-muted-foreground">Optional</span>
                </div>
                <ImageFieldControl
                  field={{
                    name: "profileImage",
                    label: "Profile photo",
                    type: "image",
                    placeholder: "Paste an image URL or choose a file",
                  }}
                  value={profileImage}
                  onChange={(_, val, file) => {
                    setProfileImage(val);
                    setSelectedFile(file ?? null);
                  }}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" required>
                  <Input
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    required
                    placeholder="Your full name"
                    className="h-10 text-sm"
                  />
                </Field>
                <Field label="Phone" hint="Optional">
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="+252 61 XXXXXXX"
                      className="h-10 pl-9 text-sm"
                    />
                  </div>
                </Field>
              </div>

              <div className="flex justify-end border-t pt-4">
                <Button type="submit" disabled={profilePending} className="gap-2">
                  {profilePending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                  {profilePending ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </form>
          ) : (
            <form className="mt-6 space-y-4" onSubmit={handleChangePassword}>
              {passwordSuccess ? (
                <Notice tone="success" message={passwordSuccess} />
              ) : null}
              {passwordError ? <Notice tone="error" message={passwordError} /> : null}

              <Field label="Current password">
                <Input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  placeholder="Enter your current password"
                  className="h-10 text-sm"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="New password">
                  <Input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="At least 8 characters"
                    className="h-10 text-sm"
                  />
                </Field>
                <Field label="Confirm password">
                  <Input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Repeat the new password"
                    className="h-10 text-sm"
                  />
                </Field>
              </div>
              <div className="flex justify-end border-t pt-4">
                <Button type="submit" disabled={passwordPending} className="gap-2">
                  {passwordPending ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
                  {passwordPending ? "Updating..." : "Update password"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

function ProfileStat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Calendar;
  label: string;
  value: string;
}) {
  return (
    <div className="space-y-1">
      <span className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        <Icon className="size-3" />
        {label}
      </span>
      <p className="text-sm font-medium">{value}</p>
    </div>
  );
}

function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-sm font-medium">
          {label}
          {required ? <span className="text-destructive"> *</span> : null}
        </label>
        {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}

function Notice({ tone, message }: { tone: "success" | "error"; message: string }) {
  return (
    <div
      className={`flex items-center gap-2 rounded-lg p-3 text-sm ${
        tone === "success"
          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          : "bg-destructive/10 text-destructive"
      }`}
    >
      {tone === "success" ? <Check className="size-4 shrink-0" /> : <AlertCircle className="size-4 shrink-0" />}
      <span>{message}</span>
    </div>
  );
}
