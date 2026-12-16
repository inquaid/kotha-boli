import { expect, test, type Page } from '@playwright/test';

const routes = ['/', '/practice', '/therapist', '/admin'];

interface MockUser {
  id: string;
  username: string;
  email: string | null;
  phone: string | null;
  password: string;
  role: 'patient' | 'therapist' | 'admin';
  requested_role: 'patient' | 'therapist';
  approval_status: 'pending' | 'approved' | 'rejected';
  approval_note: string | null;
  patient_id: string;
  name: string;
  name_bn: string;
  created_at: string;
  reviewed_at: string | null;
  diagnosis_paid: boolean;
  diagnosis_paid_at: string | null;
  diagnosis_tx_ref: string | null;
  subscription_status: 'inactive' | 'active' | 'expired';
  sessions_used: number;
  subscription_started_at: string | null;
  subscription_expires_at: string | null;
  subscription_tx_ref: string | null;
}

interface MockPayment {
  id: string;
  user_id: string;
  username: string;
  user_name: string;
  phone: string | null;
  email: string | null;
  package_type: 'diagnosis' | 'subscription';
  amount_bdt: number;
  payment_method: 'bkash' | 'nagad' | 'rocket';
  merchant_number: string;
  sender_number: string | null;
  tx_id: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
}

interface MockReset {
  id: string;
  user_id: string;
  username: string;
  user_name: string;
  role: 'patient' | 'therapist' | 'admin';
  phone: string | null;
  email: string | null;
  identifier_submitted: string;
  user_note: string | null;
  status: 'pending' | 'resolved' | 'dismissed';
  admin_note: string | null;
  created_at: string;
  resolved_at: string | null;
}

