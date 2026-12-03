"use client";

import React, { useState } from "react";
import { Eye, EyeOff, KeyRound, Lock, Shield, ShieldOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AuthType, RequestAuth } from "../store/useRequestStore";

interface AuthEditorProps {
  auth?: RequestAuth;
  onChange: (auth: RequestAuth) => void;
}

const AUTH_OPTIONS: { value: AuthType; label: string; description: string }[] = [
  { value: "none", label: "No Auth", description: "No authentication headers added" },
  {
    value: "bearer",
    label: "Bearer Token",
    description: "Adds Authorization: Bearer <token> header",
  },
  {
    value: "basic",
    label: "Basic Auth",
    description: "Base64-encodes username & password",
  },
  {
    value: "apikey",
    label: "API Key",
    description: "Sends a custom key in headers or query params",
  },
];

export default function AuthEditor({
  auth = { type: "none" },
  onChange,
}: AuthEditorProps) {
  const [showSecret, setShowSecret] = useState(false);

  const update = (patch: Partial<RequestAuth>) => {
    onChange({ ...auth, ...patch });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-[#0b0e14] px-3.5 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-500/10 text-indigo-400">
            <Shield className="h-3.5 w-3.5" />
          </div>
          <div>
            <p className="text-xs font-medium text-zinc-200">Auth Type</p>
            <p className="text-[11px] text-zinc-500">
              {AUTH_OPTIONS.find((o) => o.value === auth.type)?.description}
            </p>
          </div>
        </div>

        <Select
          value={auth.type}
          onValueChange={(value) => update({ type: (value as AuthType) || "none" })}
        >
          <SelectTrigger className="h-8 w-44 border-white/[0.08] bg-[#131722] text-xs text-zinc-200">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="border-white/[0.08] bg-[#11151f]">
            {AUTH_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value} className="text-xs">
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {auth.type === "none" && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.07] bg-[#0b0e14]/50 py-10 text-center">
          <ShieldOff className="mb-2.5 h-6 w-6 text-zinc-600" />
          <p className="text-xs font-medium text-zinc-400">
            This request does not use authorization
          </p>
          <p className="mt-1 text-[11px] text-zinc-600">
            Select Bearer Token, Basic Auth, or API Key above to authenticate.
          </p>
        </div>
      )}

      {auth.type === "bearer" && (
        <div className="space-y-2 rounded-lg border border-white/[0.06] bg-[#0b0e14] p-4">
          <Label className="flex items-center gap-1.5 text-xs text-zinc-300">
            <KeyRound className="h-3.5 w-3.5 text-indigo-400" />
            Bearer Token
          </Label>
          <div className="relative">
            <Input
              type={showSecret ? "text" : "password"}
              value={auth.token || ""}
              onChange={(e) => update({ token: e.target.value })}
              placeholder="eyJhbGciOiJIUzI1NiIs... or {{ACCESS_TOKEN}}"
              className="h-9 border-white/[0.08] bg-[#131722] pr-9 font-mono text-xs text-zinc-100 placeholder:text-zinc-600"
            />
            <button
              type="button"
              onClick={() => setShowSecret((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
              title={showSecret ? "Hide token" : "Show token"}
            >
              {showSecret ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
          <p className="text-[11px] text-zinc-500">
            Supports environment variables like{" "}
            <code className="rounded bg-white/[0.05] px-1 py-0.5 text-indigo-300">
              {"{{API_TOKEN}}"}
            </code>
            .
          </p>
        </div>
      )}

      {auth.type === "basic" && (
        <div className="grid gap-3 rounded-lg border border-white/[0.06] bg-[#0b0e14] p-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-300">Username</Label>
            <Input
              value={auth.username || ""}
              onChange={(e) => update({ username: e.target.value })}
              placeholder="Username or {{AUTH_USER}}"
              className="h-9 border-white/[0.08] bg-[#131722] font-mono text-xs text-zinc-100 placeholder:text-zinc-600"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5 text-xs text-zinc-300">
              <Lock className="h-3 w-3 text-zinc-500" />
              Password
            </Label>
            <div className="relative">
              <Input
                type={showSecret ? "text" : "password"}
                value={auth.password || ""}
                onChange={(e) => update({ password: e.target.value })}
                placeholder="Password or {{AUTH_PASS}}"
                className="h-9 border-white/[0.08] bg-[#131722] pr-9 font-mono text-xs text-zinc-100 placeholder:text-zinc-600"
              />
              <button
                type="button"
                onClick={() => setShowSecret((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
              >
                {showSecret ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {auth.type === "apikey" && (
        <div className="grid gap-3 rounded-lg border border-white/[0.06] bg-[#0b0e14] p-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-300">Key Name</Label>
            <Input
              value={auth.apiKeyName || ""}
              onChange={(e) => update({ apiKeyName: e.target.value })}
              placeholder="X-API-Key"
              className="h-9 border-white/[0.08] bg-[#131722] font-mono text-xs text-zinc-100 placeholder:text-zinc-600"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-300">Value</Label>
            <Input
              type={showSecret ? "text" : "password"}
              value={auth.apiKeyValue || ""}
              onChange={(e) => update({ apiKeyValue: e.target.value })}
              placeholder="{{API_KEY}}"
              className="h-9 border-white/[0.08] bg-[#131722] font-mono text-xs text-zinc-100 placeholder:text-zinc-600"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-300">Add to</Label>
            <Select
              value={auth.apiKeyLocation || "header"}
              onValueChange={(value) =>
                update({ apiKeyLocation: (value as "header" | "query") || "header" })
              }
            >
              <SelectTrigger className="h-9 w-full border-white/[0.08] bg-[#131722] text-xs text-zinc-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/[0.08] bg-[#11151f]">
                <SelectItem value="header" className="text-xs">
                  Header
                </SelectItem>
                <SelectItem value="query" className="text-xs">
                  Query Params
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}
    </div>
  );
}
