import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  RefreshCwIcon,
  ShieldCheckIcon,
  WalletIcon,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/admin/components/ui/card';
import { Button } from '@/src/admin/components/ui/button';
import { Input } from '@/src/admin/components/ui/input';
import { Badge } from '@/src/admin/components/ui/badge';
import { Separator } from '@/src/admin/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/src/admin/components/ui/select';
import { formatAdminDateFR, formatAdminFCFA } from '@/src/admin/utils/adminLogic';

interface PayoutRecord {
  id: string;
  adminEmail: string;
  amountFCFA: number;
  currency: string;
  country: string;
  method: string;
  recipientName: string;
  recipientPhone: string;
  description: string | null;
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  saspayPayoutId: string | null;
  chargedAmount: string | null;
  netAmount: string | null;
  failureReason: string | null;
  createdAtISO: string;
}

interface PayoutSummary {
  totalNetRevenueFCFA: number;
  totalWithdrawnFCFA: number;
  pendingWithdrawalsFCFA: number;
  availableBalanceFCFA: number;
  currency: string;
  country: string;
  saspayMode: 'sandbox' | 'live' | 'unconfigured';
}

const PAYOUT_METHODS = [
  { id: 'mtn_cm', label: 'MTN Mobile Money (Cameroun)' },
  { id: 'orange_cm', label: 'Orange Money (Cameroun)' },
] as const;

