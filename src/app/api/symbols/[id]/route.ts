import { NextResponse } from 'next/server';
import { customSymbolSchema } from '@/lib/schemas';
import { authed } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { getRepository, SymbolsTableMissing } from '@/lib/server/repository';
import { checkSymbolNames } from '../names';

type Ctx = { params: Promise<{ id: string }> };

/** 내 기호 고치기 (이미 쓴 작품의 복사본은 그 작품을 다시 저장할 때 바뀐다) */
export const PUT = authed(async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  const symbol = customSymbolSchema.parse(await req.json());
  if (symbol.id !== id) return apiError(400, 'server');
  const repo = getRepository();
  try {
    const taken = checkSymbolNames(symbol, await repo.listSymbols());
    if (taken) return apiError(400, 'symbolNameTaken', { name: taken });
    return NextResponse.json(await repo.saveSymbol(symbol));
  } catch (e) {
    if (e instanceof SymbolsTableMissing) return apiError(503, 'symbolsTableMissing');
    throw e;
  }
});

/** 내 기호 지우기 — 목록에서만 빠지고, 이미 그린 작품은 복사본으로 그대로 그린다 */
export const DELETE = authed(async (_req: Request, { params }: Ctx) => {
  const { id } = await params;
  try {
    await getRepository().removeSymbol(id);
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    if (e instanceof SymbolsTableMissing) return apiError(503, 'symbolsTableMissing');
    throw e;
  }
});
