import { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Copy,
  Eye,
  KeyRound,
  Languages,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { LOCALE_CHANGE_EVENT } from '@/components/auth/HeaderAccountControl';
import { LoginModal } from '@/components/auth/LoginModal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { INITIAL_APP_STATE } from '@/data/speech-demo-data';
import { translate } from '@/i18n';
import {
  adminSetUserPasswordApi,
  approvePaymentApi,
  approveUserApi,
  deleteReviewApi,
  dismissPasswordResetApi,
  fetchAdminOverviewApi,
  rejectPaymentApi,
  rejectUserApi,
  resolvePasswordResetApi,
} from '@/lib/api-client';
import { APP_STATE_EVENT, loadAppState, saveAppState } from '@/lib/demo-store';
import type {
  AdminOverviewData,
  AdminUserRecord,
  ApprovalStatus,
  KothaBoliAppState,
  Locale,
  PasswordResetItem,
  PasswordResetStatus,
  PaymentRequestItem,
} from '@/types/kotha-boli';

function formatShortDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminIsland() {
  const [hydrated, setHydrated] = useState(false);
  const [locale, setLocale] = useState<Locale>('en');
  const [appState, setAppState] =
    useState<KothaBoliAppState>(INITIAL_APP_STATE);
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApprovalStatus>(
    'all',
  );
  const [noteByUserId, setNoteByUserId] = useState<Record<string, string>>({});
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [paymentNoteById, setPaymentNoteById] = useState<Record<string, string>>(
    {},
  );
  const [busyPaymentId, setBusyPaymentId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('approvals');
  const [resetPasswordById, setResetPasswordById] = useState<
    Record<string, string>
  >({});
  const [resetNoteById, setResetNoteById] = useState<Record<string, string>>(
    {},
  );
  const [busyResetId, setBusyResetId] = useState<string | null>(null);
  const [directNewPassword, setDirectNewPassword] = useState('');
  const [directResetBusy, setDirectResetBusy] = useState(false);
  const [conveyCredentials, setConveyCredentials] = useState<{
    userName: string;
    username: string;
    phone?: string | null;
    email?: string | null;
    newPassword: string;
  } | null>(null);
  const [inspectedUser, setInspectedUser] = useState<AdminUserRecord | null>(
    null,
  );

  const isAdmin = appState.auth.user?.role === 'admin';
  const token = appState.auth.token;

  const refreshOverview = async (activeToken: string) => {
    setLoading(true);
    try {
      const data = await fetchAdminOverviewApi(activeToken);
      setOverview(data);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to load admin overview',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setHydrated(true);
    const sync = () => {
      const loaded = loadAppState();
      setAppState(loaded);
    };
    sync();
    window.addEventListener(APP_STATE_EVENT, sync);
    return () => window.removeEventListener(APP_STATE_EVENT, sync);
  }, []);

  useEffect(() => {
    if (hydrated && isAdmin && token) {
      void refreshOverview(token);
    }
  }, [hydrated, isAdmin, token]);

  const toggleLocale = () => {
    const nextLocale: Locale = locale === 'bn' ? 'en' : 'bn';
    setLocale(nextLocale);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(LOCALE_CHANGE_EVENT, { detail: nextLocale }),
      );
    }
  };

  const handleDecision = async (
    record: AdminUserRecord,
    decision: 'approve' | 'reject',
  ) => {
    if (!token) return;
    setBusyUserId(record.user.id);
    try {
      const note = noteByUserId[record.user.id] ?? '';
      const updated =
        decision === 'approve'
          ? await approveUserApi(token, record.user.id, note)
          : await rejectUserApi(token, record.user.id, note);

      toast.success(
        translate(
          locale,
          decision === 'approve' ? 'admin.approvedToast' : 'admin.rejectedToast',
          { name: record.user.name },
        ),
      );
      if (inspectedUser?.user.id === updated.user.id) {
        setInspectedUser(updated);
      }
      await refreshOverview(token);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to update user status',
      );
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!token) return;
    try {
      await deleteReviewApi(token, reviewId);
      const latest = loadAppState();
      saveAppState({
        ...latest,
        reviews: latest.reviews.filter((r) => r.id !== reviewId),
      });
      await refreshOverview(token);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to delete review',
      );
    }
  };

  const handlePaymentDecision = async (
    payment: PaymentRequestItem,
    decision: 'approve' | 'reject',
  ) => {
    if (!token) return;
    setBusyPaymentId(payment.id);
    try {
      const note = paymentNoteById[payment.id] ?? '';
      if (decision === 'approve') {
        await approvePaymentApi(token, payment.id, note);
      } else {
        await rejectPaymentApi(token, payment.id, note);
      }
      toast.success(
        translate(
          locale,
          decision === 'approve'
            ? 'admin.paymentApprovedToast'
            : 'admin.paymentRejectedToast',
          { txId: payment.txId, name: payment.userName },
        ),
      );
      await refreshOverview(token);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to update payment status',
      );
    } finally {
      setBusyPaymentId(null);
    }
  };

  const copyCredentialsMessage = async (creds: {
    userName: string;
    username: string;
    phone?: string | null;
    email?: string | null;
    newPassword: string;
  }) => {
    const msg = `Kotha Boli account password reset for ${creds.userName} (@${creds.username}). New Password: ${creds.newPassword}`;
    try {
      await navigator.clipboard.writeText(msg);
      toast.success(translate(locale, 'admin.copiedCredentialsToast'));
    } catch {
      toast.info(msg);
    }
  };

  const handleResolveReset = async (req: PasswordResetItem) => {
    if (!token) return;
    const newPassword = (resetPasswordById[req.id] ?? '').trim();
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    setBusyResetId(req.id);
    try {
      await resolvePasswordResetApi(token, req.id, {
        newPassword,
        note: resetNoteById[req.id] ?? '',
      });
      setConveyCredentials({
        userName: req.userName,
        username: req.username,
        phone: req.phone,
        email: req.email,
        newPassword,
      });
      setResetPasswordById((prev) => ({ ...prev, [req.id]: '' }));
      setResetNoteById((prev) => ({ ...prev, [req.id]: '' }));
      toast.success(
        translate(locale, 'admin.resetResolvedToast', { name: req.userName }),
      );
      await refreshOverview(token);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to set new password',
      );
    } finally {
      setBusyResetId(null);
    }
  };

  const handleDismissReset = async (req: PasswordResetItem) => {
    if (!token) return;
    setBusyResetId(req.id);
    try {
      await dismissPasswordResetApi(token, req.id, resetNoteById[req.id]);
      toast.success(
        translate(locale, 'admin.resetDismissedToast', { name: req.userName }),
      );
      await refreshOverview(token);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to dismiss request',
      );
    } finally {
      setBusyResetId(null);
    }
  };

  const handleDirectSetPassword = async (record: AdminUserRecord) => {
    if (!token) return;
    const newPassword = directNewPassword.trim();
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    setDirectResetBusy(true);
    try {
      await adminSetUserPasswordApi(token, record.user.id, { newPassword });
      setConveyCredentials({
        userName: record.user.name,
        username: record.user.username,
        phone: record.user.phone,
        email: record.user.email,
        newPassword,
      });
      setDirectNewPassword('');
      toast.success(
        translate(locale, 'admin.resetResolvedToast', {
          name: record.user.name,
        }),
      );
      await refreshOverview(token);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to set user password',
      );
    } finally {
      setDirectResetBusy(false);
    }
  };

  if (!hydrated || !isAdmin) {
    return (
      <section
        data-hydrated={hydrated ? 'true' : 'false'}
        className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-10 sm:px-6"
      >
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <Badge variant="secondary">
                {translate(locale, 'app.adminBadge')}
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleLocale}
              >
                <Languages data-icon="inline-start" aria-hidden="true" />
                <span>{translate(locale, 'lang.toggle')}</span>
              </Button>
            </div>
            <CardTitle className="pt-2 text-xl">
              {translate(locale, 'admin.gateTitle')}
            </CardTitle>
            <CardDescription>
              {translate(locale, 'admin.gateDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button type="button" onClick={() => setLoginOpen(true)}>
              <KeyRound data-icon="inline-start" aria-hidden="true" />
              <span>{translate(locale, 'auth.loginBtn')}</span>
            </Button>
          </CardContent>
        </Card>

        <LoginModal
          open={loginOpen}
          onOpenChange={setLoginOpen}
          locale={locale}
          defaultRoleHint="admin"
          hintMessage={translate(locale, 'admin.gateDesc')}
          onAuthenticated={(next) => setAppState(next)}
        />
      </section>
    );
  }

  const users = overview?.users ?? [];
  const pendingUsers = users.filter(
    (u) => u.user.approvalStatus === 'pending',
  );
  const paymentRequests = overview?.paymentRequests ?? [];
  const pendingPayments = paymentRequests.filter((p) => p.status === 'pending');
  const passwordResets = overview?.passwordResets ?? [];
  const pendingResets = passwordResets.filter((r) => r.status === 'pending');
  const filteredUsers = users.filter((rec) => {
    const matchesStatus =
      statusFilter === 'all' || rec.user.approvalStatus === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return matchesStatus;
    const hay = [
      rec.user.name,
      rec.user.nameBn,
      rec.user.username,
      rec.user.email ?? '',
      rec.user.phone ?? '',
      rec.user.role,
    ]
      .join(' ')
      .toLowerCase();
    return matchesStatus && hay.includes(q);
  });

  const billingTransactions = users.flatMap((rec) => {
    const items: Array<{
      id: string;
      user: AdminUserRecord['user'];
      planLabel: string;
      amountBdt: number;
      txRef: string;
      timestamp: string | null | undefined;
    }> = [];
    if (rec.diagnosis.paid) {
      items.push({
        id: `${rec.user.id}-diag`,
        user: rec.user,
        planLabel: 'Speech Diagnosis (One-Time)',
        amountBdt: rec.diagnosis.feeBdt,
        txRef: rec.diagnosis.txRef ?? '—',
        timestamp: rec.diagnosis.paidAt,
      });
    }
    if (rec.subscription.status === 'active' || rec.subscription.txRef) {
      items.push({
        id: `${rec.user.id}-sub`,
        user: rec.user,
        planLabel: `Practice Pack (${rec.subscription.sessionsLimit} sessions)`,
        amountBdt: rec.subscription.priceBdt,
        txRef: rec.subscription.txRef ?? '—',
        timestamp: rec.subscription.startedAt,
      });
    }
    return items;
  });

  const resetStatusBadge = (status: PasswordResetStatus) => {
    if (status === 'pending') {
      return (
        <Badge className="bg-cue-surface text-cue-foreground">
          {translate(locale, 'admin.statusPending')}
        </Badge>
      );
    }
    if (status === 'dismissed') {
      return (
        <Badge variant="outline">{translate(locale, 'admin.dismissBtn')}</Badge>
      );
    }
    return (
      <Badge className="bg-positive-surface text-positive-foreground">
        Resolved
      </Badge>
    );
  };

  const statusBadge = (status?: ApprovalStatus) => {
    if (status === 'pending') {
      return (
        <Badge className="bg-cue-surface text-cue-foreground">
          {translate(locale, 'admin.statusPending')}
        </Badge>
      );
    }
    if (status === 'rejected') {
      return (
        <Badge variant="destructive">
          {translate(locale, 'admin.statusRejected')}
        </Badge>
      );
    }
    return (
      <Badge className="bg-positive-surface text-positive-foreground">
        {translate(locale, 'admin.statusApproved')}
      </Badge>
    );
  };

  const summary = overview?.summary;
  const inspectedLogs = inspectedUser
    ? (overview?.sessionLogs ?? []).filter(
        (l) => l.userId === inspectedUser.user.id,
      )
    : [];

  return (
    <section
      data-hydrated={hydrated ? 'true' : 'false'}
      className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8"
    >
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">
              <ShieldCheck aria-hidden="true" />
              <span>{translate(locale, 'app.adminBadge')}</span>
            </Badge>
            <span className="text-sm font-semibold text-foreground">
              {appState.auth.user?.name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => token && void refreshOverview(token)}
            >
              {loading ? (
                <Loader2
                  className="animate-spin"
                  data-icon="inline-start"
                  aria-hidden="true"
                />
              ) : (
                <RefreshCw data-icon="inline-start" aria-hidden="true" />
              )}
              <span>{translate(locale, 'admin.refreshBtn')}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleLocale}
            >
              <Languages data-icon="inline-start" aria-hidden="true" />
              <span>{translate(locale, 'lang.toggle')}</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {translate(locale, 'admin.title')}
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            {translate(locale, 'admin.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-muted/25 p-3">
            <span className="text-xs text-muted-foreground">
              {translate(locale, 'admin.kpiUsers')}
            </span>
            <span className="font-display text-2xl font-bold text-foreground tabular-nums">
              {summary?.totalUsers ?? 0}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 rounded-xl border border-cue/35 bg-cue-surface/45 p-3">
            <span className="text-xs text-cue-foreground">
              {translate(locale, 'admin.kpiPending')}
            </span>
            <span className="font-display text-2xl font-bold text-cue-foreground tabular-nums">
              {summary?.pendingCount ?? 0}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-muted/25 p-3">
            <span className="text-xs text-muted-foreground">
              {translate(locale, 'admin.kpiDiagnosis')}
            </span>
            <span className="font-display text-2xl font-bold text-foreground tabular-nums">
              {summary?.diagnosisPaidCount ?? 0}{' '}
              <span className="text-xs font-medium text-primary">
                (৳{summary?.diagnosisRevenueBdt ?? 0})
              </span>
            </span>
          </div>
          <div className="flex flex-col gap-0.5 rounded-xl border border-positive/30 bg-positive-surface/40 p-3">
            <span className="text-xs text-positive-foreground">
              {translate(locale, 'admin.kpiSubscriptions')}
            </span>
            <span className="font-display text-2xl font-bold text-positive-foreground tabular-nums">
              {summary?.activeSubscriptionsCount ?? 0}{' '}
              <span className="text-xs font-medium">
                (৳{summary?.subscriptionRevenueBdt ?? 0})
              </span>
            </span>
          </div>
          <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-muted/25 p-3">
            <span className="text-xs text-muted-foreground">
              {translate(locale, 'admin.kpiSessions')}
            </span>
            <span className="font-display text-2xl font-bold text-foreground tabular-nums">
              {summary?.totalSessionsUsed ?? 0}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-muted/25 p-3">
            <span className="text-xs text-muted-foreground">
              {translate(locale, 'admin.kpiReviews')}
            </span>
            <span className="font-display text-2xl font-bold text-foreground tabular-nums">
              {summary?.totalReviews ?? 0}
            </span>
          </div>
        </div>
      </div>

      {pendingResets.length > 0 ? (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-cue/45 bg-cue-surface/45 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2.5 text-sm font-medium text-foreground">
            <Bell className="size-4 shrink-0 text-cue-foreground" aria-hidden="true" />
            <span>
              {translate(locale, 'admin.resetBannerTitle', {
                count: pendingResets.length,
              })}
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => setActiveTab('resets')}
          >
            <KeyRound data-icon="inline-start" aria-hidden="true" />
            <span>{translate(locale, 'admin.resetBannerBtn')}</span>
          </Button>
        </div>
      ) : null}

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="flex flex-col gap-5"
      >
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-xl p-1">
          <TabsTrigger value="approvals" className="gap-1.5 px-3 py-2 text-xs sm:text-sm">
            <span>{translate(locale, 'admin.tabApprovals')}</span>
            {pendingUsers.length > 0 ? (
              <Badge className="bg-cue-surface px-1.5 text-cue-foreground tabular-nums">
                {pendingUsers.length}
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="users" className="gap-1.5 px-3 py-2 text-xs sm:text-sm">
            <span>{translate(locale, 'admin.tabUsers')}</span>
            <Badge variant="secondary" className="px-1.5 tabular-nums">
              {users.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="billing" className="gap-1.5 px-3 py-2 text-xs sm:text-sm">
            <span>{translate(locale, 'admin.tabBilling')}</span>
            {pendingPayments.length > 0 ? (
              <Badge className="bg-cue-surface px-1.5 text-cue-foreground tabular-nums">
                {pendingPayments.length}
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="resets" className="gap-1.5 px-3 py-2 text-xs sm:text-sm">
            <span>{translate(locale, 'admin.tabResets')}</span>
            {pendingResets.length > 0 ? (
              <Badge className="bg-cue-surface px-1.5 text-cue-foreground tabular-nums">
                {pendingResets.length}
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="sessions" className="px-3 py-2 text-xs sm:text-sm">
            {translate(locale, 'admin.tabSessions')}
          </TabsTrigger>
          <TabsTrigger value="reviews" className="px-3 py-2 text-xs sm:text-sm">
            {translate(locale, 'admin.tabReviews')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="approvals" className="mt-0">
          <Card>
            <CardHeader>
              <CardTitle>{translate(locale, 'admin.tabApprovals')}</CardTitle>
              <CardDescription>
                {translate(locale, 'admin.subtitle')}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {pendingUsers.length === 0 ? (
                <div className="rounded-xl border border-border bg-muted/25 p-5 text-sm text-muted-foreground">
                  {translate(locale, 'admin.pendingEmpty')}
                </div>
              ) : (
                pendingUsers.map((rec) => {
                  const isBusy = busyUserId === rec.user.id;
                  return (
                    <div
                      key={rec.user.id}
                      className="flex flex-col gap-3 rounded-xl border border-cue/35 bg-cue-surface/35 p-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-base font-bold text-foreground">
                            {rec.user.name}
                          </span>
                          <Badge variant="outline">@{rec.user.username}</Badge>
                          <Badge variant="secondary">
                            {rec.user.requestedRole ?? rec.user.role}
                          </Badge>
                          {statusBadge(rec.user.approvalStatus)}
                        </div>
                        <div className="flex flex-wrap gap-3 text-xs text-foreground">
                          <span>Phone: {rec.user.phone || '—'}</span>
                          <span>Email: {rec.user.email || '—'}</span>
                          <span className="text-muted-foreground tabular-nums">
                            Submitted: {formatShortDate(rec.user.createdAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          value={noteByUserId[rec.user.id] ?? ''}
                          onChange={(e) =>
                            setNoteByUserId((prev) => ({
                              ...prev,
                              [rec.user.id]: e.target.value,
                            }))
                          }
                          placeholder={translate(locale, 'admin.notePlaceholder')}
                          aria-label={translate(locale, 'admin.notePlaceholder')}
                          className="h-9 w-full bg-card sm:w-52"
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => void handleDecision(rec, 'approve')}
                        >
                          <CheckCircle2 data-icon="inline-start" aria-hidden="true" />
                          <span>{translate(locale, 'admin.approveBtn')}</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          disabled={isBusy}
                          onClick={() => void handleDecision(rec, 'reject')}
                        >
                          <XCircle data-icon="inline-start" aria-hidden="true" />
                          <span>{translate(locale, 'admin.rejectBtn')}</span>
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="mt-0">
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle>{translate(locale, 'admin.tabUsers')}</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={translate(locale, 'admin.searchPlaceholder')}
                    aria-label={translate(locale, 'admin.searchPlaceholder')}
                    className="h-9 w-64 pl-8"
                  />
                </div>
                <Select
                  value={statusFilter}
                  onValueChange={(val) =>
                    setStatusFilter(val as 'all' | ApprovalStatus)
                  }
                >
                  <SelectTrigger className="h-9 w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {translate(locale, 'admin.filterAll')}
                    </SelectItem>
                    <SelectItem value="pending">
                      {translate(locale, 'admin.statusPending')}
                    </SelectItem>
                    <SelectItem value="approved">
                      {translate(locale, 'admin.statusApproved')}
                    </SelectItem>
                    <SelectItem value="rejected">
                      {translate(locale, 'admin.statusRejected')}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Phone &amp; Email</TableHead>
                    <TableHead>Role &amp; Approval</TableHead>
                    <TableHead>Diagnosis (৳50)</TableHead>
                    <TableHead>Subscription (৳299 / 60)</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((rec) => (
                    <TableRow key={rec.user.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-foreground">
                            {rec.user.name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            @{rec.user.username}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col text-xs">
                          <span>{rec.user.phone || '—'}</span>
                          <span className="text-muted-foreground">
                            {rec.user.email || '—'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline">{rec.user.role}</Badge>
                          {statusBadge(rec.user.approvalStatus)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {rec.diagnosis.paid ? (
                          <Badge className="bg-positive-surface text-positive-foreground">
                            Paid (৳{rec.diagnosis.feeBdt})
                          </Badge>
                        ) : (
                          <Badge variant="outline">Unpaid</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1 text-xs tabular-nums">
                          <span>
                            {rec.subscription.status} ·{' '}
                            {rec.subscription.sessionsUsed}/
                            {rec.subscription.sessionsLimit} used
                          </span>
                          <Progress
                            value={rec.subscription.sessionsUsed}
                            max={rec.subscription.sessionsLimit}
                            className="h-1.5 w-28"
                            aria-label={`${rec.user.username} session usage`}
                          />
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1.5">
                          {rec.user.approvalStatus === 'pending' ? (
                            <>
                              <Button
                                type="button"
                                size="xs"
                                onClick={() => void handleDecision(rec, 'approve')}
                              >
                                {translate(locale, 'admin.approveBtn')}
                              </Button>
                              <Button
                                type="button"
                                size="xs"
                                variant="destructive"
                                onClick={() => void handleDecision(rec, 'reject')}
                              >
                                {translate(locale, 'admin.rejectBtn')}
                              </Button>
                            </>
                          ) : null}
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            onClick={() => setInspectedUser(rec)}
                          >
                            <Eye data-icon="inline-start" aria-hidden="true" />
                            <span>{translate(locale, 'admin.inspectBtn')}</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing" className="mt-0 flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>
                {translate(locale, 'admin.pendingPaymentsTitle')}
              </CardTitle>
              <CardDescription>
                {translate(locale, 'admin.pendingPaymentsDesc')}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {pendingPayments.length === 0 ? (
                <div className="rounded-xl border border-border bg-muted/25 p-5 text-sm text-muted-foreground">
                  {translate(locale, 'admin.pendingPaymentsEmpty')}
                </div>
              ) : (
                pendingPayments.map((pay) => {
                  const isBusy = busyPaymentId === pay.id;
                  return (
                    <div
                      key={pay.id}
                      data-payment-id={pay.id}
                      className="flex flex-col gap-3 rounded-xl border border-cue/35 bg-cue-surface/35 p-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-base font-bold text-foreground">
                            {pay.userName}
                          </span>
                          <Badge variant="outline">@{pay.username}</Badge>
                          <Badge variant="secondary">
                            {pay.packageType === 'diagnosis'
                              ? 'Speech Diagnosis · ৳50'
                              : '60-Session Pack · ৳299'}
                          </Badge>
                          <Badge className="bg-cue-surface text-cue-foreground uppercase">
                            {pay.paymentMethod} → {pay.merchantNumber}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-foreground">
                          <span>
                            TrxID:{' '}
                            <strong className="rounded bg-card px-1.5 py-0.5 font-mono text-primary">
                              {pay.txId}
                            </strong>
                          </span>
                          <span>Sender: {pay.senderNumber || '—'}</span>
                          <span>Phone: {pay.phone || '—'}</span>
                          <span className="text-muted-foreground tabular-nums">
                            Submitted: {formatShortDate(pay.createdAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          value={paymentNoteById[pay.id] ?? ''}
                          onChange={(e) =>
                            setPaymentNoteById((prev) => ({
                              ...prev,
                              [pay.id]: e.target.value,
                            }))
                          }
                          placeholder={translate(
                            locale,
                            'admin.paymentNotePlaceholder',
                          )}
                          aria-label={translate(
                            locale,
                            'admin.paymentNotePlaceholder',
                          )}
                          className="h-9 w-full bg-card sm:w-52"
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() =>
                            void handlePaymentDecision(pay, 'approve')
                          }
                        >
                          <CheckCircle2
                            data-icon="inline-start"
                            aria-hidden="true"
                          />
                          <span>{translate(locale, 'admin.approveBtn')}</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          disabled={isBusy}
                          onClick={() =>
                            void handlePaymentDecision(pay, 'reject')
                          }
                        >
                          <XCircle
                            data-icon="inline-start"
                            aria-hidden="true"
                          />
                          <span>{translate(locale, 'admin.rejectBtn')}</span>
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{translate(locale, 'admin.tabBilling')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              {paymentRequests.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Package</TableHead>
                      <TableHead>Gateway &amp; Receiver</TableHead>
                      <TableHead>Sender</TableHead>
                      <TableHead>TrxID</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paymentRequests.map((pay) => (
                      <TableRow key={pay.id}>
                        <TableCell>
                          <span className="font-medium">{pay.userName}</span>{' '}
                          <span className="text-xs text-muted-foreground">
                            (@{pay.username})
                          </span>
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {pay.packageType === 'diagnosis'
                            ? 'Diagnosis (৳50)'
                            : '60-Session Pack (৳299)'}
                        </TableCell>
                        <TableCell className="font-mono text-xs uppercase">
                          {pay.paymentMethod} · {pay.merchantNumber}
                        </TableCell>
                        <TableCell className="text-xs">
                          {pay.senderNumber || pay.phone || '—'}
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold">
                          {pay.txId}
                        </TableCell>
                        <TableCell>{statusBadge(pay.status)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                          {formatShortDate(pay.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : null}

              {billingTransactions.length === 0 &&
              paymentRequests.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {translate(locale, 'admin.billingEmpty')}
                </p>
              ) : billingTransactions.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Package</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Tx Reference</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {billingTransactions.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell>
                          <span className="font-medium">{tx.user.name}</span>{' '}
                          <span className="text-xs text-muted-foreground">
                            (@{tx.user.username})
                          </span>
                        </TableCell>
                        <TableCell className="text-xs">
                          {tx.user.phone || '—'} · {tx.user.email || '—'}
                        </TableCell>
                        <TableCell>{tx.planLabel}</TableCell>
                        <TableCell className="font-semibold text-primary tabular-nums">
                          ৳{tx.amountBdt}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {tx.txRef}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                          {formatShortDate(tx.timestamp)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="resets" className="mt-0 flex flex-col gap-5">
          {conveyCredentials ? (
            <div
              role="status"
              className="flex flex-col gap-3 rounded-xl border border-positive/40 bg-positive-surface/45 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-foreground">
                  {translate(locale, 'admin.conveyTitle', {
                    name: conveyCredentials.userName,
                  })}
                </h3>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => setConveyCredentials(null)}
                >
                  {translate(locale, 'admin.dismissBtn')}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                {translate(locale, 'admin.conveyDesc')}
              </p>
              <div className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-card p-3 text-xs sm:grid-cols-3">
                <div>
                  <span className="text-muted-foreground">Username</span>
                  <p className="font-mono font-semibold text-foreground">
                    @{conveyCredentials.username}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Contact</span>
                  <p className="font-medium text-foreground">
                    {conveyCredentials.phone || '—'} · {conveyCredentials.email || '—'}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">New Password</span>
                  <p className="font-mono text-sm font-bold text-primary">
                    {conveyCredentials.newPassword}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void copyCredentialsMessage(conveyCredentials)}
                >
                  <Copy data-icon="inline-start" aria-hidden="true" />
                  <span>{translate(locale, 'admin.copyCredentialsBtn')}</span>
                </Button>
                {conveyCredentials.email ? (
                  <Button asChild type="button" size="sm" variant="outline">
                    <a
                      href={`mailto:${conveyCredentials.email}?subject=${encodeURIComponent(
                        'Kotha Boli Password Reset',
                      )}&body=${encodeURIComponent(
                        `Hello ${conveyCredentials.userName},\n\nYour Kotha Boli password has been reset.\nUsername: ${conveyCredentials.username}\nNew Password: ${conveyCredentials.newPassword}\n\nPlease sign in at https://kothaboli.navojatralabs.com`,
                      )}`}
                    >
                      Email User
                    </a>
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>{translate(locale, 'admin.resetsTitle')}</CardTitle>
              <CardDescription>
                {translate(locale, 'admin.resetsDesc')}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {pendingResets.length === 0 ? (
                <div className="rounded-xl border border-border bg-muted/25 p-5 text-sm text-muted-foreground">
                  {translate(locale, 'admin.resetsEmpty')}
                </div>
              ) : (
                pendingResets.map((req) => {
                  const isBusy = busyResetId === req.id;
                  return (
                    <div
                      key={req.id}
                      data-reset-id={req.id}
                      className="flex flex-col gap-3 rounded-xl border border-cue/35 bg-cue-surface/35 p-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-base font-bold text-foreground">
                            {req.userName}
                          </span>
                          <Badge variant="outline">@{req.username}</Badge>
                          <Badge variant="secondary">{req.role}</Badge>
                          {resetStatusBadge(req.status)}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-foreground">
                          <span>Phone: {req.phone || '—'}</span>
                          <span>Email: {req.email || '—'}</span>
                          <span className="text-muted-foreground">
                            Submitted: {req.identifierSubmitted}
                          </span>
                          <span className="text-muted-foreground tabular-nums">
                            {formatShortDate(req.createdAt)}
                          </span>
                        </div>
                        {req.userNote ? (
                          <p className="text-xs text-muted-foreground">
                            Note: {req.userNote}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          type="text"
                          autoComplete="off"
                          value={resetPasswordById[req.id] ?? ''}
                          onChange={(e) =>
                            setResetPasswordById((prev) => ({
                              ...prev,
                              [req.id]: e.target.value,
                            }))
                          }
                          placeholder={translate(
                            locale,
                            'admin.newPasswordPlaceholder',
                          )}
                          aria-label={translate(
                            locale,
                            'admin.newPasswordPlaceholder',
                          )}
                          className="h-9 w-full bg-card font-mono sm:w-48"
                        />
                        <Input
                          type="text"
                          autoComplete="off"
                          value={resetNoteById[req.id] ?? ''}
                          onChange={(e) =>
                            setResetNoteById((prev) => ({
                              ...prev,
                              [req.id]: e.target.value,
                            }))
                          }
                          placeholder={translate(locale, 'admin.notePlaceholder')}
                          aria-label={translate(locale, 'admin.notePlaceholder')}
                          className="h-9 w-full bg-card sm:w-44"
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => void handleResolveReset(req)}
                        >
                          <KeyRound data-icon="inline-start" aria-hidden="true" />
                          <span>{translate(locale, 'admin.setPasswordBtn')}</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => void handleDismissReset(req)}
                        >
                          <span>{translate(locale, 'admin.dismissBtn')}</span>
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          {passwordResets.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>{translate(locale, 'admin.tabResets')}</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Submitted As</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Note</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {passwordResets.map((req) => (
                      <TableRow key={req.id}>
                        <TableCell>
                          <span className="font-medium">{req.userName}</span>{' '}
                          <span className="text-xs text-muted-foreground">
                            (@{req.username})
                          </span>
                        </TableCell>
                        <TableCell className="text-xs">
                          {req.phone || '—'} · {req.email || '—'}
                        </TableCell>
                        <TableCell className="text-xs">
                          {req.identifierSubmitted}
                        </TableCell>
                        <TableCell>{resetStatusBadge(req.status)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {req.adminNote || req.userNote || '—'}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                          {formatShortDate(req.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="sessions" className="mt-0 flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>{translate(locale, 'admin.tabSessions')}</CardTitle>
            </CardHeader>
            <CardContent>
              {(overview?.sessionLogs ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {translate(locale, 'admin.sessionsEmpty')}
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Patient</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Word Practiced</TableHead>
                      <TableHead>Session Key</TableHead>
                      <TableHead>Timestamp</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(overview?.sessionLogs ?? []).map((log) => (
                      <TableRow key={log.id}>
                        <TableCell>
                          {log.name}{' '}
                          <span className="text-xs text-muted-foreground">
                            (@{log.username})
                          </span>
                        </TableCell>
                        <TableCell className="text-xs">
                          {log.phone || '—'} · {log.email || '—'}
                        </TableCell>
                        <TableCell className="font-bengali font-semibold">
                          {log.wordText}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {log.sessionKey}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                          {formatShortDate(log.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                {translate(locale, 'admin.clinicalSectionTitle')}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {appState.words.map((word) => (
                <div
                  key={word.id}
                  className="flex flex-col gap-1.5 rounded-xl border border-border bg-muted/20 p-3.5 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bengali font-semibold">
                      {word.spokenWord} → {word.expectedWord}
                    </span>
                    <Badge
                      className={
                        word.mastered
                          ? 'bg-positive-surface text-positive-foreground'
                          : 'bg-cue-surface text-cue-foreground'
                      }
                    >
                      {word.repsCompleted}/{word.repsTarget} reps
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Patient ID: {word.patientId} · Pattern: {word.errorPattern}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reviews" className="mt-0">
          <Card>
            <CardHeader>
              <CardTitle>{translate(locale, 'admin.tabReviews')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {(overview?.reviews ?? []).map((rev) => (
                <div
                  key={rev.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-muted/20 p-4 sm:flex-row sm:items-start"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">
                        {rev.author}
                      </span>
                      <Badge variant="secondary">{rev.role}</Badge>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-cue-foreground tabular-nums">
                        <Star className="size-3.5 fill-current" aria-hidden="true" />
                        {rev.rating}/5
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {formatShortDate(rev.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-foreground">{rev.commentEn}</p>
                    <p className="font-bengali text-xs text-muted-foreground">
                      {rev.commentBn}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="xs"
                    variant="destructive"
                    onClick={() => void handleDeleteReview(rev.id)}
                  >
                    <Trash2 data-icon="inline-start" aria-hidden="true" />
                    <span>{translate(locale, 'admin.deleteReviewBtn')}</span>
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog
        open={Boolean(inspectedUser)}
        onOpenChange={(open) => {
          if (!open) {
            setInspectedUser(null);
            setDirectNewPassword('');
          }
        }}
      >
        <DialogContent className="sm:max-w-xl">
          {inspectedUser ? (
            <>
              <DialogHeader>
                <DialogTitle>
                  {translate(locale, 'admin.detailsModalTitle')}
                </DialogTitle>
                <DialogDescription>
                  {translate(locale, 'admin.detailsModalDesc', {
                    name: inspectedUser.user.name,
                  })}
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/25 p-3">
                  <span className="font-semibold text-foreground">
                    Account &amp; Contact
                  </span>
                  <span>ID: {inspectedUser.user.id}</span>
                  <span>Username: @{inspectedUser.user.username}</span>
                  <span>Phone: {inspectedUser.user.phone || '—'}</span>
                  <span>Email: {inspectedUser.user.email || '—'}</span>
                  <span>Role: {inspectedUser.user.role}</span>
                  <span>Status: {inspectedUser.user.approvalStatus}</span>
                  <span>
                    Registered: {formatShortDate(inspectedUser.user.createdAt)}
                  </span>
                  <span>
                    Reviewed: {formatShortDate(inspectedUser.user.reviewedAt)}
                  </span>
                  {inspectedUser.user.approvalNote ? (
                    <span>Note: {inspectedUser.user.approvalNote}</span>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/25 p-3">
                  <span className="font-semibold text-foreground">
                    Diagnosis &amp; Subscription
                  </span>
                  <span>
                    Diagnosis: {inspectedUser.diagnosis.paid ? 'Paid (৳50)' : 'Unpaid'}
                  </span>
                  <span>
                    Diagnosis TxRef: {inspectedUser.diagnosis.txRef || '—'}
                  </span>
                  <span>
                    Diagnosis Paid At:{' '}
                    {formatShortDate(inspectedUser.diagnosis.paidAt)}
                  </span>
                  <span>
                    Subscription: {inspectedUser.subscription.status} (৳
                    {inspectedUser.subscription.priceBdt})
                  </span>
                  <span>
                    Quota: {inspectedUser.subscription.sessionsUsed}/
                    {inspectedUser.subscription.sessionsLimit} used (
                    {inspectedUser.subscription.sessionsRemaining} left)
                  </span>
                  <span>
                    Sub TxRef: {inspectedUser.subscription.txRef || '—'}
                  </span>
                  <span>
                    Expires: {formatShortDate(inspectedUser.subscription.expiresAt)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-foreground">
                  Session History ({inspectedLogs.length})
                </span>
                {inspectedLogs.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    {translate(locale, 'admin.sessionsEmpty')}
                  </p>
                ) : (
                  <div className="flex max-h-40 flex-col gap-1.5 overflow-y-auto rounded-lg border border-border p-2.5 text-xs">
                    {inspectedLogs.map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="font-bengali font-medium">
                          {log.wordText}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {formatShortDate(log.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {conveyCredentials &&
              conveyCredentials.username === inspectedUser.user.username ? (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-positive/40 bg-positive-surface/45 px-3 py-2 text-xs"
                >
                  <span>
                    New Password:{' '}
                    <strong className="font-mono text-primary">
                      {conveyCredentials.newPassword}
                    </strong>
                  </span>
                  <Button
                    type="button"
                    size="xs"
                    onClick={() => void copyCredentialsMessage(conveyCredentials)}
                  >
                    <Copy data-icon="inline-start" aria-hidden="true" />
                    <span>{translate(locale, 'admin.copyCredentialsBtn')}</span>
                  </Button>
                </div>
              ) : null}

              <DialogFooter>
                {inspectedUser.user.role !== 'admin' ? (
                  <div className="mr-auto flex flex-wrap items-center gap-2">
                    <Input
                      type="text"
                      autoComplete="off"
                      value={directNewPassword}
                      onChange={(e) => setDirectNewPassword(e.target.value)}
                      placeholder={translate(
                        locale,
                        'admin.newPasswordPlaceholder',
                      )}
                      aria-label={translate(locale, 'admin.directResetTitle')}
                      className="h-8 w-44 font-mono text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={directResetBusy}
                      onClick={() => void handleDirectSetPassword(inspectedUser)}
                    >
                      <KeyRound data-icon="inline-start" aria-hidden="true" />
                      <span>{translate(locale, 'admin.setPasswordBtn')}</span>
                    </Button>
                  </div>
                ) : null}
                {inspectedUser.user.role !== 'admin' ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        void handleDecision(inspectedUser, 'approve')
                      }
                    >
                      <CheckCircle2 data-icon="inline-start" aria-hidden="true" />
                      <span>{translate(locale, 'admin.approveBtn')}</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() =>
                        void handleDecision(inspectedUser, 'reject')
                      }
                    >
                      <XCircle data-icon="inline-start" aria-hidden="true" />
                      <span>{translate(locale, 'admin.rejectBtn')}</span>
                    </Button>
                  </>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setInspectedUser(null)}
                >
                  Close
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
