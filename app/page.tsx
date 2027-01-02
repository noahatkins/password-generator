"use client";

import {useState, useEffect, Fragment, useRef, startTransition} from "react";
import Script from "next/script";
import Link from "next/link";
import {Copy, RefreshCw, Check, Github} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import {Card, CardContent} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {Tabs, TabsList, TabsTrigger} from "@/components/ui/tabs";
import {Slider} from "@/components/ui/slider";
import {Switch} from "@/components/ui/switch";
import {Label} from "@/components/ui/label";
import {generateRandomPassword, generateMemorablePassword, entropyBits, type PasswordOptions} from "@/lib/password-generator";

type PasswordType = "random" | "memorable";

const defaults: PasswordOptions = {length: 20, words: 6, includeNumbers: true, includeSymbols: true};

const generate = (type: PasswordType, options: PasswordOptions) => (type === "random" ? generateRandomPassword(options) : generateMemorablePassword(options));

export default function Home() {
  const [passwordType, setPasswordType] = useState<PasswordType>("memorable");
  const [options, setOptions] = useState<PasswordOptions>(defaults);
  const [password, setPassword] = useState("");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const regenerate = (type: PasswordType = passwordType, next: PasswordOptions = options) => {
    setPasswordType(type);
    setOptions(next);
    setPassword(generate(type, next));
    setCopyState("idle");
  };

  // Generate on the client only to avoid a hydration mismatch
  useEffect(() => {
    startTransition(() => setPassword(generate("memorable", defaults)));
  }, []);

  const handleCopy = async () => {
    if (!password) return;
    clearTimeout(resetTimer.current);
    try {
      await navigator.clipboard.writeText(password);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
    resetTimer.current = setTimeout(() => setCopyState("idle"), 2000);
  };

  const bits = Math.floor(entropyBits(passwordType, options));
  const strength = bits >= 80 ? "Very strong" : bits >= 60 ? "Strong" : bits >= 45 ? "Fair" : "Weak";
  const isRandom = passwordType === "random";

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Password Generator",
    description: "Generate secure, random, and memorable passwords for your accounts. Free, open-source password generator with customizable options.",
    url: "https://passgen.noahatkins.com",
    applicationCategory: "SecurityApplication",
    operatingSystem: "Any",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    author: {
      "@type": "Person",
      name: "Noah Atkins",
    },
    featureList: ["Random password generation", "Memorable password generation", "Adjustable password length and word count", "Optional numbers and symbols", "Copy to clipboard", "Open source"],
  };

  return (
    <>
      <Script id="structured-data" type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(structuredData)}} />
      <main className="min-h-screen flex items-center justify-center p-4 bg-background relative">
        {/* Header with theme toggle and GitHub link */}
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <Link href="https://github.com/noahatkins/password-generator" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub">
            <Button variant="ghost" size="icon" className="w-9 h-9">
              <Github className="h-4 w-4" />
            </Button>
          </Link>
          <ThemeToggle />
        </div>

        <div className="w-full max-w-xl space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">Password Generator</h1>
            <p className="text-muted-foreground">Create secure passwords for your accounts</p>
            <p className="text-sm text-muted-foreground">Made on your device, never sent anywhere.</p>
          </div>

          <Card>
            <CardContent className="space-y-6">
              <Tabs value={passwordType} onValueChange={(value) => regenerate(value as PasswordType)}>
                <TabsList className="grid w-full grid-cols-2 h-11">
                  <TabsTrigger value="memorable" className="h-9 text-base">Memorable</TabsTrigger>
                  <TabsTrigger value="random" className="h-9 text-base">Random</TabsTrigger>
                </TabsList>
              </Tabs>

              {/* Password: click it to copy */}
              <div className="space-y-3">
                <button type="button" onClick={handleCopy} title="Click to copy" className="w-full min-h-28 rounded-lg border bg-muted p-5 font-mono text-xl sm:text-2xl wrap-anywhere cursor-pointer transition-colors hover:border-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {/* <wbr> lets passphrases wrap between words without adding characters */}
                  {!password ? <span className="text-muted-foreground">Generating password...</span> : isRandom ? password : password.split(/(?<=[-_.!])/).map((part, i) => <Fragment key={i}>{part}<wbr /></Fragment>)}
                </button>
                <p className="text-center text-sm text-muted-foreground">
                  {strength} · about {bits} bits
                </p>
                <div className="flex gap-2">
                  <Button size="lg" className="flex-1 h-12 text-base cursor-pointer" onClick={handleCopy}>
                    {copyState === "copied" ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
                    {copyState === "copied" ? "Copied!" : copyState === "failed" ? "Copy failed, select the text" : "Copy password"}
                  </Button>
                  <Button variant="outline" size="icon" className="h-12 w-12 cursor-pointer" onClick={() => regenerate()} aria-label="Generate new password" title="Generate new password">
                    <RefreshCw className="h-5 w-5" />
                  </Button>
                </div>
                <span className="sr-only" role="status">
                  {copyState === "copied" ? "Password copied to clipboard" : copyState === "failed" ? "Copy failed" : ""}
                </span>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>{isRandom ? "Length" : "Words"}</Label>
                  <span className="text-sm text-muted-foreground">{isRandom ? `${options.length} characters` : `${options.words} words`}</span>
                </div>
                <Slider
                  key={passwordType}
                  aria-label={isRandom ? "Password length" : "Number of words"}
                  min={isRandom ? 12 : 4}
                  max={isRandom ? 64 : 10}
                  step={1}
                  value={[isRandom ? options.length : options.words]}
                  onValueChange={([value]) => regenerate(passwordType, {...options, [isRandom ? "length" : "words"]: value})}
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="numbers" className="cursor-pointer">Include Numbers</Label>
                  <Switch id="numbers" checked={options.includeNumbers} onCheckedChange={(includeNumbers) => regenerate(passwordType, {...options, includeNumbers})} />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="symbols" className="cursor-pointer">Include Symbols</Label>
                  <Switch id="symbols" checked={options.includeSymbols} onCheckedChange={(includeSymbols) => regenerate(passwordType, {...options, includeSymbols})} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}
