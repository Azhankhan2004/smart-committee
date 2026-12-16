import type { Metadata } from "next";
import { Suspense } from "react";
import { getPublicCommittee } from "@/lib/public-data";
import { BigNote } from "./big-note";
import { LoginForm } from "./login-form";
import { MoneyMachine } from "./money-machine";
import { MoneyRain } from "./money-rain";

export const metadata: Metadata = { title: "Sign in · Hope for Help Committee" };
export const revalidate = 600;

const BRAND = "Hope for Help Committee";
const COMMITTEE_SLUG = "hope-for-the-help";

/** The HFH logo saved in the app (Settings → Committee logo). Falls back to an "HFH" badge. */
async function getLogo(): Promise<string | null> {
  try {
    return (await getPublicCommittee(COMMITTEE_SLUG))?.logo ?? "/hfh-logo.png";
  } catch {
    return "/hfh-logo.png";
  }
}

function Logo({ logo, size }: { logo: string | null; size: "lg" | "md" }) {
  const box = size === "lg" ? "size-16" : "size-14";
  return logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logo} alt="Hope for Help logo" className={`hfh-glow ${box} rounded-2xl bg-white object-contain p-1.5 shadow-xl`} />
  ) : (
    <div className={`hfh-glow grid ${box} place-items-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-600 text-lg font-black text-brand-950 shadow-xl`}>HFH</div>
  );
}

export default async function LoginPage() {
  const logo = await getLogo();
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* Desktop hero */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-gold-400/25 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 size-96 rounded-full bg-brand-400/20 blur-3xl" />
        <MoneyRain className="pointer-events-none absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-950/80 via-transparent to-brand-950/40" />

        <div className="hfh-rise relative z-10 flex items-center gap-4">
          <Logo logo={logo} size="lg" />
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-gold-300">Family committee</p>
            <p className="hfh-gold-text text-2xl font-black">{BRAND}</p>
          </div>
        </div>

        <div className="relative z-20 max-w-md [text-shadow:0_2px_12px_rgba(2,44,34,0.8)]">
          <h1 className="hfh-rise text-4xl font-bold leading-tight" style={{ animationDelay: "0.15s" }}>
            Your family committee,
            <br />
            organised and on time.
          </h1>
          <p className="hfh-rise mt-4 text-brand-100/90" style={{ animationDelay: "0.3s" }}>
            Track every contribution, announce winners fairly and keep everyone updated.
          </p>
        </div>

        <p className="relative z-10 text-sm text-brand-100/70">Private admin panel · Made by Azhan Khan</p>

        <div className="pointer-events-none absolute bottom-10 right-8 z-10 xl:right-16">
          <MoneyMachine />
        </div>
      </div>

      {/* Sign-in side */}
      <div className="relative flex items-center justify-center overflow-hidden px-5 py-12">
        {/* big soft notes in the background */}
        <BigNote value="5000" from="#e7b84a" to="#a8741d" ink="#5a3a06" className="hfh-float-a -right-56 -top-10 opacity-[0.14] dark:opacity-[0.12]" />
        <BigNote value="1000" from="#5b8fd6" to="#1f4f91" ink="#0b2348" className="hfh-float-b -bottom-16 -left-40 opacity-[0.10] dark:opacity-[0.09]" />
        {/* mobile: a lighter money rain behind the form */}
        <MoneyRain density={0.6} className="pointer-events-none absolute inset-0 h-full w-full opacity-40 lg:hidden" />
        <div className="relative z-10 w-full max-w-sm rounded-3xl bg-white/80 p-6 shadow-xl ring-1 ring-slate-200 backdrop-blur-md lg:bg-transparent lg:p-0 lg:shadow-none lg:ring-0 lg:backdrop-blur-none dark:bg-slate-950/70 dark:ring-slate-800 lg:dark:bg-transparent">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Logo logo={logo} size="md" />
            <p className="text-lg font-black text-brand-800 dark:text-gold-300">{BRAND}</p>
          </div>
          <h2 className="text-2xl font-bold">Sign in</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Admin sign-in for the committee owner.</p>
          <Suspense>
            <LoginForm />
          </Suspense>
          <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">Private admin access only. New accounts cannot be created.</p>
          <p className="mt-10 text-center text-xs text-slate-400 dark:text-slate-500">Made by Azhan Khan</p>
        </div>
      </div>
    </div>
  );
}