async function installProductionApiMock(page: Page) {
  const now = new Date().toISOString();
  const users: MockUser[] = [
    {
      id: 'usr-admin',
      username: 'admin',
      email: null,
      phone: null,
      password: 'adminadmin',
      role: 'admin',
      requested_role: 'patient',
      approval_status: 'approved',
      approval_note: null,
      patient_id: 'adm-admin',
      name: 'Administrator',
      name_bn: 'Administrator',
      created_at: now,
      reviewed_at: now,
      diagnosis_paid: false,
      diagnosis_paid_at: null,
      diagnosis_tx_ref: null,
      subscription_status: 'inactive',
      sessions_used: 0,
      subscription_started_at: null,
      subscription_expires_at: null,
      subscription_tx_ref: null,
    },
  ];
  const payments: MockPayment[] = [];
  const reviews: Array<{
    id: string;
    author: string;
    author_bn: string;
    role: 'patient' | 'caregiver' | 'therapist';
    rating: number;
    comment_en: string;
    comment_bn: string;
    created_at: string;
  }> = [];
  const sessionLogs: Array<{
    id: string;
    user_id: string;
    username: string;
    name: string;
    phone: string | null;
    email: string | null;
    word_text: string;
    session_key: string;
    created_at: string;
  }> = [];
  const passwordResets: MockReset[] = [];
  const speechScans: Array<Record<string, unknown>> = [];
  let wordPlans: Array<Record<string, unknown>> = [];
  const therapistRules: Array<Record<string, unknown>> = [];
  const consumedKeys = new Set<string>();

  const formatUser = (u: MockUser) => ({
    id: u.id,
    username: u.username,
    email: u.email,
    phone: u.phone,
    role: u.role,
    requested_role: u.requested_role,
    approval_status: u.approval_status,
    approval_note: u.approval_note,
    patient_id: u.patient_id,
    name: u.name,
    name_bn: u.name_bn,
    created_at: u.created_at,
    reviewed_at: u.reviewed_at,
  });

  const formatEntitlements = (u: MockUser) => {
    const latestDiag =
      payments.find((p) => p.user_id === u.id && p.package_type === 'diagnosis') ??
      null;
    const latestSub =
      payments.find(
        (p) => p.user_id === u.id && p.package_type === 'subscription',
      ) ?? null;
    return {
      diagnosis: {
        paid: u.diagnosis_paid,
        fee_bdt: 50,
        paid_at: u.diagnosis_paid_at,
        tx_ref: u.diagnosis_tx_ref,
        latest_payment: latestDiag,
      },
      subscription: {
        status: u.subscription_status,
        plan_id: 'pack_60_monthly',
        price_bdt: 299,
        sessions_limit: 60,
        sessions_used: u.sessions_used,
        sessions_remaining:
          u.subscription_status === 'active'
            ? Math.max(0, 60 - u.sessions_used)
            : 0,
        started_at: u.subscription_started_at,
        expires_at: u.subscription_expires_at,
        tx_ref: u.subscription_tx_ref,
        latest_payment: latestSub,
      },
    };
  };

  await page.route(
    /^https?:\/\/(api-kothaboli\.navojatralabs\.com|localhost:8000|127\.0\.0\.1:8000)\/.*/,
    async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const path = url.pathname;
      const method = req.method();
      const authHeader = req.headers()['authorization'] ?? '';
      const tokenId = authHeader.replace(/^Bearer\s+/i, '');
      const currentUser = users.find((u) => `tok-${u.id}` === tokenId) ?? null;
      const body = req.postData()
        ? (JSON.parse(req.postData()!) as Record<string, unknown>)
        : {};

      const json = (status: number, payload: unknown) =>
        route.fulfill({
          status,
          contentType: 'application/json',
          body: JSON.stringify(payload),
        });

      if (path === '/auth/login' && method === 'POST') {
        const idRaw = String(body.identifier ?? '').trim().toLowerCase();
        const phoneNorm = idRaw.replace(/[\s\-()]+/g, '');
        const u = users.find(
          (x) =>
            x.username === idRaw ||
            (x.email ?? '').toLowerCase() === idRaw ||
            (x.phone ?? '').replace(/[\s\-()]+/g, '') === phoneNorm,
        );
        if (!u || u.password !== body.password) {
          return json(401, { detail: 'Invalid credentials' });
        }
        if (u.approval_status === 'pending') {
          return json(403, { detail: 'Your account is pending admin approval.' });
        }
        if (u.approval_status === 'rejected') {
          return json(403, {
            detail: `Your registration was rejected${u.approval_note ? `: ${u.approval_note}` : '.'}`,
          });
        }
        return json(200, {
          token: `tok-${u.id}`,
          user: formatUser(u),
          ...formatEntitlements(u),
        });
      }

      if (path === '/auth/register' && method === 'POST') {
        const username = String(body.username ?? '').trim().toLowerCase();
        const email = String(body.email ?? '').trim().toLowerCase();
        const phone = String(body.phone ?? '').trim().replace(/[\s\-()]+/g, '');
        const reqRole =
          String(body.requested_role ?? 'patient').toLowerCase() === 'therapist'
            ? 'therapist'
            : 'patient';
        if (users.some((u) => u.username === username)) {
          return json(409, { detail: 'Username is already taken' });
        }
        if (users.some((u) => (u.email ?? '').toLowerCase() === email)) {
          return json(409, { detail: 'Email is already registered' });
        }
        if (users.some((u) => u.phone === phone)) {
          return json(409, { detail: 'Phone number is already registered' });
        }
        const created: MockUser = {
          id: `usr-${users.length + 1}`,
          username,
          email,
          phone,
          password: String(body.password ?? ''),
          role: reqRole,
          requested_role: reqRole,
          approval_status: 'pending',
          approval_note: null,
          patient_id: reqRole === 'patient' ? `pat-${username}` : `ther-${username}`,
          name: String(body.name ?? username).trim(),
          name_bn: String(body.name ?? username).trim(),
          created_at: new Date().toISOString(),
          reviewed_at: null,
          diagnosis_paid: false,
          diagnosis_paid_at: null,
          diagnosis_tx_ref: null,
          subscription_status: 'inactive',
          sessions_used: 0,
          subscription_started_at: null,
          subscription_expires_at: null,
          subscription_tx_ref: null,
        };
        users.unshift(created);
        return json(200, {
          status: 'pending',
          message: 'Registration submitted. Waiting for admin approval.',
          user: formatUser(created),
        });
      }

      if (path === '/auth/forgot-password' && method === 'POST') {
        const rawIdentifier = String(body.identifier ?? '').trim();
        if (rawIdentifier.length < 3) {
          return json(422, { detail: 'Please enter a valid username, phone, or email.' });
        }
        const normalized = rawIdentifier.toLowerCase();
        const digits = rawIdentifier.replace(/[^\d+]/g, '');
        const target = users.find((u) => {
          if (u.username.toLowerCase() === normalized) return true;
          if ((u.email ?? '').toLowerCase() === normalized) return true;
          return Boolean(
            u.phone &&
              (u.phone === rawIdentifier ||
                u.phone === digits ||
                u.phone.slice(-10) === digits.slice(-10)),
          );
        });
        if (target && target.role !== 'admin' && target.approval_status !== 'rejected') {
          const existing = passwordResets.find(
            (r) => r.user_id === target.id && r.status === 'pending',
          );
          if (!existing) {
            passwordResets.unshift({
              id: `rst-${passwordResets.length + 1}`,
              user_id: target.id,
              username: target.username,
              user_name: target.name,
              role: target.role,
              phone: target.phone,
              email: target.email,
              identifier_submitted: rawIdentifier,
              user_note: (body.note as string) || null,
              status: 'pending',
              admin_note: null,
              created_at: new Date().toISOString(),
              resolved_at: null,
            });
          } else {
            existing.identifier_submitted = rawIdentifier;
            if (body.note) existing.user_note = String(body.note);
          }
        }
        return json(200, {
          status: 'submitted',
          message:
            'If a matching account exists, the administrator has been notified to reset your password and contact you.',
        });
      }

      if (path === '/auth/me' && method === 'GET') {
        if (!currentUser || currentUser.approval_status !== 'approved') {
          return json(401, { detail: 'Authentication required' });
        }
        return json(200, {
          token: `tok-${currentUser.id}`,
          user: formatUser(currentUser),
          ...formatEntitlements(currentUser),
        });
      }

      if (
        (path === '/billing/diagnosis' || path === '/billing/subscribe') &&
        method === 'POST'
      ) {
        if (!currentUser || currentUser.approval_status !== 'approved') {
          return json(401, { detail: 'Authentication required' });
        }
        const pkg = path === '/billing/diagnosis' ? 'diagnosis' : 'subscription';
        const txId = String(body.tx_ref ?? '').trim();
        if (
          payments.some(
            (p) =>
              p.tx_id.toLowerCase() === txId.toLowerCase() &&
              (p.status === 'pending' || p.status === 'approved'),
          )
        ) {
          return json(409, {
            detail: 'This Transaction ID has already been submitted.',
          });
        }
        const pay: MockPayment = {
          id: `pay-${payments.length + 1}`,
          user_id: currentUser.id,
          username: currentUser.username,
          user_name: currentUser.name,
          phone: currentUser.phone,
          email: currentUser.email,
          package_type: pkg,
          amount_bdt: pkg === 'diagnosis' ? 50 : 299,
          payment_method: String(body.payment_method ?? 'bkash') as
            | 'bkash'
            | 'nagad'
            | 'rocket',
          merchant_number: '01320356909',
          sender_number: (body.sender_number as string) ?? null,
          tx_id: txId,
          status: 'pending',
          admin_note: null,
          created_at: new Date().toISOString(),
          reviewed_at: null,
        };
        payments.unshift(pay);
        return json(200, { payment: pay, ...formatEntitlements(currentUser) });
      }

      if (path === '/therapy/session/consume' && method === 'POST') {
        if (!currentUser) return json(401, { detail: 'Authentication required' });
        const key = `${currentUser.id}:${String(body.session_key ?? '')}`;
        if (!consumedKeys.has(key)) {
          consumedKeys.add(key);
          currentUser.sessions_used += 1;
          sessionLogs.unshift({
            id: `cons-${sessionLogs.length + 1}`,
            user_id: currentUser.id,
            username: currentUser.username,
            name: currentUser.name,
            phone: currentUser.phone,
            email: currentUser.email,
            word_text: String(body.word_text ?? ''),
            session_key: String(body.session_key ?? ''),
            created_at: new Date().toISOString(),
          });
        }
        return json(200, formatEntitlements(currentUser).subscription);
      }

      if (path === '/reviews' && method === 'GET') {
        return json(200, reviews);
      }

      if (path === '/reviews' && method === 'POST') {
        if (!currentUser) return json(401, { detail: 'Authentication required' });
        const rev = {
          id: `rev-${reviews.length + 1}`,
          author: currentUser.name,
          author_bn: currentUser.name_bn,
          role: (String(body.role ?? 'patient') as
            | 'patient'
            | 'caregiver'
            | 'therapist'),
          rating: Number(body.rating ?? 5),
          comment_en: String(body.comment_en ?? ''),
          comment_bn: String(body.comment_bn ?? body.comment_en ?? ''),
          created_at: new Date().toISOString(),
        };
        reviews.unshift(rev);
        return json(200, rev);
      }

      if (path.startsWith('/admin/')) {
        if (!currentUser || currentUser.role !== 'admin') {
          return json(403, { detail: 'Admin access required' });
        }
        if (path === '/admin/overview' && method === 'GET') {
          const pending_count = users.filter((u) => u.approval_status === 'pending').length;
          const approved_count = users.filter((u) => u.approval_status === 'approved').length;
          const rejected_count = users.filter((u) => u.approval_status === 'rejected').length;
          const diagnosis_paid_count = users.filter(
            (u) => u.role === 'patient' && u.diagnosis_paid,
          ).length;
          const active_subscriptions_count = users.filter(
            (u) => u.role === 'patient' && u.subscription_status === 'active',
          ).length;
          const total_sessions_used = users
            .filter((u) => u.role === 'patient')
            .reduce((acc, u) => acc + u.sessions_used, 0);
          return json(200, {
            summary: {
              total_users: users.length,
              pending_count,
              approved_count,
              rejected_count,
              pending_payments_count: payments.filter((p) => p.status === 'pending').length,
              pending_resets_count: passwordResets.filter((r) => r.status === 'pending').length,
              diagnosis_paid_count,
              diagnosis_revenue_bdt: diagnosis_paid_count * 50,
              active_subscriptions_count,
              subscription_revenue_bdt: active_subscriptions_count * 299,
              total_sessions_used,
              total_reviews: reviews.length,
            },
            users: users.map((u) => ({
              user: formatUser(u),
              ...formatEntitlements(u),
            })),
            payment_requests: payments,
            password_resets: passwordResets,
            session_logs: sessionLogs,
            reviews,
          });
        }

        const userMatch = path.match(/^\/admin\/users\/([^/]+)\/(approve|reject)$/);
        if (userMatch && method === 'POST') {
          const [, uid, dec] = userMatch;
          const target = users.find((u) => u.id === uid);
          if (!target) return json(404, { detail: 'Account not found' });
          target.approval_status = dec === 'approve' ? 'approved' : 'rejected';
          if (dec === 'approve' && target.role !== 'admin') {
            target.role = target.requested_role;
          }
          target.approval_note = (body.note as string) || null;
          target.reviewed_at = new Date().toISOString();
          return json(200, {
            user: formatUser(target),
            ...formatEntitlements(target),
          });
        }

        const payMatch = path.match(/^\/admin\/payments\/([^/]+)\/(approve|reject)$/);
        if (payMatch && method === 'POST') {
          const [, pid, dec] = payMatch;
          const pay = payments.find((p) => p.id === pid);
          if (!pay) return json(404, { detail: 'Payment request not found' });
          const owner = users.find((u) => u.id === pay.user_id)!;
          pay.status = dec === 'approve' ? 'approved' : 'rejected';
          pay.admin_note =
            (body.note as string) ||
            (dec === 'reject'
              ? 'Transaction ID did not match mobile banking statement.'
              : null);
          pay.reviewed_at = new Date().toISOString();
          if (dec === 'approve') {
            if (pay.package_type === 'diagnosis') {
              owner.diagnosis_paid = true;
              owner.diagnosis_paid_at = pay.reviewed_at;
              owner.diagnosis_tx_ref = `${pay.payment_method.toUpperCase()}:${pay.tx_id}`;
            } else {
              owner.subscription_status = 'active';
              owner.sessions_used = 0;
              owner.subscription_started_at = pay.reviewed_at;
              owner.subscription_expires_at = new Date(
                Date.now() + 30 * 86400_000,
              ).toISOString();
              owner.subscription_tx_ref = `${pay.payment_method.toUpperCase()}:${pay.tx_id}`;
            }
          }
          return json(200, pay);
        }

        const resetResolveMatch = path.match(/^\/admin\/password-resets\/([^/]+)\/resolve$/);
        if (resetResolveMatch && method === 'POST') {
          const [, rid] = resetResolveMatch;
          const reqItem = passwordResets.find((r) => r.id === rid);
          if (!reqItem) return json(404, { detail: 'Password reset request not found' });
          const target = users.find((u) => u.id === reqItem.user_id);
          if (!target) return json(404, { detail: 'User not found' });
          if (target.role === 'admin' || target.username === 'admin') {
            return json(400, {
              detail: 'Admin password must be changed directly via SQL on the server.',
            });
          }
          const newPassword = String(body.new_password ?? '').trim();
          if (newPassword.length < 8) {
            return json(422, { detail: 'New password must be at least 8 characters.' });
          }
          target.password = newPassword;
          reqItem.status = 'resolved';
          reqItem.admin_note = (body.note as string) || null;
          reqItem.resolved_at = new Date().toISOString();
          return json(200, reqItem);
        }

        const resetDismissMatch = path.match(/^\/admin\/password-resets\/([^/]+)\/dismiss$/);
        if (resetDismissMatch && method === 'POST') {
          const [, rid] = resetDismissMatch;
          const reqItem = passwordResets.find((r) => r.id === rid);
          if (!reqItem) return json(404, { detail: 'Password reset request not found' });
          reqItem.status = 'dismissed';
          reqItem.admin_note = (body.note as string) || null;
          reqItem.resolved_at = new Date().toISOString();
          return json(200, reqItem);
        }

        const directResetMatch = path.match(/^\/admin\/users\/([^/]+)\/set-password$/);
        if (directResetMatch && method === 'POST') {
          const [, uid] = directResetMatch;
          const target = users.find((u) => u.id === uid);
          if (!target) return json(404, { detail: 'Account not found' });
          if (target.role === 'admin' || target.username === 'admin') {
            return json(400, {
              detail: 'Admin password must be changed directly via SQL on the server.',
            });
          }
          const newPassword = String(body.new_password ?? '').trim();
          if (newPassword.length < 8) {
            return json(422, { detail: 'New password must be at least 8 characters.' });
          }
          target.password = newPassword;
          const resolvedAt = new Date().toISOString();
          for (const reqItem of passwordResets) {
            if (reqItem.user_id === target.id && reqItem.status === 'pending') {
              reqItem.status = 'resolved';
              reqItem.admin_note = (body.note as string) || 'Password reset directly by admin.';
              reqItem.resolved_at = resolvedAt;
            }
          }
          return json(200, {
            user: formatUser(target),
            ...formatEntitlements(target),
          });
        }
      }

      if (path === '/practice/state' && method === 'GET') {
        if (!currentUser || currentUser.approval_status !== 'approved') {
          return json(401, { detail: 'Authentication required' });
        }
        return json(200, {
          recordings: speechScans.filter((r) => r.patientId === currentUser.patient_id),
          words: wordPlans.filter((w) => w.patientId === currentUser.patient_id),
          learned_rules: therapistRules.filter(
            (r) => r.patientId === currentUser.patient_id,
          ),
        });
      }

      if (path === '/practice/scans' && method === 'POST') {
        if (!currentUser || currentUser.approval_status !== 'approved') {
          return json(401, { detail: 'Authentication required' });
        }
        const rec: Record<string, unknown> = {
          ...(body.recording as Record<string, unknown>),
          patientId: currentUser.patient_id,
        };
        speechScans.unshift(rec);
        const newWords = ((body.new_words as Array<Record<string, unknown>>) ?? []).map(
          (w) => ({ ...w, patientId: currentUser.patient_id }),
        );
        const preserved = wordPlans.filter(
          (w) => w.patientId !== currentUser.patient_id || Boolean(w.mastered),
        );
        wordPlans = [...newWords, ...preserved];
        return json(200, { status: 'saved', recording_id: String(rec.id ?? 'rec-1') });
      }

      const practiceWordMatch = path.match(/^\/practice\/words\/([^/]+)$/);
      if (practiceWordMatch && method === 'PUT') {
        if (!currentUser || currentUser.approval_status !== 'approved') {
          return json(401, { detail: 'Authentication required' });
        }
        const [, wid] = practiceWordMatch;
        const updatedWord = {
          ...(body.word as Record<string, unknown>),
          id: wid,
          patientId: currentUser.patient_id,
        };
        const idx = wordPlans.findIndex((w) => w.id === wid);
        if (idx >= 0) {
          wordPlans[idx] = updatedWord;
        } else {
          wordPlans.unshift(updatedWord);
        }
        return json(200, { status: 'updated', word_id: wid });
      }

      if (path === '/therapist/overview' && method === 'GET') {
        if (
          !currentUser ||
          (currentUser.role !== 'therapist' && currentUser.role !== 'admin') ||
          currentUser.approval_status !== 'approved'
        ) {
          return json(403, { detail: 'Therapist access required' });
        }
        const patientUsers = users.filter(
          (u) => u.role === 'patient' && u.approval_status === 'approved',
        );
        return json(200, {
          patients: patientUsers.map((u) => ({
            id: u.patient_id,
            name: u.name,
            name_bn: u.name_bn,
            total_sessions: speechScans.filter((r) => r.patientId === u.patient_id).length,
            total_attempts: wordPlans
              .filter((w) => w.patientId === u.patient_id)
              .reduce((acc, w) => acc + Number(w.repsCompleted ?? 0), 0),
          })),
          recordings: speechScans,
          words: wordPlans,
          learned_rules: therapistRules,
        });
      }

      const therapistAdjustMatch = path.match(/^\/therapist\/words\/([^/]+)\/adjust$/);
      if (therapistAdjustMatch && method === 'POST') {
        if (
          !currentUser ||
          (currentUser.role !== 'therapist' && currentUser.role !== 'admin') ||
          currentUser.approval_status !== 'approved'
        ) {
          return json(403, { detail: 'Therapist access required' });
        }
        const [, wid] = therapistAdjustMatch;
        const idx = wordPlans.findIndex((w) => w.id === wid);
        if (idx < 0) return json(404, { detail: 'Patient word plan not found' });
        const pid = String(wordPlans[idx].patientId);
        const updatedWord = {
          ...(body.word as Record<string, unknown>),
          id: wid,
          patientId: pid,
        };
        wordPlans[idx] = updatedWord;
        const newRule: Record<string, unknown> = {
          ...(body.rule as Record<string, unknown>),
          id: String((body.rule as Record<string, unknown>).id ?? `rule-${therapistRules.length + 1}`),
          patientId: pid,
        };
        const dupIdx = therapistRules.findIndex(
          (r) =>
            r.patientId === newRule.patientId &&
            r.errorPattern === newRule.errorPattern &&
            r.expectedOverride === newRule.expectedOverride,
        );
        if (dupIdx >= 0) therapistRules.splice(dupIdx, 1);
        therapistRules.unshift(newRule);
        return json(200, { word: updatedWord, rule: newRule });
      }

      const therapistDelRuleMatch = path.match(/^\/therapist\/rules\/([^/]+)$/);
      if (therapistDelRuleMatch && method === 'DELETE') {
        if (
          !currentUser ||
          (currentUser.role !== 'therapist' && currentUser.role !== 'admin') ||
          currentUser.approval_status !== 'approved'
        ) {
          return json(403, { detail: 'Therapist access required' });
        }
        const [, rid] = therapistDelRuleMatch;
        const idx = therapistRules.findIndex((r) => r.id === rid);
        if (idx >= 0) therapistRules.splice(idx, 1);
        return json(200, { status: 'deleted', rule_id: rid });
      }

      return route.abort();
    },
  );
}

