import { PRIMARY_OUTLET, type Router } from '@angular/router';

const PAYMENT_RETURN_STATUS = {
  SUCCESS: 'success',
  APPROVED: 'approved',
} as const;

const SAFE_APPROVED_PAYMENT_RETURN_URL = '/perfil?status=approved';

export const MERCADO_PAGO_RETURN_QUERY_PARAMS = [
  'status',
  'collection_status',
  'collection_id',
  'payment_id',
  'external_reference',
  'payment_type',
  'merchant_order_id',
  'preference_id',
  'site_id',
  'processing_mode',
  'merchant_account_id',
] as const;

export type MercadoPagoReturnQueryParam = (typeof MERCADO_PAGO_RETURN_QUERY_PARAMS)[number];

function extractSinglePaymentId(value: unknown): string | null {
  const candidates = Array.isArray(value) ? value : [value];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const trimmed = candidate.trim();
    const lowered = trimmed.toLowerCase();
    if (trimmed && lowered !== 'null' && lowered !== 'undefined') {
      return trimmed;
    }
  }
  return null;
}

export function extractPaymentReturnId(params: Record<string, unknown>): string | null {
  return extractSinglePaymentId(params['payment_id']) ?? extractSinglePaymentId(params['collection_id']);
}

export function hasPaymentReturnQueryParams(params: Record<string, unknown>): boolean {
  return MERCADO_PAGO_RETURN_QUERY_PARAMS.some((key) => {
    const value = params[key];
    return value !== undefined && value !== null;
  });
}

export function buildClearedPaymentReturnQueryParams(): Record<MercadoPagoReturnQueryParam, null> {
  return {
    status: null,
    collection_status: null,
    collection_id: null,
    payment_id: null,
    external_reference: null,
    payment_type: null,
    merchant_order_id: null,
    preference_id: null,
    site_id: null,
    processing_mode: null,
    merchant_account_id: null,
  };
}

export function normalizePaymentReturnStatus(status: unknown): string | null {
  const statuses = Array.isArray(status) ? status : [status];
  const normalizedStatuses = statuses
    .filter((value): value is string => typeof value === 'string')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  return normalizedStatuses.some(
    (value) => value === PAYMENT_RETURN_STATUS.SUCCESS || value === PAYMENT_RETURN_STATUS.APPROVED,
  )
    ? PAYMENT_RETURN_STATUS.SUCCESS
    : (normalizedStatuses[0] ?? null);
}

export function getSafeApprovedPaymentReturnUrl(router: Router, returnUrl: unknown): string | null {
  if (typeof returnUrl !== 'string' || !returnUrl.startsWith('/') || returnUrl.startsWith('//')) {
    return null;
  }

  try {
    const urlTree = router.parseUrl(returnUrl);
    const primaryPath = urlTree.root.children[PRIMARY_OUTLET]?.segments
      .map((segment) => segment.path)
      .join('/');

    if (
      primaryPath !== 'perfil' ||
      normalizePaymentReturnStatus(urlTree.queryParamMap.getAll('status')) !==
        PAYMENT_RETURN_STATUS.SUCCESS
    ) {
      return null;
    }

    const paymentId = extractPaymentReturnId({
      payment_id: urlTree.queryParamMap.getAll('payment_id'),
      collection_id: urlTree.queryParamMap.getAll('collection_id'),
    });
    // Only a numeric Mercado Pago id is carried over, so /perfil can still confirm the payment.
    return paymentId && /^\d+$/.test(paymentId)
      ? `${SAFE_APPROVED_PAYMENT_RETURN_URL}&payment_id=${paymentId}`
      : SAFE_APPROVED_PAYMENT_RETURN_URL;
  } catch {
    return null;
  }
}
