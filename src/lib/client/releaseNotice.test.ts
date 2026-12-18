import { describe, expect, it } from 'vitest';
import { noticeFor, shouldToast } from './releaseNotice';

describe('업데이트 후 첫 접속 공지', () => {
  it('처음 오거나 저장값이 이상하면 창', () => {
    expect(noticeFor(null, '1.0.0')).toBe('dialog');
    expect(noticeFor('abc', '1.0.0')).toBe('dialog');
  });

  it('기능 버전(가운데 · 앞자리)이 올라가면 창', () => {
    expect(noticeFor('1.0.0', '1.1.0')).toBe('dialog');
    expect(noticeFor('1.0.3', '1.1.2')).toBe('dialog'); // 1.1.0 을 건너뛰어도
    expect(noticeFor('1.4.2', '2.0.0')).toBe('dialog');
  });

  it('수정 버전(끝자리)만 올라가면 점', () => {
    expect(noticeFor('1.0.0', '1.0.1')).toBe('dot');
    expect(noticeFor('1.1.0', '1.1.5')).toBe('dot');
  });

  it('이미 봤거나 더 새 버전을 봤으면 아무것도', () => {
    expect(noticeFor('1.0.0', '1.0.0')).toBe('none');
    expect(noticeFor('1.1.0', '1.0.9')).toBe('none');
    expect(noticeFor('2.0.0', '1.9.9')).toBe('none');
  });

  it('수정 버전 토스트는 버전마다 한 번', () => {
    expect(shouldToast('dot', null, '1.0.1')).toBe(true);
    expect(shouldToast('dot', '1.0.0', '1.0.1')).toBe(true);
    expect(shouldToast('dot', '1.0.1', '1.0.1')).toBe(false);
    expect(shouldToast('dialog', null, '1.1.0')).toBe(false);
    expect(shouldToast('none', null, '1.0.1')).toBe(false);
  });
});
