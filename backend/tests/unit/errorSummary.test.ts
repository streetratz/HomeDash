import { describe, expect, it } from 'vitest';
import { errorSummary } from '../../src/lib/logger.js';

describe('errorSummary', () => {
  it('keeps the error name and a well-formed code but never the message', () => {
    const err = Object.assign(new Error('token exchange failed: {"secret":"s3cr3t"}'), {
      code: 'ECONNREFUSED',
    });
    const summary = errorSummary(err);
    expect(summary).toEqual({ errorName: 'Error', errorCode: 'ECONNREFUSED' });
    expect(JSON.stringify(summary)).not.toContain('s3cr3t');
  });

  it('reports only allowlisted names and codes', () => {
    const err = Object.assign(new Error('x'), { code: 'session=abc def' });
    err.name = 'token=s3cr3t';
    expect(errorSummary(err)).toEqual({ errorName: 'OtherError' });
  });

  it('summarises non-Error throwables by type only', () => {
    expect(errorSummary('raw provider body')).toEqual({ errorName: 'string' });
  });
});