test.beforeEach(async ({ page }) => {
  if (process.env.PLAYWRIGHT_USE_LIVE_API !== '1') {
    await installProductionApiMock(page);
  }
});

for (const route of routes) {
  test(`route ${route} renders with zero horizontal overflow`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(route);
    await expect(page.locator('header nav')).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(2);
    expect(errors).toEqual([]);
  });
}

test('production UI hides demo accounts, disables autofill, and isolates role navigation', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('header [data-hydrated="true"]').waitFor();
  await expect(page.getByText('Simple, Transparent Pricing')).toBeVisible();
  await expect(page.getByText('৳50').first()).toBeVisible();
  await expect(page.getByText('৳299').first()).toBeVisible();
  await expect(
    page.getByText(/No reviews published yet/i),
  ).toBeVisible();

  const nav = page.locator('header nav');
  await expect(nav.getByRole('link', { name: 'Overview' })).toBeVisible();
  await expect(nav.getByRole('link', { name: /Patient/i })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: /Therapist/i })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: /Admin/i })).toHaveCount(0);

  // Sign-In modal has no quick demo accounts and no autofill
  await nav.getByRole('button', { name: /Sign In|লগইন/i }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/Quick demo accounts/i)).toHaveCount(0);
  await expect(dialog.getByLabel(/Username, phone, or email/i)).toHaveValue('');
  await expect(dialog.getByLabel(/Username, phone, or email/i)).toHaveAttribute(
    'autocomplete',
    'off',
  );
  await expect(dialog.getByLabel('Password')).toHaveValue('');
  await expect(dialog.getByLabel('Password')).toHaveAttribute('autocomplete', 'off');

  // Sign in as SQL-seeded admin (admin / adminadmin) -> sees only Admin nav link
  await dialog.getByLabel(/Username, phone, or email/i).fill('admin');
  await dialog.getByLabel('Password').fill('adminadmin');
  await dialog.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(dialog).toBeHidden();

  await expect(nav.getByRole('link', { name: 'Admin' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Patient' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Therapist' })).toHaveCount(0);

  // Admin visiting /practice is blocked
  await page.goto('/practice');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await page.getByRole('button', { name: /English/i }).click();
  await expect(page.getByText('Patient Sign-In Required')).toBeVisible();
});

