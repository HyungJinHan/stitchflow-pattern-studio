'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Copy, RefreshCw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useConfirm } from '@/components/ui/confirm';
import { api } from '@/lib/client/api';
import { SHARE_NAME_MAX, type ShareLink } from '@/lib/share';
import { Dialog } from './Dialog';
import styles from './Dialog.module.css';
import share from './ShareDialog.module.css';

interface Props {
  open: boolean;
  onClose: () => void;
  projectId: string;
}

const urlOf = (token: string) => `${location.origin}/v/${token}`;

async function copyUrl(token: string) {
  try {
    await navigator.clipboard.writeText(urlOf(token));
    return true;
  } catch {
    return false;
  }
}

/** 보기 전용 링크 — 받는 사람마다 하나씩 만들고, 끄기 · 다시 만들기 · 지우기 */
export function ShareDialog({ open, onClose, projectId }: Props) {
  const t = useTranslations('share');
  const confirm = useConfirm();
  const [links, setLinks] = useState<ShareLink[] | null>(null);
  const [name, setName] = useState('');
  const [info, setInfo] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    api
      .listShares(projectId)
      .then((l) => alive && setLinks(l))
      .catch(() => alive && setLinks([]));
    return () => {
      alive = false;
    };
  }, [open, projectId]);

  const run = async (job: () => Promise<ShareLink[]>, done?: (l: ShareLink[]) => void) => {
    setBusy(true);
    try {
      const l = await job();
      setLinks(l);
      done?.(l);
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : t('failed'));
    } finally {
      setBusy(false);
    }
  };

  const create = () =>
    run(
      () => api.createShare(projectId, { name: name.trim(), info }),
      async (l) => {
        setName('');
        if (l[0]) await copyUrl(l[0].token);
        toast.success(t('created'));
      },
    );

  const renew = async (link: ShareLink) => {
    if (!(await confirm({ title: t('renew'), description: t('renewAsk'), action: t('renew') }))) return;
    const i = links?.findIndex((x) => x.token === link.token) ?? -1;
    await run(
      () => api.updateShare(projectId, link.token, { renew: true }),
      async (l) => {
        if (l[i]) await copyUrl(l[i].token);
        toast.success(t('renewed'));
      },
    );
  };

  const remove = async (link: ShareLink) => {
    if (!(await confirm({ title: t('remove'), description: t('removeAsk'), action: t('remove'), destructive: true }))) return;
    await run(() => api.deleteShare(projectId, link.token));
  };

  return (
    <Dialog open={open} onClose={onClose} title={t('title')}>
      <p className={styles.dim}>{t('lead')}</p>

      <div className={share.form}>
        <label className={share.label} htmlFor="share-name">
          {t('name')}
        </label>
        <div className={share.row}>
          <Input
            id="share-name"
            value={name}
            maxLength={SHARE_NAME_MAX}
            placeholder={t('namePh')}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !busy && !e.nativeEvent.isComposing && create()}
          />
          <Button onClick={create} disabled={busy}>
            {busy ? t('creating') : t('create')}
          </Button>
        </div>
        <label className={share.check}>
          <Checkbox checked={info} onCheckedChange={(v) => setInfo(v === true)} />
          {t('info')}
        </label>
      </div>

      <h3 className={share.listTitle}>{t('list')}</h3>
      {links && links.length === 0 && <p className={styles.dim}>{t('empty')}</p>}
      <ul className={share.list}>
        {links?.map((l) => (
          <li key={l.token} className={share.item} data-off={!l.on || undefined}>
            <div className={share.itemHead}>
              <b>{l.name || t('noName')}</b>
              <span className={share.date}>
                {new Date(l.createdAt).toLocaleDateString('ko-KR')}
                {!l.on && ` · ${t('off')}`}
              </span>
              <Switch
                className="ml-auto"
                checked={l.on}
                disabled={busy}
                aria-label={t('on')}
                onCheckedChange={(on) => run(() => api.updateShare(projectId, l.token, { on }))}
              />
            </div>
            <div className={share.itemRow}>
              <code className={share.url}>{urlOf(l.token)}</code>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => (await copyUrl(l.token)) && toast.success(t('copied'))}
                aria-label={t('copy')}
              >
                <Copy /> {t('copy')}
              </Button>
            </div>
            <div className={share.itemRow}>
              <label className={share.check}>
                <Checkbox
                  checked={l.info}
                  disabled={busy}
                  onCheckedChange={(v) => run(() => api.updateShare(projectId, l.token, { info: v === true }))}
                />
                {t('infoShort')}
              </label>
              <Button variant="ghost" size="sm" className="ml-auto" disabled={busy} onClick={() => renew(l)}>
                <RefreshCw /> {t('renew')}
              </Button>
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => remove(l)} aria-label={t('remove')}>
                <Trash2 />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
