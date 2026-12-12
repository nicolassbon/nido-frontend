import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { describe, beforeEach, expect, it } from 'vitest';
import {
  buildClearedPaymentReturnQueryParams,
  extractPaymentReturnId,
  getSafeApprovedPaymentReturnUrl,
  hasPaymentReturnQueryParams,
  MERCADO_PAGO_RETURN_QUERY_PARAMS,
  normalizePaymentReturnStatus,
} from './payment-return';

describe('payment-return helpers', () => {
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RouterTestingModule.withRoutes([])],
    });
    router = TestBed.inject(Router);
  });

  describe('normalizePaymentReturnStatus', () => {
    it('normalizes approved and success to success', () => {
      expect(normalizePaymentReturnStatus('approved')).toBe('success');
      expect(normalizePaymentReturnStatus('  ApPrOvEd  ')).toBe('success');
      expect(normalizePaymentReturnStatus(['pending', 'APPROVED'])).toBe('success');
    });

    it('returns lowercased non-empty status for other values', () => {
      expect(normalizePaymentReturnStatus('  In_Process ')).toBe('in_process');
      expect(normalizePaymentReturnStatus('REFUNDED')).toBe('refunded');
      expect(normalizePaymentReturnStatus('')).toBeNull();
      expect(normalizePaymentReturnStatus(null)).toBeNull();
    });
  });

  describe('extractPaymentReturnId', () => {
    it('prefers payment_id over collection_id and trims whitespace', () => {
      expect(extractPaymentReturnId({ payment_id: '  193419397451  ', collection_id: '999' })).toBe('193419397451');
    });

    it('falls back to collection_id when payment_id is absent or null literal', () => {
      expect(extractPaymentReturnId({ collection_id: '123456' })).toBe('123456');
      expect(extractPaymentReturnId({ payment_id: 'null', collection_id: '789012' })).toBe('789012');
    });

    it('handles array values and ignores empty or null/undefined placeholders', () => {
      expect(extractPaymentReturnId({ payment_id: ['null', ' 555 '] })).toBe('555');
      expect(extractPaymentReturnId({ payment_id: 'null', collection_id: 'undefined' })).toBeNull();
      expect(extractPaymentReturnId({ status: 'approved' })).toBeNull();
    });
  });

  describe('MERCADO_PAGO_RETURN_QUERY_PARAMS and clearing', () => {
    it('builds null query params for all 11 Mercado Pago return parameters', () => {
      const cleared = buildClearedPaymentReturnQueryParams();
      expect(Object.keys(cleared).sort()).toEqual([
        'collection_id',
        'collection_status',
        'external_reference',
        'merchant_account_id',
        'merchant_order_id',
        'payment_id',
        'payment_type',
        'preference_id',
        'processing_mode',
        'site_id',
        'status',
      ]);
      for (const key of MERCADO_PAGO_RETURN_QUERY_PARAMS) {
        expect(cleared[key]).toBeNull();
      }
    });

    it('detects whether any Mercado Pago return query param is present', () => {
      expect(hasPaymentReturnQueryParams({ preference_id: 'pref-1' })).toBe(true);
      expect(hasPaymentReturnQueryParams({ payment_id: '123' })).toBe(true);
      expect(hasPaymentReturnQueryParams({ tab: 'general' })).toBe(false);
      expect(hasPaymentReturnQueryParams({})).toBe(false);
    });
  });

  describe('getSafeApprovedPaymentReturnUrl', () => {
    it('preserves safe approved perfil return URL', () => {
      expect(getSafeApprovedPaymentReturnUrl(router, '/perfil?status=approved')).toBe('/perfil?status=approved');
      expect(getSafeApprovedPaymentReturnUrl(router, '/perfil?status=pending')).toBeNull();
      expect(getSafeApprovedPaymentReturnUrl(router, '//evil.example/perfil?status=approved')).toBeNull();
    });

    it('keeps a numeric Mercado Pago payment id so /perfil can confirm the payment', () => {
      expect(getSafeApprovedPaymentReturnUrl(router, '/perfil?status=approved&payment_id=123')).toBe(
        '/perfil?status=approved&payment_id=123',
      );
      expect(getSafeApprovedPaymentReturnUrl(router, '/perfil?status=success&collection_id=456')).toBe(
        '/perfil?status=approved&payment_id=456',
      );
    });

    it('drops a payment id that is not numeric', () => {
      expect(
        getSafeApprovedPaymentReturnUrl(router, '/perfil?status=approved&payment_id=1%26status%3Dfailure'),
      ).toBe('/perfil?status=approved');
      expect(getSafeApprovedPaymentReturnUrl(router, '/perfil?status=approved&payment_id=abc')).toBe(
        '/perfil?status=approved',
      );
    });
  });
});