export function PayoutsView() {
  const [payouts, setPayouts] = useState<PayoutRecord[]>([]);
  const [summary, setSummary] = useState<PayoutSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [amountFCFA, setAmountFCFA] = useState('');
  const [method, setMethod] = useState<string>('mtn_cm');
  const [recipientName, setRecipientName] = useState('Thierry P.');
  const [recipientPhone, setRecipientPhone] = useState('+2376');
  const [description, setDescription] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  const loadPayouts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/payouts', {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Impossible de charger les retraits.');
      const data = (await res.json()) as {
        payouts: PayoutRecord[];
        summary: PayoutSummary;
      };
      setPayouts(data.payouts ?? []);
      setSummary(data.summary ?? null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erreur réseau sur les retraits.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPayouts();
  }, [loadPayouts]);

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const amount = Math.round(Number(amountFCFA));
    if (!Number.isFinite(amount) || amount < 100) {
      setErrorMsg('Entrez un montant valide (minimum 100 FCFA).');
      return;
    }
    if (recipientPhone.trim().length < 8) {
      setErrorMsg('Entrez un numéro Mobile Money bénéficiaire valide (+237...).');
      return;
    }
    if (!adminPassword) {
      setErrorMsg('Confirmez votre mot de passe administrateur pour valider le retrait.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/payouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          amountFCFA: amount,
          method,
          recipientName: recipientName.trim(),
          recipientPhone: recipientPhone.trim(),
          description: description.trim() || undefined,
          adminPassword,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        payout?: PayoutRecord;
        summary?: PayoutSummary;
        error?: string;
      };

      if (!res.ok) {
        setErrorMsg(data.error || 'La demande de retrait a échoué.');
        await loadPayouts();
        return;
      }

      if (data.payout) {
        setPayouts((prev) => [data.payout!, ...prev]);
      }
      if (data.summary) {
        setSummary(data.summary);
      }
      setAmountFCFA('');
      setDescription('');
      setAdminPassword('');
      setSuccessMsg(
        `Retrait #${data.payout?.id ?? ''} envoyé à SasPay (${formatAdminFCFA(amount)}). Statut actuel : ${data.payout?.status ?? 'PENDING'}.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyPayout = async (id: string) => {
    setVerifyingId(id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/payouts/${encodeURIComponent(id)}/verify`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = (await res.json().catch(() => ({}))) as {
        payout?: PayoutRecord;
        summary?: PayoutSummary;
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(data.error || 'Impossible de vérifier le statut.');
        return;
      }
      if (data.payout) {
        setPayouts((prev) => prev.map((p) => (p.id === id ? data.payout! : p)));
      }
      if (data.summary) {
        setSummary(data.summary);
      }
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Mode SasPay Banner (Sandbox vs Live Warning) */}
      {summary && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2 ${
            summary.saspayMode === 'live'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : summary.saspayMode === 'sandbox'
              ? 'bg-[#EAF3EE] border-[#C5DDD0] text-[#0D3322]'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertTriangleIcon className="size-4 shrink-0" />
            {summary.saspayMode === 'live'
              ? 'Mode SasPay LIVE (sk_live_) actif — Les retraits déplacent de vrais fonds. Vérifiez que votre IP est whitelistée dans app.saspay.me.'
              : summary.saspayMode === 'sandbox'
              ? 'Mode SasPay SANDBOX (sk_test_) actif — Environnement de test sécurisé.'
              : 'SASPAY_API_KEY non configurée dans server/.env.'}
          </span>
          <Badge variant="outline" className="font-mono uppercase text-[10.5px]">
            {summary.currency} · {summary.country}
          </Badge>
        </div>
      )}

      {/* KPI Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="border-slate-200/80 shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Gains nets Boutique</CardDescription>
            <CardTitle className="text-xl font-mono tabular-nums text-[#23211E]">
              {formatAdminFCFA(summary?.totalNetRevenueFCFA ?? 0)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-slate-200/80 shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Déjà retiré</CardDescription>
            <CardTitle className="text-xl font-mono tabular-nums text-emerald-700">
              {formatAdminFCFA(summary?.totalWithdrawnFCFA ?? 0)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-slate-200/80 shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">En attente</CardDescription>
            <CardTitle className="text-xl font-mono tabular-nums text-amber-700">
              {formatAdminFCFA(summary?.pendingWithdrawalsFCFA ?? 0)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-[#C5DDD0] bg-[#EAF3EE]/60 shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs text-[#0D3322]">
              Solde retirable estimé
            </CardDescription>
            <CardTitle className="text-xl font-mono tabular-nums text-[#23211E]">
              {formatAdminFCFA(summary?.availableBalanceFCFA ?? 0)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Withdrawal Request Form */}
      <Card className="border-slate-200/80 shadow-xs">
        <CardHeader className="border-b border-slate-200/80 pb-4">
          <div className="flex items-center gap-2">
            <WalletIcon className="size-4 text-[#14452F]" />
            <CardTitle className="text-base font-semibold text-[#23211E]">
              Retirer mes gains via SasPay
            </CardTitle>
          </div>
          <CardDescription className="text-slate-500">
            Transférez vos revenus directement vers votre compte Mobile Money sans quitter le tableau de bord. Protégé par Idempotency-Key et confirmation mot de passe.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-5">
          <form
            onSubmit={handleRequestPayout}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            noValidate
          >
            <div className="flex flex-col gap-1.5">
              <label htmlFor="payout-amount" className="text-xs font-medium text-[#23211E]">
                Montant à retirer (FCFA)
              </label>
              <Input
                id="payout-amount"
                type="number"
                min={100}
                step={100}
                value={amountFCFA}
                onChange={(e) => setAmountFCFA(e.target.value)}
                placeholder="Ex: 5000"
                className="h-10 bg-white font-mono tabular-nums"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="payout-method" className="text-xs font-medium text-[#23211E]">
                Opérateur Mobile Money
              </label>
              <Select
                value={method}
                onValueChange={(v) => {
                  if (v) setMethod(v);
                }}
              >
                <SelectTrigger id="payout-method" className="w-full h-10 bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  <SelectGroup>
                    <SelectLabel>Cameroun (XAF)</SelectLabel>
                    {PAYOUT_METHODS.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="payout-phone" className="text-xs font-medium text-[#23211E]">
                Numéro bénéficiaire (+237)
              </label>
              <Input
                id="payout-phone"
                type="tel"
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                placeholder="+237694281140"
                className="h-10 bg-white font-mono tabular-nums"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="payout-name" className="text-xs font-medium text-[#23211E]">
                Nom du bénéficiaire
              </label>
              <Input
                id="payout-name"
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Thierry P."
                className="h-10 bg-white"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="payout-desc" className="text-xs font-medium text-[#23211E]">
                Motif (optionnel)
              </label>
              <Input
                id="payout-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Retrait semaine Bonamoussadi"
                className="h-10 bg-white"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="payout-password"
                className="text-xs font-medium text-[#23211E] inline-flex items-center gap-1"
              >
                <ShieldCheckIcon className="size-3.5 text-[#14452F]" />
                Mot de passe admin (confirmation)
              </label>
              <Input
                id="payout-password"
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Votre mot de passe admin"
                autoComplete="current-password"
                className="h-10 bg-white"
                required
              />
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="md:col-span-2 lg:col-span-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5"
              >
                {errorMsg}
              </p>
            )}

            {successMsg && (
              <p
                role="status"
                className="md:col-span-2 lg:col-span-3 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 inline-flex items-center gap-2"
              >
                <CheckCircle2Icon className="size-4 shrink-0" />
                <span>{successMsg}</span>
              </p>
            )}

            <div className="md:col-span-2 lg:col-span-3 flex items-center justify-end gap-2 pt-1">
              <Button
                type="submit"
                disabled={submitting}
                className="h-10 px-6 rounded-xl font-semibold"
              >
                {submitting ? 'Envoi vers SasPay...' : 'Demander le retrait'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Payout History Table */}
      <Card className="border-slate-200/80 shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between border-b border-slate-200/80 pb-4">
          <div>
            <CardTitle className="text-base font-semibold text-[#23211E]">
              Historique des retraits
            </CardTitle>
            <CardDescription className="text-slate-500">
              Suivi des virements Mobile Money initiés depuis TP Barber Admin.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadPayouts()}
            disabled={loading}
          >
            <RefreshCwIcon data-icon="inline-start" />
            Actualiser
          </Button>
        </CardHeader>

        <CardContent className="pt-4">
          <Separator className="mb-4 hidden" />
          <div className="w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200/80 bg-white">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-3 font-medium">Référence</th>
                  <th className="py-3 px-3 font-medium">Bénéficiaire</th>
                  <th className="py-3 px-3 font-medium">Opérateur</th>
                  <th className="py-3 px-3 font-medium text-right">Montant</th>
                  <th className="py-3 px-3 font-medium">Statut</th>
                  <th className="py-3 px-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                      Chargement des retraits...
                    </td>
                  </tr>
                ) : payouts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                      Aucun retrait effectué pour le moment.
                    </td>
                  </tr>
                ) : (
                  payouts.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs tabular-nums font-medium text-[#23211E]">
                        #{p.id}
                        <span className="block text-[11px] font-sans font-normal text-slate-500 mt-0.5">
                          {formatAdminDateFR(p.createdAtISO)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span className="font-medium text-[#23211E] block">
                          {p.recipientName}
                        </span>
                        <span className="font-mono text-slate-500">
                          {p.recipientPhone}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-600">
                        {p.method}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-sm tabular-nums font-semibold text-[#23211E]">
                        {formatAdminFCFA(p.amountFCFA)}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            p.status === 'SUCCESS'
                              ? 'secondary'
                              : p.status === 'FAILED'
                              ? 'destructive'
                              : 'outline'
                          }
                          className="text-[11px]"
                        >
                          {p.status === 'SUCCESS'
                            ? 'Réussi'
                            : p.status === 'FAILED'
                            ? 'Échoué'
                            : 'En attente'}
                        </Badge>
                        {p.failureReason && (
                          <p className="text-[11px] text-rose-600 mt-1 max-w-xs truncate" title={p.failureReason}>
                            {p.failureReason}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {p.status === 'PENDING' && p.saspayPayoutId && (
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            disabled={verifyingId === p.id}
                            onClick={() => void handleVerifyPayout(p.id)}
                          >
                            {verifyingId === p.id ? '...' : 'Vérifier'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