test('real registration (patient & therapist), admin approval, mobile banking (01320356909) verification, therapy, and review', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await page.locator('header [data-hydrated="true"]').waitFor();
  const nav = page.locator('header nav');

  // 1. Register patient & therapist accounts
  await nav.getByRole('button', { name: /Sign In|লগইন/i }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: 'Create Account' }).click();
  await dialog.getByLabel('Full name').fill('Rafi Hasan');
  await dialog.getByLabel('Username').fill('rafi_real');
  await dialog.getByLabel('Phone number').fill('+8801811223344');
  await dialog.getByLabel('Email address').fill('rafi@example.com');
  await dialog.getByLabel('Password').fill('RealPass#2026');
  await dialog.getByRole('button', { name: 'Submit Registration' }).click();
  await expect(
    dialog.getByText(/Registration Submitted · Pending Admin Approval/i),
  ).toBeVisible();

  await dialog.getByRole('button', { name: 'Back to Sign In' }).click();
  await dialog.getByRole('tab', { name: 'Create Account' }).click();
  await dialog.getByRole('button', { name: 'Therapist' }).click();
  await dialog.getByLabel('Full name').fill('Dr. Tariq Ahmed');
  await dialog.getByLabel('Username').fill('dr_tariq');
  await dialog.getByLabel('Phone number').fill('+8801611223344');
  await dialog.getByLabel('Email address').fill('tariq@example.com');
  await dialog.getByLabel('Password').fill('RealPass#2026');
  await dialog.getByRole('button', { name: 'Submit Registration' }).click();
  await expect(
    dialog.getByText(/Your therapist registration for Dr\. Tariq Ahmed/i),
  ).toBeVisible();

  // Pending login is blocked
  await dialog.getByRole('button', { name: 'Back to Sign In' }).click();
  await dialog.getByLabel(/Username, phone, or email/i).fill('+8801811223344');
  await dialog.getByLabel('Password').fill('RealPass#2026');
  await dialog.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(dialog.getByText(/pending admin approval/i)).toBeVisible();

  // 2. Admin signs in (no prefilled credentials!) and approves both accounts
  await dialog.getByLabel(/Username, phone, or email/i).fill('admin');
  await dialog.getByLabel('Password').fill('adminadmin');
  await dialog.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(dialog).toBeHidden();

  await nav.getByRole('link', { name: 'Admin' }).click();
  await page.locator('main [data-hydrated="true"]').waitFor();
  const pendingPanel = page.getByRole('tabpanel', { name: /Pending Approvals/i });
  await pendingPanel
    .locator('[data-slot="card-content"] > div.rounded-xl')
    .filter({ hasText: 'Rafi Hasan' })
    .getByRole('button', { name: 'Accept' })
    .click();
  await pendingPanel
    .locator('[data-slot="card-content"] > div.rounded-xl')
    .filter({ hasText: 'Dr. Tariq Ahmed' })
    .getByRole('button', { name: 'Accept' })
    .click();
  await expect(
    pendingPanel.getByText('No pending registrations right now.'),
  ).toBeVisible();

  // 3. Approved patient signs in via phone -> transcript starts empty (no presets / no Reset Demo)
  await nav.getByRole('button', { name: /Sign Out|লগআউট/i }).click();
  await page.goto('/practice');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await page.getByRole('button', { name: /English/i }).click();
  await page.locator('main').getByRole('button', { name: 'Sign In' }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByLabel(/Username, phone, or email/i).fill('+8801811223344');
  await dialog.getByLabel('Password').fill('RealPass#2026');
  await dialog.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(dialog).toBeHidden();

  await expect(page.getByLabel(/Spoken transcript/i)).toHaveValue('');
  await expect(page.getByRole('button', { name: /Reset Demo/i })).toHaveCount(0);
  await expect(page.getByText(/Quick speech samples/i)).toHaveCount(0);

  await page.getByLabel(/Spoken transcript/i).fill('আমি সকালে হাত খাই');
  await page.getByRole('button', { name: 'Scan Speech & Find Words' }).click();
  await expect(
    page.getByText('Unlock Full Speech Diagnosis (৳50 One-Time Fee)'),
  ).toBeVisible();

  // 4. Mobile banking box has no prefilled sender number & submits TrxID to Admin
  await page.getByRole('button', { name: /Unlock Diagnosis · ৳50/i }).first().click();
  const billingDialog = page.getByRole('dialog');
  await expect(billingDialog.getByText('01320356909').first()).toBeVisible();
  await expect(billingDialog.getByLabel(/Your sender mobile number/i)).toHaveValue('');
  await billingDialog.getByLabel(/Your sender mobile number/i).fill('01811223344');
  await billingDialog.getByLabel(/Transaction ID/i).fill('BKX50DIAG1');
  await billingDialog.getByRole('button', { name: 'Submit Payment for Verification' }).click();
  await expect(
    billingDialog.getByText(/Payment Submitted · Pending Admin Verification/i),
  ).toBeVisible();
  await billingDialog.getByRole('button', { name: 'Done' }).click();

  await page.getByRole('button', { name: /Subscribe · ৳299 \/ mo/i }).first().click();
  await billingDialog.getByRole('button', { name: 'Nagad' }).click();
  await billingDialog.getByLabel(/Your sender mobile number/i).fill('01811223344');
  await billingDialog.getByLabel(/Transaction ID/i).fill('NGD299OK1');
  await billingDialog.getByRole('button', { name: 'Submit Payment for Verification' }).click();
  await billingDialog.getByRole('button', { name: 'Done' }).click();

  // 5. Admin verifies both payments on /admin
  await nav.getByRole('button', { name: /Sign Out|লগআউট/i }).click();
  await page.goto('/admin');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await page.locator('main').getByRole('button', { name: 'Sign In' }).click();
  await dialog.getByLabel(/Username, phone, or email/i).fill('admin');
  await dialog.getByLabel('Password').fill('adminadmin');
  await dialog.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(dialog).toBeHidden();

  await page.getByRole('tab', { name: /Payments & Billing/i }).click();
  const billingPanel = page.getByRole('tabpanel', { name: /Payments & Billing/i });
  await billingPanel.locator('[data-payment-id]').filter({ hasText: 'BKX50DIAG1' }).getByRole('button', { name: 'Accept' }).click();
  await billingPanel.locator('[data-payment-id]').filter({ hasText: 'NGD299OK1' }).getByRole('button', { name: 'Accept' }).click();

  // 6. Patient signs back in -> completes 1-word therapy session & posts review
  await nav.getByRole('button', { name: /Sign Out|লগআউট/i }).click();
  await page.goto('/practice');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await page.getByRole('button', { name: /English/i }).click();
  await page.locator('main').getByRole('button', { name: 'Sign In' }).click();
  await dialog.getByLabel(/Username, phone, or email/i).fill('rafi_real');
  await dialog.getByLabel('Password').fill('RealPass#2026');
  await dialog.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(dialog).toBeHidden();

  await expect(page.getByText('Diagnosis Unlocked (৳50 Paid)').first()).toBeVisible();
  await expect(page.getByText(/Active · 60\/60 sessions left/i)).toBeVisible();

  await page.getByLabel(/Spoken transcript/i).fill('আমি সকালে হাত খাই');
  await page.getByRole('button', { name: 'Scan Speech & Find Words' }).click();
  await page.getByRole('button', { name: /Start Session/i }).first().click();

  await page.getByRole('button', { name: /Comfortable & clear/i }).click();
  await expect(page.getByText(/Active · 59\/60 sessions left/i)).toBeVisible();
  await page.getByRole('button', { name: /Pronounced word properly/i }).click();
  await expect(page.getByText('Word session complete')).toBeVisible();
  await page.getByRole('button', { name: 'Leave a Review' }).click();
  await page.getByLabel(/Your review/i).fill('Real patient session flow worked smoothly.');
  await page.getByRole('button', { name: 'Post Review' }).click();

  // 7. Approved therapist signs in via email -> sees Therapist nav link AND real patient word plans synced from backend
  await nav.getByRole('button', { name: /Sign Out|লগআউট/i }).click();
  await page.goto('/therapist');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await page.locator('main').getByRole('button', { name: 'Sign In' }).click();
  await dialog.getByLabel(/Username, phone, or email/i).fill('tariq@example.com');
  await dialog.getByLabel('Password').fill('RealPass#2026');
  await dialog.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(dialog).toBeHidden();
  await expect(nav.getByRole('link', { name: 'Therapist' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Patient' })).toHaveCount(0);

  await expect(page.getByText(/Active Word Plans: 2/i)).toBeVisible();
  await expect(page.getByText(/Mastered Words: 1/i)).toBeVisible();
  await expect(page.getByText(/Saved scans: 2/i)).toBeVisible();
  await expect(page.getByText('Rafi Hasan').first()).toBeVisible();
  await page.getByRole('button', { name: 'Adjust & Teach AI' }).first().click();
  await page.getByRole('button', { name: 'Save & Teach AI' }).click();
  await expect(page.getByText(/Learned AI Rules: 1/i)).toBeVisible();

  // 8. Forgot Password -> Admin notification -> Admin sets new password -> User signs in
  await nav.getByRole('button', { name: /Sign Out|লগআউট/i }).click();
  await page.goto('/');
  await nav.getByRole('button', { name: /Sign In|সাইন ইন/i }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: /Forgot password\?/i }).click();
  await expect(dialog.getByLabel(/Username, phone, or email/i)).toHaveValue('');
  await dialog.getByLabel(/Username, phone, or email/i).fill('+8801811223344');
  await dialog.getByLabel(/Optional note for admin/i).fill('Please WhatsApp me the reset password.');
  await dialog.getByRole('button', { name: 'Notify Admin to Reset Password' }).click();
  await expect(dialog.getByText('Password Reset Request Sent')).toBeVisible();
  await dialog.getByRole('button', { name: 'Back to Sign In' }).click();
  await dialog.getByRole('button', { name: 'Close' }).click();

  await page.goto('/admin');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await page.locator('main').getByRole('button', { name: 'Sign In' }).click();
  await dialog.getByLabel(/Username, phone, or email/i).fill('admin');
  await dialog.getByLabel('Password').fill('adminadmin');
  await dialog.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(dialog).toBeHidden();

  await expect(
    page.getByText(/1 pending password reset request\(s\) need admin action\./i),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Review Requests' }).click();
  await expect(page.getByText('@rafi_real').first()).toBeVisible();
  await page.getByPlaceholder('New password (8+ chars)').fill('NewPass#2026');
  await page.getByRole('button', { name: 'Set Password' }).click();
  await expect(page.getByText(/Password Updated · Ready to Convey/i)).toBeVisible();
  await expect(page.getByText('NewPass#2026').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy Message for User' })).toBeVisible();

  await nav.getByRole('button', { name: /Sign Out|লগআউট/i }).click();
  await page.goto('/practice');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await page.getByRole('button', { name: /English/i }).click();
  await page.locator('main').getByRole('button', { name: 'Sign In' }).click();
  await dialog.getByLabel(/Username, phone, or email/i).fill('rafi_real');
  await dialog.getByLabel('Password').fill('RealPass#2026');
  await dialog.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(dialog.getByRole('alert')).toContainText(/Invalid/i);

  await dialog.getByLabel('Password').fill('NewPass#2026');
  await dialog.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(dialog).toBeHidden();
  await expect(nav.getByRole('link', { name: 'Patient' })).toBeVisible();
});
